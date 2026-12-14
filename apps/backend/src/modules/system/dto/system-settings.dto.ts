import { IsBoolean, IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateSystemSettingsDto {
  @IsBoolean()
  isSystemOpen: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  closureMessage?: string | null;

  @IsOptional()
  @IsDateString()
  closureEndDate?: string | null;

  @IsBoolean()
  allowAdminAccess: boolean;
}
