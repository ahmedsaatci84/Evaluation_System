import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';
import { AiService } from '../../core/services/domain.services';

interface ChatMessage {
  from: 'user' | 'ai';
  text: string;
}

/** Floating AI assistant (Ollama-backed). Hidden controls when the model is offline. */
@Component({
  selector: 'app-ai-chat-widget',
  standalone: true,
  imports: [FormsModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ai-chat-widget.component.html',
  styleUrl: './ai-chat-widget.component.scss',
})
export class AiChatWidgetComponent {
  private readonly ai = inject(AiService);
  private readonly i18n = inject(TranslationService);

  readonly open = signal(false);
  readonly available = signal<boolean | null>(null);
  readonly sending = signal(false);
  readonly draft = signal('');
  readonly messages = signal<ChatMessage[]>([]);

  toggle(): void {
    const next = !this.open();
    this.open.set(next);
    if (next && this.available() === null) {
      this.ai.status().subscribe({
        next: (s) => this.available.set(s.available),
        error: () => this.available.set(false),
      });
      this.messages.set([{ from: 'ai', text: this.i18n.translate('ai.welcome') }]);
    }
  }

  send(): void {
    const text = this.draft().trim();
    if (!text || this.sending()) return;
    this.messages.update((m) => [...m, { from: 'user', text }]);
    this.draft.set('');
    this.sending.set(true);
    this.ai.chat(text).subscribe({
      next: (res) => {
        this.available.set(res.available);
        this.messages.update((m) => [
          ...m,
          { from: 'ai', text: res.response ?? this.i18n.translate('ai.unavailable') },
        ]);
        this.sending.set(false);
      },
      error: () => {
        this.messages.update((m) => [...m, { from: 'ai', text: this.i18n.translate('ai.unavailable') }]);
        this.sending.set(false);
      },
    });
  }
}
