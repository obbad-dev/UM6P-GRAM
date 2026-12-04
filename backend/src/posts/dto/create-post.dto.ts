import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export const MAX_POST_CONTENT_LENGTH = 2000;

export class CreatePostDto {
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value !== 'string') {
      return value;
    }
    const trimmed = value.trim();
    return trimmed === '' ? null : trimmed;
  })
  @IsString({ message: 'Content must be a string' })
  @MaxLength(MAX_POST_CONTENT_LENGTH, {
    message: `Content must be at most ${MAX_POST_CONTENT_LENGTH} characters long`,
  })
  content?: string | null;
}
