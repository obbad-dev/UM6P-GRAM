import { ApiProperty } from '@nestjs/swagger';

export class PublicPostDto {
  @ApiProperty({ type: 'integer' })
  id!: number;

  @ApiProperty({ type: 'string', nullable: true, example: null })
  content!: string | null;

  @ApiProperty({ type: 'string', format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: 'string', format: 'date-time' })
  updatedAt!: string;

  @ApiProperty({
    type: 'object',
    properties: {
      id: { type: 'integer' },
      username: { type: 'string' },
      fullName: { type: 'string' },
    },
    required: ['id', 'username', 'fullName'],
    selfRequired: true,
  })
  author!: { id: number; username: string; fullName: string };

  @ApiProperty({
    type: 'object',
    properties: {
      id: { type: 'integer' },
      mimeType: { type: 'string' },
      sizeBytes: { type: 'integer' },
    },
    required: ['id', 'mimeType', 'sizeBytes'],
    selfRequired: true,
    nullable: true,
  })
  upload!: { id: number; mimeType: string; sizeBytes: number } | null;
}
