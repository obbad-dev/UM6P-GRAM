import { IsEmail, IsNotEmpty, IsString, MaxLength, IsByteLength } from 'class-validator';
import { Transform } from 'class-transformer';

export class LoginDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsNotEmpty({ message: 'Email is required' })
  @IsString({ message: 'Email must be a string' })
  @IsEmail({}, { message: 'Email must be a valid email address' })
  @MaxLength(255, { message: 'Email must be at most 255 characters long' })
  email: string;

  @IsNotEmpty({ message: 'Password is required' })
  @IsString({ message: 'Password must be a string' })
  @IsByteLength(0, 72, { message: 'Password exceeds 72 UTF-8 bytes' })
  @MaxLength(72, { message: 'Password must be at most 72 characters long' })
  password: string;
}
