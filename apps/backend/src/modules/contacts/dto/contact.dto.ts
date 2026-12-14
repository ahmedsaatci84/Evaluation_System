import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import { queryBoolean, trim } from '../../../common/dto/transforms.js';

export class CreateContactDto {
  @trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @trim()
  @IsEmail()
  @MaxLength(254)
  email: string;

  @IsOptional()
  @trim()
  @IsString()
  @MaxLength(20)
  phone?: string | null;

  @trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  subject: string;

  @trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  message: string;
}

export class UpdateContactDto extends CreateContactDto {
  @IsOptional()
  @IsBoolean()
  isRead?: boolean;
}

export class ContactQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @queryBoolean()
  @IsBoolean()
  isRead?: boolean;
}
