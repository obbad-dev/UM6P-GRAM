import { PartialType, PickType } from '@nestjs/mapped-types';
import { CreateAuthDto } from '../../auth/dto/create-auth.dto.js';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';

export class UpdateProfileDto extends PartialType(
  PickType(CreateAuthDto, ['username','fullName', 'school']), 
  { skipNullProperties: false }) {
    @IsOptional()
    @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
    @IsString({ message: 'Bio must be a string' })
    @MaxLength(500, { message: 'Bio must be at most 500 characters long' })
    bio?: string | null;
    
  }