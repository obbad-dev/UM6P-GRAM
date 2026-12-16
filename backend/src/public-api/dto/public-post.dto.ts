import { ApiProperty } from '@nestjs/swagger';
import { School } from '../../generated/prisma/enums.js';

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
      school: { type: 'string', enum: Object.values(School) },
      profileImage: {
        type: 'object',
        properties: {
          storageKey: { type: 'string' },
        },
        required: ['storageKey'],
        nullable: true,
      },
    },
    required: ['id', 'username', 'fullName', 'school', 'profileImage'],
    selfRequired: true,
  })
  author!: {
    id: number;
    username: string;
    fullName: string;
    school: School;
    profileImage: { storageKey: string } | null;
  };

  @ApiProperty({
    type: 'object',
    properties: {
      id: { type: 'integer' },
      mimeType: { type: 'string' },
      sizeBytes: { type: 'integer' },
      storageKey: { type: 'string' },
    },
    required: ['id', 'mimeType', 'sizeBytes', 'storageKey'],
    selfRequired: true,
    nullable: true,
  })
  upload!: {
    id: number;
    mimeType: string;
    sizeBytes: number;
    storageKey: string;
  } | null;
  @ApiProperty({ type: 'integer' })
  likesCount!: number;
  @ApiProperty({ type: 'boolean' })
  isLiked!: boolean;
}
