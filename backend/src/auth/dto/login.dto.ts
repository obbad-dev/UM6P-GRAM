import {IsNotEmpty, IsString, MaxLength, IsByteLength } from 'class-validator';
import { PickType } from '@nestjs/swagger';
import { CreateAuthDto } from './create-auth.dto.js';

export class LoginDto extends PickType(CreateAuthDto, ['username'] as const) {

  @IsNotEmpty({ message: 'Password is required' })
  @IsString({ message: 'Password must be a string' })
  @IsByteLength(0, 72, { message: 'Password exceeds 72 UTF-8 bytes' })
  @MaxLength(72, { message: 'Password must be at most 72 characters long' })
  password: string;
}
