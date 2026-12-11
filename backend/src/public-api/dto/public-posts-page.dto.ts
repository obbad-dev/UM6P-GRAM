import { ApiProperty } from '@nestjs/swagger';
import { PublicPostDto } from './public-post.dto.js';

export class PublicPostsPageDto {
  @ApiProperty({ type: [PublicPostDto] })
  items!: PublicPostDto[];

  @ApiProperty({
    type: 'integer',
    required: true,
    nullable: true,
    description:
      'Send this value as `beforeId` to fetch older posts. A null value means there are no more posts.',
    example: null,
  })
  nextCursor!: number | null;
}
