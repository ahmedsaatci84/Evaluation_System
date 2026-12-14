import { IsInt, IsNotEmpty, IsOptional, IsPositive, IsString, MaxLength } from 'class-validator';
import { emptyToNull, trim } from '../../../common/dto/transforms.js';

export class CreateProfessorDto {
  /** Business identifier typed by the user (Django `profid`). */
  @IsInt()
  @IsPositive()
  profId: number;

  @trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  profName: string;

  @IsOptional()
  @emptyToNull()
  @IsInt()
  @IsPositive()
  profPhone?: number | null;
}

export class UpdateProfessorDto {
  @trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  profName: string;

  @IsOptional()
  @emptyToNull()
  @IsInt()
  @IsPositive()
  profPhone?: number | null;
}
