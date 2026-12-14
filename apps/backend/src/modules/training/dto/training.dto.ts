import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsInt, IsOptional, IsPositive, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import { emptyToNull, queryBoolean } from '../../../common/dto/transforms.js';

export class CreateTrainingSessionDto {
  @IsOptional()
  @emptyToNull()
  @IsInt()
  @IsPositive()
  courseId?: number | null;

  @IsOptional()
  @emptyToNull()
  @IsInt()
  @IsPositive()
  professorId?: number | null;

  @IsOptional()
  @emptyToNull()
  @IsInt()
  @IsPositive()
  locationId?: number | null;

  @IsOptional()
  @emptyToNull()
  @IsDateString()
  trainDate?: string | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

export class UpdateTrainingSessionDto extends CreateTrainingSessionDto {}

export class TrainingSessionQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @queryBoolean()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  professorId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  courseId?: number;
}

export class CreateTrainingParticipantDto {
  @IsInt()
  @IsPositive()
  trainId: number;

  @IsInt()
  @IsPositive()
  participantId: number;

  @IsOptional()
  @emptyToNull()
  @IsDateString()
  evaluationDate?: string | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

export class UpdateTrainingParticipantDto extends CreateTrainingParticipantDto {}

export class TrainingParticipantQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  trainId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  participantId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @queryBoolean()
  @IsBoolean()
  isActive?: boolean;
}

export class AvailableParticipantsQueryDto {
  @ApiPropertyOptional({ description: 'Filter by participant name or id' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ description: 'Enrolment being edited; its participant stays selectable' })
  @IsOptional()
  @IsInt()
  trainParticipantId?: number;

  @ApiPropertyOptional({ default: 50 })
  @IsOptional()
  @IsInt()
  limit?: number = 50;
}

export class TrainingParticipantsQueryDto {
  @ApiPropertyOptional({ description: 'Evaluation being edited; its participant stays selectable' })
  @IsOptional()
  @IsInt()
  evaluationId?: number;
}
