import { ApiProperty } from '@nestjs/swagger';
import { School } from '../../generated/prisma/enums.js';

export class PublicUserProfileDto {
  @ApiProperty({ type: 'integer', example: 1 })
  id!: number;

  @ApiProperty({ type: 'string', example: 'john_doe' })
  username!: string;

  @ApiProperty({ type: 'string', example: 'John Doe' })
  fullName!: string;
  @ApiProperty({ type: 'string', enum: Object.values(School), example: School.SCHOOL_1337 })
  school!: School;

  @ApiProperty({ type: 'string', format: 'date-time', example: '2023-01-01T00:00:00.000Z' })
  createdAt!: string;
  @ApiProperty({
    type: 'object',
    properties: {
      storageKey: { type: 'string' },
    },
    required: ['storageKey'],
    nullable: true,
    selfRequired: true,
  })
  profileImage!: { storageKey: string } | null;
}

export class PublicUserProfileDetailsDto extends PublicUserProfileDto {
  @ApiProperty({ type: 'string', nullable: true, example: null })
  bio!: string | null;
}