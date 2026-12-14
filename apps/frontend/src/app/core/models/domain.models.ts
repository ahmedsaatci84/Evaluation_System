export interface Professor {
  profId: number;
  profName: string | null;
  profPhone: number | null;
  createdAt?: string;
}

export interface Course {
  cid: number;
  courseCode: string | null;
  courseName: string | null;
  profId: number | null;
  prof?: Professor | null;
}

export interface LocationItem {
  id: number;
  locationName: string | null;
}

export interface Participant {
  participantId: number;
  participantName: string;
  participantPhone: number | null;
  participantEmail: string | null;
}

export interface TrainingSession {
  trainId: number;
  trainDate: string | null;
  isActive: boolean | null;
  courseId: number | null;
  professorId: number | null;
  locationId: number | null;
  course?: Course | null;
  professor?: Professor | null;
  location?: LocationItem | null;
}

export interface TrainingParticipant {
  trainParticipantId: number;
  evaluationDate: string | null;
  isActive: boolean | null;
  trainId: number;
  participantId: number | null;
  train?: TrainingSession | null;
  participant?: Participant | null;
}

export interface Evaluation {
  id: number;
  evQ1: number | null;
  evQ2: number | null;
  evQ3: number | null;
  evQ4: number | null;
  evQ5: number | null;
  evQ6: number | null;
  evQ7: number | null;
  evQ8: number | null;
  evQ9: number | null;
  evQ10: number | null;
  evQ11: number | null;
  evQ12: number | null;
  evQ13: number | null;
  evQ14: number | null;
  evQ15: number | null;
  evQNotes: string | null;
  participantId: number | null;
  trainId: number | null;
  average: number | null;
  participant?: Participant | null;
  train?: TrainingSession | null;
}

export interface EvaluationQuestion {
  key: string;
  number: number;
  text: string;
}

export interface EvaluationQuestionsResponse {
  ratingMin: number;
  ratingMax: number;
  questions: EvaluationQuestion[];
}

export interface ParticipantOption {
  id: number;
  name: string;
}

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface SystemSettings {
  id: number;
  isSystemOpen: boolean;
  closureMessage: string | null;
  closureStartDate: string | null;
  closureEndDate: string | null;
  allowAdminAccess: boolean;
  updatedById: number | null;
  updatedBy?: { username: string } | null;
  updatedAt: string;
}

export interface PublicSystemStatus {
  isSystemOpen: boolean;
  closureMessage: string | null;
  closureEndDate: string | null;
  allowAdminAccess: boolean;
}

export interface HomeStats {
  totalEvaluations: number;
  totalProfessors: number;
  totalCourses: number;
  totalParticipants: number;
  totalLocations: number;
  totalContacts: number;
  unreadContacts: number;
  recentEvaluations: number;
  overallAverage: number;
  questionAverages: { key: string; number: number; average: number }[];
  topCourses: { cid: number; courseName: string | null; courseCode: string | null; evaluationCount: number }[];
  recentEvals: Evaluation[];
  recentContacts: ContactMessage[];
}
