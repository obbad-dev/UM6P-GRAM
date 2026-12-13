import { IsEmail, IsNotEmpty, IsString, MinLength, Matches, MaxLength, IsByteLength, IsEnum } from 'class-validator';
import { Transform } from 'class-transformer';
import { School } from '../../generated/prisma/enums.js';

export class CreateAuthDto {
    @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
    @IsNotEmpty({ message: 'Fullname is required' })
    @IsString({ message: 'Fullname must be a string' })
    @MinLength(1, { message: 'Fullname must be at least 1 character long' })
    @MaxLength(100, { message: 'Fullname must be at most 100 characters long' })
    fullName: string;

    @IsEnum(School, { message: 'School must be a valid enum value' })
    school: School;

    @Transform (({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
    @IsNotEmpty({ message: 'Username is required' })
    @IsString({ message: 'Username must be a string' })
    @MinLength(3, { message: 'Username must be at least 3 characters long' })
    @MaxLength(20, { message: 'Username must be at most 20 characters long' })
    @Matches(/^[a-zA-Z0-9_]+$/, { message: 'Username can only contain letters, numbers, and underscores' })
    username : string;

    @Transform (({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
    @IsNotEmpty({ message: 'Email is required' })
    @IsEmail({}, { message: 'Email must be a valid email address' })
    @MaxLength(255, { message: 'Email must be at most 255 characters long' })
    email : string;

    @IsNotEmpty({ message: 'Password is required' })
    @IsString({ message: 'Password must be a string' })
    @MinLength(8, { message: 'Password must be at least 8 characters long' })
    @MaxLength(72, { message: 'Password must be at most 72 characters long' })
    @IsByteLength(0, 72, { message: 'Password exceeds 72 UTF-8 bytes' })
    password : string;
}

