import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import type { MessageResult } from '../models/common.models';
import type {
  ContactMessage,
  Course,
  Evaluation,
  EvaluationQuestionsResponse,
  HomeStats,
  LocationItem,
  Participant,
  ParticipantOption,
  Professor,
  SystemSettings,
  TrainingParticipant,
  TrainingSession,
} from '../models/domain.models';
import type { User } from '../models/auth.models';
import { ApiService } from './api.service';
import { CrudService } from './crud.service';

@Injectable({ providedIn: 'root' })
export class ProfessorsService extends CrudService<Professor> {
  protected readonly path = 'professors';
  options(): Observable<Professor[]> {
    return this.api.get<Professor[]>('professors/options');
  }
}

@Injectable({ providedIn: 'root' })
export class CoursesService extends CrudService<Course> {
  protected readonly path = 'courses';
  options(): Observable<Course[]> {
    return this.api.get<Course[]>('courses/options');
  }
}

@Injectable({ providedIn: 'root' })
export class LocationsService extends CrudService<LocationItem> {
  protected readonly path = 'locations';
  options(): Observable<LocationItem[]> {
    return this.api.get<LocationItem[]>('locations/options');
  }
}

@Injectable({ providedIn: 'root' })
export class ParticipantsService extends CrudService<Participant> {
  protected readonly path = 'participants';
}

@Injectable({ providedIn: 'root' })
export class TrainingSessionsService extends CrudService<TrainingSession> {
  protected readonly path = 'training-sessions';
  options(): Observable<TrainingSession[]> {
    return this.api.get<TrainingSession[]>('training-sessions/options');
  }
  participantsForEvaluation(trainId: number, evaluationId?: number): Observable<ParticipantOption[]> {
    return this.api.get<ParticipantOption[]>(`training-sessions/${trainId}/participants`, { evaluationId });
  }
  availableParticipants(trainId: number, trainParticipantId?: number, search?: string): Observable<ParticipantOption[]> {
    return this.api.get<ParticipantOption[]>(`training-sessions/${trainId}/available-participants`, {
      trainParticipantId,
      search,
    });
  }
}

@Injectable({ providedIn: 'root' })
export class TrainingParticipantsService extends CrudService<TrainingParticipant> {
  protected readonly path = 'training-participants';
}

@Injectable({ providedIn: 'root' })
export class EvaluationsService extends CrudService<Evaluation> {
  protected readonly path = 'evaluations';
  questions(): Observable<EvaluationQuestionsResponse> {
    return this.api.get<EvaluationQuestionsResponse>('evaluations/questions');
  }
}

@Injectable({ providedIn: 'root' })
export class ContactsService extends CrudService<ContactMessage> {
  protected readonly path = 'contacts';
  createPublic(dto: Partial<ContactMessage>): Observable<MessageResult> {
    return this.api.post<MessageResult>('contacts', dto);
  }
  unreadCount(): Observable<{ unread: number }> {
    return this.api.get<{ unread: number }>('contacts/unread-count');
  }
  markRead(id: number): Observable<ContactMessage> {
    return this.api.post<ContactMessage>(`contacts/${id}/read`);
  }
  markUnread(id: number): Observable<ContactMessage> {
    return this.api.post<ContactMessage>(`contacts/${id}/unread`);
  }
}

@Injectable({ providedIn: 'root' })
export class UsersService extends CrudService<User> {
  protected readonly path = 'users';
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly api = inject(ApiService);
  home(): Observable<HomeStats> {
    return this.api.get<HomeStats>('dashboard/home');
  }
  me(): Observable<{ user: User; admin?: { totalUsers: number; totalEvaluations: number; unreadContacts: number; systemSettings: SystemSettings } }> {
    return this.api.get('dashboard/me');
  }
}

@Injectable({ providedIn: 'root' })
export class SystemSettingsService {
  private readonly api = inject(ApiService);
  get(): Observable<SystemSettings> {
    return this.api.get<SystemSettings>('system/settings');
  }
  update(dto: Partial<SystemSettings> & { closureEndDate?: string | null }): Observable<{ settings: SystemSettings; message: string }> {
    return this.api.put('system/settings', dto);
  }
  toggle(): Observable<{ settings: SystemSettings; message: string }> {
    return this.api.post('system/toggle');
  }
}

export interface BackupOverview {
  backups: { name: string; size: number; sizeFormatted: string; created: string; type: string }[];
  totalBackups: number;
  totalSize: string;
  dbInfo: { name: string; host: string; engine: string; engineType: string };
  backupDir: string;
}

@Injectable({ providedIn: 'root' })
export class BackupService {
  private readonly api = inject(ApiService);
  overview(): Observable<BackupOverview> {
    return this.api.get<BackupOverview>('backup');
  }
  create(): Observable<{ success: boolean; message: string; filename: string; sizeFormatted: string }> {
    return this.api.post('backup');
  }
  restore(filename: string): Observable<MessageResult> {
    return this.api.post(`backup/${encodeURIComponent(filename)}/restore`);
  }
  remove(filename: string): Observable<MessageResult> {
    return this.api.delete(`backup/${encodeURIComponent(filename)}`);
  }
  downloadUrl(filename: string): string {
    return `backup/${encodeURIComponent(filename)}/download`;
  }
  download(filename: string): Observable<Blob> {
    return this.api.blob(this.downloadUrl(filename));
  }
}

@Injectable({ providedIn: 'root' })
export class ReportsService {
  private readonly api = inject(ApiService);
  evaluationPdf(id: number): Observable<Blob> {
    return this.api.blob(`reports/evaluations/${id}/pdf`);
  }
  professorPdf(id: number): Observable<Blob> {
    return this.api.blob(`reports/professors/${id}/pdf`);
  }
  trainingPdf(id: number): Observable<Blob> {
    return this.api.blob(`reports/training-sessions/${id}/evaluations/pdf`);
  }
}

export interface AiStatus {
  available: boolean;
  model: string | null;
  language: string;
}

@Injectable({ providedIn: 'root' })
export class AiService {
  private readonly api = inject(ApiService);
  status(): Observable<AiStatus> {
    return this.api.get<AiStatus>('ai/status');
  }
  chat(question: string): Observable<{ response: string | null; available: boolean }> {
    return this.api.post('ai/chat', { question });
  }
}
