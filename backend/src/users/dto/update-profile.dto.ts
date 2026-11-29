import { PickType } from '@nestjs/mapped-types';
import { CreateAuthDto } from '../../auth/dto/create-auth.dto.js';

export class UpdateProfileDto extends PickType(CreateAuthDto, [
  'username',
] as const) {}
