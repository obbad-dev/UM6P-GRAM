import { Transform } from 'class-transformer';
import {
  IsInt,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { INT_MAX } from '../../common/int-id.js';

export const MIN_USER_SEARCH_LENGTH = 0;
export const MAX_USER_SEARCH_LENGTH = 20;

export class SearchUsersQueryDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'q must be a string' })
  @MinLength(MIN_USER_SEARCH_LENGTH, {
    message: `q must be at least ${MIN_USER_SEARCH_LENGTH} character long`,
  })
  @MaxLength(MAX_USER_SEARCH_LENGTH, {
    message: `q must be at most ${MAX_USER_SEARCH_LENGTH} characters long`,
  })
  q: string;

  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }) =>
    typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value,
  )
  @IsInt({ message: 'afterId must be an integer' })
  @Min(1, { message: 'afterId must be at least 1' })
  @Max(INT_MAX, { message: `afterId must not exceed ${INT_MAX}` })
  afterId?: number;
}
