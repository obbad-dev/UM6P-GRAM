import { Transform } from 'class-transformer';
import { IsInt, Max, Min, ValidateIf } from 'class-validator';
import { INT_MAX } from '../../common/int-id.js';

export class ListPostsQueryDto {
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }) =>
    typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value,
  )
  @IsInt({ message: 'beforeId must be an integer' })
  @Min(1, { message: 'beforeId must be at least 1' })
  @Max(INT_MAX, { message: `beforeId must not exceed ${INT_MAX}` })
  beforeId?: number;
}
