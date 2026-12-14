import { Injectable } from '@nestjs/common';
import { I18nService } from '@nestjs/i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator.js';
import { UpdateSystemSettingsDto } from './dto/system-settings.dto.js';
import { SYSTEM_SETTINGS_ID, SystemSettings } from './entities/system-settings.entity.js';

export interface PublicSystemStatus {
  isSystemOpen: boolean;
  closureMessage: string | null;
  closureEndDate: Date | null;
  allowAdminAccess: boolean;
}

const CACHE_TTL_MS = 5_000;

@Injectable()
export class SystemService {
  private cache?: { value: SystemSettings; expires: number };

  constructor(
    @InjectRepository(SystemSettings) private readonly repo: Repository<SystemSettings>,
    private readonly i18n: I18nService,
  ) {}

  /** `get_or_create(pk=1)` equivalent. */
  async getSettings(): Promise<SystemSettings> {
    let settings = await this.repo.findOne({ where: { id: SYSTEM_SETTINGS_ID }, relations: { updatedBy: true } });
    if (!settings) {
      settings = await this.repo.save(this.repo.create({ id: SYSTEM_SETTINGS_ID }));
    }
    return settings;
  }

  /** Short-lived cache so the maintenance guard does not hit the database on every request. */
  async getCached(): Promise<SystemSettings> {
    const now = Date.now();
    if (!this.cache || this.cache.expires < now) {
      this.cache = { value: await this.getSettings(), expires: now + CACHE_TTL_MS };
    }
    return this.cache.value;
  }

  async publicStatus(): Promise<PublicSystemStatus> {
    const s = await this.getCached();
    return {
      isSystemOpen: s.isSystemOpen,
      closureMessage: s.closureMessage,
      closureEndDate: s.closureEndDate,
      allowAdminAccess: s.allowAdminAccess,
    };
  }

  async update(dto: UpdateSystemSettingsDto, actor: AuthenticatedUser): Promise<{ settings: SystemSettings; message: string }> {
    const settings = await this.getSettings();
    settings.isSystemOpen = dto.isSystemOpen;
    settings.allowAdminAccess = dto.allowAdminAccess;
    if (dto.closureMessage !== undefined) settings.closureMessage = dto.closureMessage || null;
    if (dto.closureEndDate !== undefined) {
      settings.closureEndDate = dto.closureEndDate ? new Date(dto.closureEndDate) : null;
    }
    if (!settings.isSystemOpen) {
      settings.closureStartDate ??= new Date();
    } else {
      settings.closureStartDate = null;
    }
    settings.updatedById = actor.id;
    const saved = await this.save(settings);
    return { settings: saved, message: this.i18n.translate('messages.settingsUpdated') };
  }

  async toggle(actor: AuthenticatedUser): Promise<{ settings: SystemSettings; message: string }> {
    const settings = await this.getSettings();
    settings.isSystemOpen = !settings.isSystemOpen;
    settings.closureStartDate = settings.isSystemOpen ? null : new Date();
    settings.updatedById = actor.id;
    const saved = await this.save(settings);
    return {
      settings: saved,
      message: this.i18n.translate(saved.isSystemOpen ? 'messages.systemOpened' : 'messages.systemClosed'),
    };
  }

  private async save(settings: SystemSettings): Promise<SystemSettings> {
    await this.repo.save(settings);
    this.cache = undefined;
    return this.getSettings();
  }
}
