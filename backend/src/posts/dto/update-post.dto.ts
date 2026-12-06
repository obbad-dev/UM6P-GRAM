import { Transform } from 'class-transformer';
import { IsString, MaxLength, ValidateIf } from 'class-validator';
import {
  MAX_POST_CONTENT_LENGTH,
  normalizePostContent,
} from './create-post.dto.js';

export class UpdatePostDto {
  @ValidateIf((_, value: unknown) => value !== null)
  @Transform(({ value }) => normalizePostContent(value))
  @IsString({ message: 'Content must be a string' })
  @MaxLength(MAX_POST_CONTENT_LENGTH, {
    message: `Content must be at most ${MAX_POST_CONTENT_LENGTH} characters long`,
  })
  content: string | null;
}
