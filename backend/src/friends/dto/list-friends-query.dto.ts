import { Transform } from 'class-transformer';
import { IsInt, Max, Min, ValidateIf } from 'class-validator';
import { INT_MAX } from '../../common/int-id.js';

export class ListFriendsQueryDto {
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) =>
    typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value,
  )
  @IsInt({ message: 'afterId must be an integer' })
  @Min(1, { message: 'afterId must be at least 1' })
  @Max(INT_MAX, { message: `afterId must not exceed ${INT_MAX}` })
  afterId?: number;
}
