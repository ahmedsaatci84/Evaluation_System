import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { SUPPORTED_LANGUAGES, UserRole } from '../../../common/enums/role.enum.js';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import { queryBoolean, trim } from '../../../common/dto/transforms.js';

export class CreateUserDto {
  @trim()
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  @Matches(/^[\w.@+-]+$/, { message: 'validation.matches' })
  username: string;

  @trim()
  @IsEmail()
  @MaxLength(254)
  email: string;

  @IsString()
  @MinLength(6)
  @MaxLength(128)
  password: string;

  @IsOptional()
  @trim()
  @IsString()
  @MaxLength(150)
  firstName?: string;

  @IsOptional()
  @trim()
  @IsString()
  @MaxLength(150)
  lastName?: string;

  @IsOptional()
  @trim()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  @IsOptional()
  @IsIn([...SUPPORTED_LANGUAGES])
  language?: string;
}

export class UpdateUserDto {
  @IsOptional()
  @trim()
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @IsOptional()
  @trim()
  @IsString()
  @MaxLength(150)
  firstName?: string;

  @IsOptional()
  @trim()
  @IsString()
  @MaxLength(150)
  lastName?: string;

  @IsOptional()
  @trim()
  @IsString()
  @MaxLength(20)
  phone?: string | null;

  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsIn([...SUPPORTED_LANGUAGES])
  language?: string;

  @IsOptional()
  @IsString()
  @MinLength(6)
  @MaxLength(128)
  password?: string;
}

export class UserQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: UserRole })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  @ApiPropertyOptional()
  @IsOptional()
  @queryBoolean()
  @IsBoolean()
  isActive?: boolean;
}
