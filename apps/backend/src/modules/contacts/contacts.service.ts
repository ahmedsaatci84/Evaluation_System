import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { I18nService } from '@nestjs/i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { Paginated } from '../../common/dto/pagination-query.dto.js';
import { entityMessage, notFound } from '../../common/utils/messages.utils.js';
import { applySearch, paginate } from '../../common/utils/query.utils.js';
import { ContactQueryDto, CreateContactDto, UpdateContactDto } from './dto/contact.dto.js';
import { ContactMessage } from './entities/contact-message.entity.js';

@Injectable()
export class ContactsService {
  constructor(
    @InjectRepository(ContactMessage) private readonly repo: Repository<ContactMessage>,
    private readonly i18n: I18nService,
    private readonly events: EventEmitter2,
  ) {}

  async create(dto: CreateContactDto): Promise<{ item: ContactMessage; message: string }> {
    const item = await this.repo.save(
      this.repo.create({
        name: dto.name,
        email: dto.email,
        phone: dto.phone || null,
        subject: dto.subject,
        message: dto.message,
      }),
    );
    this.events.emit('contact.created', { contactId: item.id, subject: item.subject });
    return { item, message: this.i18n.translate('messages.contactReceived', { args: { name: item.name } }) };
  }

  list(query: ContactQueryDto): Promise<Paginated<ContactMessage>> {
    const qb = this.repo.createQueryBuilder('c');
    applySearch(qb, query.search, ['c.name', 'c.email', 'c.subject', 'c.message', 'c.phone']);
    if (query.isRead !== undefined) qb.andWhere('c.is_read = :isRead', { isRead: query.isRead });
    return paginate(
      qb,
      query,
      { createdAt: 'c.created_at', name: 'c.name', subject: 'c.subject', isRead: 'c.is_read' },
      { key: 'createdAt', order: 'DESC' },
    );
  }

  async getOrFail(id: number): Promise<ContactMessage> {
    const item = await this.repo.findOne({ where: { id } });
    if (!item) throw notFound(this.i18n, 'contactMessage');
    return item;
  }

  async update(id: number, dto: UpdateContactDto): Promise<{ item: ContactMessage; message: string }> {
    const item = await this.getOrFail(id);
    item.name = dto.name;
    item.email = dto.email;
    item.phone = dto.phone || null;
    item.subject = dto.subject;
    item.message = dto.message;
    if (dto.isRead !== undefined) item.isRead = dto.isRead;
    await this.repo.save(item);
    return { item, message: entityMessage(this.i18n, 'updated', 'contactMessage') };
  }

  async setRead(id: number, isRead: boolean): Promise<ContactMessage> {
    const item = await this.getOrFail(id);
    item.isRead = isRead;
    return this.repo.save(item);
  }

  async remove(id: number): Promise<{ message: string }> {
    const item = await this.getOrFail(id);
    await this.repo.remove(item);
    return { message: entityMessage(this.i18n, 'deleted', 'contactMessage') };
  }

  unreadCount(): Promise<number> {
    return this.repo.count({ where: { isRead: false } });
  }

  count(): Promise<number> {
    return this.repo.count();
  }

  recent(limit = 5): Promise<ContactMessage[]> {
    return this.repo.find({ order: { createdAt: 'DESC' }, take: limit });
  }
}
