import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

const INT_MAX = 2147483647;

function hasPrismaErrorCode(error: unknown, code: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === code
  );
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: number) {
    if (
      typeof userId !== 'number' ||
      !Number.isInteger(userId) ||
      userId < 1 ||
      userId > INT_MAX
    ) {
      throw new BadRequestException('Invalid user ID');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async updateProfile(userId: number | undefined, dto: UpdateProfileDto) {
    if (
      typeof userId !== 'number' ||
      !Number.isInteger(userId) ||
      userId < 1 ||
      userId > INT_MAX
    ) {
      throw new UnauthorizedException('Authentication required');
    }

    try {
      return await this.prisma.user.update({
        where: { id: userId },
        data: { username: dto.username },
        select: {
          id: true,
          username: true,
          createdAt: true,
        },
      });
    } catch (error) {
      if (hasPrismaErrorCode(error, 'P2002')) {
        throw new ConflictException('Username is already in use');
      }
      if (hasPrismaErrorCode(error, 'P2025')) {
        throw new UnauthorizedException('Authentication required');
      }
      throw error;
    }
  }
}
