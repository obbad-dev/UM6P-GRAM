import { ApiProperty } from '@nestjs/swagger';

export class PublicUserProfileDto {
  @ApiProperty({ type: 'integer', example: 1 })
  id!: number;

  @ApiProperty({ type: 'string', example: 'john_doe' })
  username!: string;

  @ApiProperty({ type: 'string', example: 'John Doe' })
  fullName!: string;

  @ApiProperty({ type: 'string', format: 'date-time', example: '2023-01-01T00:00:00.000Z' })
  createdAt!: string;
}
