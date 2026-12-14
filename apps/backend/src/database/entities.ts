import { User } from '../modules/users/entities/user.entity.js';
import { RefreshToken } from '../modules/auth/entities/refresh-token.entity.js';
import { SystemSettings } from '../modules/system/entities/system-settings.entity.js';
import { Professor } from '../modules/professors/entities/professor.entity.js';
import { Course } from '../modules/courses/entities/course.entity.js';
import { Location } from '../modules/locations/entities/location.entity.js';
import { Participant } from '../modules/participants/entities/participant.entity.js';
import { TrainingSession } from '../modules/training/entities/training-session.entity.js';
import { TrainingParticipant } from '../modules/training/entities/training-participant.entity.js';
import { Evaluation } from '../modules/evaluations/entities/evaluation.entity.js';
import { ContactMessage } from '../modules/contacts/entities/contact-message.entity.js';

/** Explicit entity list (ESM builds cannot rely on glob discovery). */
export const entities = [
  User,
  RefreshToken,
  SystemSettings,
  Professor,
  Course,
  Location,
  Participant,
  TrainingSession,
  TrainingParticipant,
  Evaluation,
  ContactMessage,
];
