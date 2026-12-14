import { IsInt, IsNotEmpty, IsOptional, IsPositive, IsString, MaxLength } from 'class-validator';
import { emptyToNull, trim } from '../../../common/dto/transforms.js';

export class CreateCourseDto {
  @IsOptional()
  @trim()
  @IsString()
  @MaxLength(50)
  courseCode?: string | null;

  @trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  courseName: string;

  @IsOptional()
  @emptyToNull()
  @IsInt()
  @IsPositive()
  profId?: number | null;
}

export class UpdateCourseDto extends CreateCourseDto {}
