import { IsEmail, IsInt, IsNotEmpty, IsOptional, IsPositive, IsString, MaxLength } from 'class-validator';
import { emptyToNull, trim } from '../../../common/dto/transforms.js';

export class CreateParticipantDto {
  /** Employee number typed by the user (Django `participant_id`). */
  @IsInt()
  @IsPositive()
  participantId: number;

  @trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(35)
  participantName: string;

  @IsOptional()
  @emptyToNull()
  @IsInt()
  @IsPositive()
  participantPhone?: number | null;

  @IsOptional()
  @emptyToNull()
  @trim()
  @IsEmail()
  @MaxLength(50)
  participantEmail?: string | null;
}

export class UpdateParticipantDto {
  @trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(35)
  participantName: string;

  @IsOptional()
  @emptyToNull()
  @IsInt()
  @IsPositive()
  participantPhone?: number | null;

  @IsOptional()
  @emptyToNull()
  @trim()
  @IsEmail()
  @MaxLength(50)
  participantEmail?: string | null;
}
