import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

/**
 * Replacement for Django signals. The only real signal (`post_save(User)` creating a profile)
 * became unnecessary once the profile was merged into `users`; these listeners keep an audit
 * trail and are the extension point for notifications.
 */
@Injectable()
export class DomainEventsListener {
  private readonly logger = new Logger('DomainEvents');

  @OnEvent('user.created')
  onUserCreated(payload: { userId: number; username: string }): void {
    this.logger.log(`user.created id=${payload.userId} username=${payload.username}`);
  }

  @OnEvent('evaluation.created')
  onEvaluationCreated(payload: { evaluationId: number; trainId: number; userId: number }): void {
    this.logger.log(`evaluation.created id=${payload.evaluationId} train=${payload.trainId} by=${payload.userId}`);
  }

  @OnEvent('contact.created')
  onContactCreated(payload: { contactId: number; subject: string }): void {
    this.logger.log(`contact.created id=${payload.contactId} subject="${payload.subject}"`);
  }
}
