import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

export const MIN_API_KEY_NAME_LENGTH = 1;
export const MAX_API_KEY_NAME_LENGTH = 50;

export class CreateApiKeyDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'name must be a string' })
  @MinLength(MIN_API_KEY_NAME_LENGTH, {
    message: `name must be at least ${MIN_API_KEY_NAME_LENGTH} character long`,
  })
  @MaxLength(MAX_API_KEY_NAME_LENGTH, {
    message: `name must be at most ${MAX_API_KEY_NAME_LENGTH} characters long`,
  })
  name: string;
}
