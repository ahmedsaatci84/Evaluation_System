import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trim } from '../../../common/dto/transforms.js';

export class CreateLocationDto {
  @trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  locationName: string;
}

export class UpdateLocationDto extends CreateLocationDto {}
