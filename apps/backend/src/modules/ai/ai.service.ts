import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { I18nContext, I18nService } from '@nestjs/i18n';
import { Ollama } from 'ollama';

export interface NotesAnalysis {
  summary: string;
  themes: string[];
  /** Usually 'positive', 'neutral' or 'negative', but the model may return other words. */
  sentiment: string;
}

export interface ContactCategorization {
  category: string;
  priority: string;
  suggested_response: string;
}

export interface ProfessorAiData {
  name: string;
  total_evaluations: number;
  avg_rating: number;
  courses_count: number;
  question_averages: Record<string, number>;
  recent_notes: string[];
}

/** Port of `EvaluationAI` (Ollama, local LLM). Prompts live in the `ai` i18n namespace; ratings are 1-10. */
@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly client: Ollama;
  readonly model: string;

  constructor(
    config: ConfigService,
    private readonly i18n: I18nService,
    private readonly i18nContext: I18nContext,
  ) {
    this.client = new Ollama({ host: config.get<string>('ai.host', 'http://localhost:11434') });
    this.model = config.get<string>('ai.model', 'llama3.2');
  }

  get language(): string {
    return this.i18nContext.locale;
  }

  async isAvailable(): Promise<boolean> {
    try {
      const list = await Promise.race([
        this.client.list(),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000)),
      ]);
      return Array.isArray(list?.models);
    } catch {
      return false;
    }
  }

  async assertAvailable(): Promise<void> {
    if (!(await this.isAvailable())) {
      throw new ServiceUnavailableException(this.i18n.translate('errors.aiUnavailable'), { errorCode: 'AI_UNAVAILABLE' });
    }
  }

  private t(key: string, args?: Record<string, unknown>): string {
    return this.i18n.translate(`ai.${key}`, args ? { args } : undefined);
  }

  private async generate(prompt: string, system?: string): Promise<string> {
    try {
      const response = await this.client.generate({ model: this.model, prompt, system, stream: false });
      return response.response?.trim() ?? '';
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.error(`Ollama error: ${detail}`);
      throw new ServiceUnavailableException(this.i18n.translate('errors.aiError', { args: { detail } }), {
        errorCode: 'AI_ERROR',
      });
    }
  }

  private parseJson<T>(raw: string): T | null {
    const cleaned = raw.replace(/```(?:json)?/gi, '').trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start === -1 || end === -1) return null;
    try {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    } catch {
      return null;
    }
  }

  chat(question: string, context: Record<string, unknown>): Promise<string> {
    const system = `${this.t('systemContext')}\n\n${this.t('respondIn')}\n\nContext: ${JSON.stringify(context)}`;
    return this.generate(question, system);
  }

  async analyzeNotes(notes: string[]): Promise<NotesAnalysis> {
    if (notes.length === 0) return { summary: this.t('noNotes'), themes: [], sentiment: 'neutral' };
    const prompt = this.t('analyzeNotes', {
      notes: notes.map((n) => `- ${n}`).join('\n'),
      lang: this.t('respondIn'),
    });
    const raw = await this.generate(prompt);
    return this.parseJson<NotesAnalysis>(raw) ?? { summary: raw, themes: [], sentiment: 'neutral' };
  }

  professorReport(data: ProfessorAiData): Promise<string> {
    const prompt = this.t('professorReport', {
      name: data.name,
      total: data.total_evaluations,
      avg: data.avg_rating,
      courses: data.courses_count,
      averages: JSON.stringify(data.question_averages, null, 2),
      notes: data.recent_notes.join('\n') || '-',
      lang: this.t('respondIn'),
    });
    return this.generate(prompt);
  }

  async categorizeContact(subject: string, message: string): Promise<ContactCategorization> {
    const raw = await this.generate(this.t('categorizeContact', { subject, message, lang: this.t('respondIn') }));
    return (
      this.parseJson<ContactCategorization>(raw) ?? {
        category: 'general_inquiry',
        priority: 'medium',
        suggested_response: raw,
      }
    );
  }

  dashboardInsights(stats: Record<string, unknown>): Promise<string> {
    return this.generate(this.t('dashboardInsights', { stats: JSON.stringify(stats, null, 2), lang: this.t('respondIn') }));
  }
}
