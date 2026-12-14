import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsPositive, IsString, Max, MaxLength, Min } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import { RATING_MAX, RATING_MIN } from '../evaluation-questions.js';

const rating = () =>
  function (target: object, propertyKey: string) {
    IsInt()(target, propertyKey);
    Min(RATING_MIN)(target, propertyKey);
    Max(RATING_MAX)(target, propertyKey);
  };

export class CreateEvaluationDto {
  @IsInt()
  @IsPositive()
  participantId: number;

  @IsInt()
  @IsPositive()
  trainId: number;

  @rating() evQ1: number;
  @rating() evQ2: number;
  @rating() evQ3: number;
  @rating() evQ4: number;
  @rating() evQ5: number;
  @rating() evQ6: number;
  @rating() evQ7: number;
  @rating() evQ8: number;
  @rating() evQ9: number;
  @rating() evQ10: number;
  @rating() evQ11: number;
  @rating() evQ12: number;
  @rating() evQ13: number;
  @rating() evQ14: number;
  @rating() evQ15: number;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() || null : value))
  @IsString()
  @MaxLength(500)
  evQNotes?: string | null;
}

export class UpdateEvaluationDto extends CreateEvaluationDto {}

export class EvaluationQueryDto extends PaginationQueryDto {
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
  @IsInt()
  professorId?: number;
}
