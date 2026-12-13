import { PartialType, PickType } from '@nestjs/mapped-types';
import { CreateAuthDto } from '../../auth/dto/create-auth.dto.js';

export class UpdateProfileDto extends PartialType(
  PickType(CreateAuthDto, ['username','fullName' ]), 
  { skipNullProperties: false }) {}