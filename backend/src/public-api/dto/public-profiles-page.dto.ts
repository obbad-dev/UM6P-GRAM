import { ApiProperty } from '@nestjs/swagger';
import { PublicUserProfileDto } from './public-user-profile.dto.js';

export class PublicProfilesPageDto {
  @ApiProperty({ type: [PublicUserProfileDto] })
  items!: PublicUserProfileDto[];

  @ApiProperty({
    type: 'integer',
    required: true,
    nullable: true,
    description:
      'Send this value as `afterId` to fetch the next page. A null value means the list has ended.',
    example: null,
  })
  nextCursor!: number | null;
}
