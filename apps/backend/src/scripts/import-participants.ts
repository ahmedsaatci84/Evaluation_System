/**
 * Imports participants from a CSV file (`Participant_ID,Participant_name[,phone,email]`).
 * The legacy participant list lives in `data/participants.csv` at the repository root.
 *
 * Usage (from apps/backend):
 *   npm run import:participants -- ../../data/participants.csv --encoding=windows-1256
 * Options:
 *   --encoding=<iconv name>  Source encoding (default utf-8; the legacy file is windows-1256)
 *   --header                 First row is a header and is skipped
 *   --update                 Update name/phone/email of participants that already exist
 */
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { parse } from 'csv-parse/sync';
import iconv from 'iconv-lite';
import { readFile } from 'node:fs/promises';
import { DataSource, In } from 'typeorm';
import { AppModule } from '../app.module.js';
import { Participant } from '../modules/participants/entities/participant.entity.js';

const logger = new Logger('ImportParticipants');

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
const option = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const flag = (name: string) => args.includes(`--${name}`);

if (!file) {
  logger.error('Usage: import-participants <file.csv> [--encoding=windows-1256] [--header] [--update]');
  process.exit(1);
}

const encoding = option('encoding') ?? 'utf-8';
const raw = await readFile(file);
const text = iconv.decode(raw, encoding);
const rows = parse(text, {
  relax_column_count: true,
  skip_empty_lines: true,
  trim: true,
  bom: true,
  from_line: flag('header') ? 2 : 1,
}) as string[][];

const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
try {
  const repo = app.get(DataSource).getRepository(Participant);
  let inserted = 0;
  let updated = 0;
  let skipped = 0;
  let invalid = 0;

  for (let i = 0; i < rows.length; i += 500) {
    const batch = rows.slice(i, i + 500);
    const ids = batch.map((r) => Number(r[0])).filter((n) => Number.isInteger(n) && n > 0);
    const found = ids.length ? await repo.findBy({ participantId: In(ids) }) : [];
    const existing = new Map(found.map((p) => [p.participantId, p]));
    const toSave: Participant[] = [];

    for (const row of batch) {
      const id = Number(row[0]);
      const name = (row[1] ?? '').slice(0, 35);
      if (!Number.isInteger(id) || id <= 0 || !name) {
        invalid += 1;
        continue;
      }
      const phone = row[2] && /^\d+$/.test(row[2]) ? Number(row[2]) : null;
      const email = row[3]?.slice(0, 50) || null;
      const current = existing.get(id);
      if (current) {
        if (flag('update')) {
          current.participantName = name;
          current.participantPhone = phone;
          current.participantEmail = email;
          toSave.push(current);
          updated += 1;
        } else {
          skipped += 1;
        }
      } else {
        toSave.push(repo.create({ participantId: id, participantName: name, participantPhone: phone, participantEmail: email }));
        inserted += 1;
      }
    }
    if (toSave.length) await repo.save(toSave, { chunk: 250 });
    logger.log(`Processed ${Math.min(i + 500, rows.length)}/${rows.length}`);
  }
  logger.log(`Done. inserted=${inserted} updated=${updated} skipped=${skipped} invalid=${invalid}`);
} finally {
  await app.close();
}
