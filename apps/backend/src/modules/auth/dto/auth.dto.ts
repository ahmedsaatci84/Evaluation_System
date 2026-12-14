import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { SUPPORTED_LANGUAGES } from '../../../common/enums/role.enum.js';
import { trim } from '../../../common/dto/transforms.js';

export class RegisterDto {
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

  @IsString()
  passwordConfirm: string;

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
  @IsIn([...SUPPORTED_LANGUAGES])
  language?: string;
}

export class LoginDto {
  @trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  username: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  password: string;
}

export class RefreshTokenDto {
  @IsString()
  @IsNotEmpty()
  refreshToken: string;
}

export class UpdateProfileDto {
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
  @IsIn([...SUPPORTED_LANGUAGES])
  language?: string;
}

export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty()
  currentPassword: string;

  @IsString()
  @MinLength(6)
  @MaxLength(128)
  newPassword: string;

  @IsString()
  newPasswordConfirm: string;
}
