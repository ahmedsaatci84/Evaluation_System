import { NotFoundException } from '@nestjs/common';
import type { I18nService } from '@nestjs/i18n';

/** Entity names under `messages.entities.*` in the i18n files. */
export type EntityKey =
  | 'user'
  | 'professor'
  | 'course'
  | 'location'
  | 'participant'
  | 'trainingSession'
  | 'trainingParticipant'
  | 'evaluation'
  | 'contactMessage';

/** "Professor created successfully." and the like, in the request's language. */
export function entityMessage(i18n: I18nService, action: 'created' | 'updated' | 'deleted', entity: EntityKey): string {
  return i18n.translate(`messages.${action}`, { args: { entity: i18n.translate(`messages.entities.${entity}`) } });
}

/** 404 with the translated "<entity> not found" message and `errorCode: NOT_FOUND`. */
export function notFound(i18n: I18nService, entity: EntityKey): NotFoundException {
  return new NotFoundException(
    i18n.translate('errors.notFound', { args: { entity: i18n.translate(`messages.entities.${entity}`) } }),
    { errorCode: 'NOT_FOUND' },
  );
}
