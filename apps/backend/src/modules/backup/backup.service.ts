import { BadRequestException, Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { I18nService } from '@nestjs/i18n';
import { execFile, spawn } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { mkdir, mkdtemp, readdir, rm, stat, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { isAbsolute, join, resolve } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export interface BackupFile {
  name: string;
  size: number;
  sizeFormatted: string;
  created: Date;
  type: 'SQL Script';
}

const SAFE_NAME = /^[A-Za-z0-9_.-]+\.sql$/;

export function formatFileSize(bytes: number): string {
  let size = bytes;
  for (const unit of ['B', 'KB', 'MB', 'GB', 'TB']) {
    if (size < 1024) return `${size.toFixed(2)} ${unit}`;
    size /= 1024;
  }
  return `${size.toFixed(2)} PB`;
}

/**
 * Port of the Django backup views for MySQL only: `mysqldump` to create a `.sql` script,
 * `mysql` to restore it. The client tools must be on PATH of the API process.
 */
@Injectable()
export class BackupService {
  private readonly logger = new Logger(BackupService.name);
  private readonly dir: string;

  constructor(
    private readonly config: ConfigService,
    private readonly i18n: I18nService,
  ) {
    const configured = config.get<string>('backup.dir', './backups');
    this.dir = isAbsolute(configured) ? configured : resolve(process.cwd(), configured);
  }

  private get db() {
    return {
      host: this.config.get<string>('database.host', 'localhost'),
      port: this.config.get<number>('database.port', 3306),
      name: this.config.get<string>('database.name', 'evaluation_db'),
      user: this.config.get<string>('database.user', 'root'),
      password: this.config.get<string>('database.password', ''),
    };
  }

  /**
   * Runs `fn` with the path of a private option file holding the credentials, so the password
   * never appears on the command line. It must be passed as the client's first argument.
   */
  private async withCredentials<T>(fn: (defaultsFile: string) => Promise<T>): Promise<T> {
    const dir = await mkdtemp(join(tmpdir(), 'evaluation-db-'));
    const file = join(dir, 'client.cnf');
    const db = this.db;
    const quote = (value: string) => `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
    await writeFile(
      file,
      `[client]\nhost=${quote(db.host)}\nport=${db.port}\nuser=${quote(db.user)}\npassword=${quote(db.password)}\n`,
      { mode: 0o600 },
    );
    try {
      return await fn(`--defaults-extra-file=${file}`);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }

  private async ensureDir(): Promise<void> {
    await mkdir(this.dir, { recursive: true });
  }

  private safePath(filename: string): string {
    if (!SAFE_NAME.test(filename)) {
      throw new BadRequestException(this.i18n.translate('errors.backupInvalidName'), { errorCode: 'BACKUP_INVALID_NAME' });
    }
    const full = resolve(this.dir, filename);
    if (!full.startsWith(resolve(this.dir))) {
      throw new BadRequestException(this.i18n.translate('errors.backupInvalidName'), { errorCode: 'BACKUP_INVALID_NAME' });
    }
    return full;
  }

  async list(): Promise<BackupFile[]> {
    await this.ensureDir();
    const names = (await readdir(this.dir)).filter((name) => SAFE_NAME.test(name));
    const files = await Promise.all(
      names.map(async (name): Promise<BackupFile> => {
        const stats = await stat(join(this.dir, name));
        return {
          name,
          size: stats.size,
          sizeFormatted: formatFileSize(stats.size),
          created: stats.mtime,
          type: 'SQL Script',
        };
      }),
    );
    return files.sort((a, b) => b.created.getTime() - a.created.getTime());
  }

  async overview() {
    const backups = await this.list();
    const totalSize = backups.reduce((sum, b) => sum + b.size, 0);
    return {
      backups: backups.slice(0, 20),
      totalBackups: backups.length,
      totalSize: formatFileSize(totalSize),
      dbInfo: { name: this.db.name, host: this.db.host, engine: 'MYSQL', engineType: 'mysql' },
      backupDir: this.dir,
    };
  }

  async create() {
    await this.ensureDir();
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '_').slice(0, 15);
    const filename = `${this.db.name}_backup_${stamp}.sql`;
    const path = join(this.dir, filename);
    try {
      await this.withCredentials((defaults) =>
        execFileAsync(
          'mysqldump',
          [
            defaults,
            '--single-transaction',
            '--routines',
            '--triggers',
            '--no-tablespaces',
            '--default-character-set=utf8mb4',
            `--result-file=${path}`,
            this.db.name,
          ],
          { maxBuffer: 10 * 1024 * 1024 },
        ),
      );
    } catch (error) {
      await rm(path, { force: true });
      const detail = this.describe(error);
      this.logger.error(`mysqldump failed: ${detail}`);
      throw new InternalServerErrorException(this.i18n.translate('errors.backupFailed', { args: { detail } }), {
        errorCode: 'BACKUP_FAILED',
      });
    }
    const stats = await stat(path);
    return {
      success: true,
      message: this.i18n.translate('messages.backupCreated', { args: { filename } }),
      filename,
      size: stats.size,
      sizeFormatted: formatFileSize(stats.size),
      backupMethod: 'mysqldump',
    };
  }

  async restore(filename: string) {
    const path = this.safePath(filename);
    await this.assertExists(path);
    try {
      // mysqldump scripts drop and recreate each table, like pg_restore --clean did.
      await this.withCredentials((defaults) =>
        this.pipeFileInto('mysql', [defaults, '--default-character-set=utf8mb4', this.db.name], path),
      );
    } catch (error) {
      const detail = this.describe(error);
      this.logger.error(`restore failed: ${detail}`);
      throw new InternalServerErrorException(this.i18n.translate('errors.restoreFailed', { args: { detail } }), {
        errorCode: 'RESTORE_FAILED',
      });
    }
    return { success: true, message: this.i18n.translate('messages.backupRestored', { args: { filename } }) };
  }

  /** Runs `command args < file`, rejecting with the command's stderr when it exits non-zero. */
  private pipeFileInto(command: string, args: string[], file: string): Promise<void> {
    return new Promise((resolvePromise, reject) => {
      const child = spawn(command, args, { stdio: ['pipe', 'ignore', 'pipe'] });
      let stderr = '';
      child.stderr.on('data', (chunk: Buffer) => {
        if (stderr.length < 4000) stderr += chunk.toString();
      });
      child.on('error', reject);
      child.on('close', (code) => {
        if (code === 0) resolvePromise();
        else reject(Object.assign(new Error(`${command} exited with code ${code}`), { stderr }));
      });
      const input = createReadStream(file);
      input.on('error', (err) => {
        child.kill();
        reject(err);
      });
      child.stdin.on('error', () => {
        /* the process exited early; its exit code and stderr report why */
      });
      input.pipe(child.stdin);
    });
  }

  async download(filename: string) {
    const path = this.safePath(filename);
    await this.assertExists(path);
    const stats = await stat(path);
    return { stream: createReadStream(path), size: stats.size, filename };
  }

  async remove(filename: string) {
    const path = this.safePath(filename);
    await this.assertExists(path);
    await unlink(path);
    return { success: true, message: this.i18n.translate('messages.backupDeleted', { args: { filename } }) };
  }

  private async assertExists(path: string): Promise<void> {
    try {
      await stat(path);
    } catch {
      throw new NotFoundException(this.i18n.translate('errors.backupNotFound'), { errorCode: 'BACKUP_NOT_FOUND' });
    }
  }

  private describe(error: unknown): string {
    const err = error as { stderr?: string; message?: string; code?: string };
    if (err?.code === 'ENOENT') return 'MySQL client tools (mysqldump/mysql) are not installed or not on PATH';
    return (err?.stderr || err?.message || String(error)).trim().slice(0, 500);
  }
}
