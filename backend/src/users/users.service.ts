import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { hasPrismaErrorCode } from '../prisma/prisma-error.js';
import { isValidIntId } from '../common/int-id.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

const USERS_SEARCH_PAGE_SIZE = 20;

const SAFE_USER_SELECT = {
  id: true,
  username: true,
  createdAt: true,
} as const;

export interface PublicUserProfile {
  id: number;
  username: string;
  createdAt: Date;
}

export interface UsersSearchResult {
  items: PublicUserProfile[];
  nextCursor: number | null;
}

function escapeLikePattern(value: string): string {
    let result = '';
    for (const ch of value) {
      if (ch === '\\' || ch === '%' || ch === '_') {
        result += '\\' + ch;
      } else {
        result += ch;
      }
    }
    return result;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) { }

  async getProfile(userId: number): Promise<PublicUserProfile> {
    if (!isValidIntId(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: SAFE_USER_SELECT,
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async updateProfile(
    userId: number | undefined,
    dto: UpdateProfileDto,
  ): Promise<PublicUserProfile> {
    const validCallerId = this.requireCallerId(userId);

    try {
      return await this.prisma.user.update({
        where: { id: validCallerId },
        data: { username: dto.username },
        select: SAFE_USER_SELECT,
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

  async searchUsers(
    callerId: number | undefined,
    q: string,
    afterId?: number,
  ): Promise<UsersSearchResult> {
    const validCallerId = this.requireCallerId(callerId);

    if (afterId !== undefined && !isValidIntId(afterId)) {
      throw new BadRequestException('Invalid cursor ID');
    }

    await this.requireCallerExists(validCallerId);

    const where: Prisma.UserWhereInput = {
      id:
        afterId !== undefined ? { not: validCallerId, gt: afterId } : { not: validCallerId },
      username: {
        contains: escapeLikePattern(q),
        mode: 'insensitive',
      },
      friendsReceived: {
        none: { userId: validCallerId },
      },
    };

    const rows = await this.prisma.user.findMany({
      where,
      orderBy: { id: 'asc' },
      take: USERS_SEARCH_PAGE_SIZE + 1,
      select: SAFE_USER_SELECT,
    });

    const hasMore = rows.length > USERS_SEARCH_PAGE_SIZE;
    const items = rows.slice(0, USERS_SEARCH_PAGE_SIZE);
    const nextCursor = hasMore ? items[items.length - 1].id : null;

    return { items, nextCursor };
  }

  private requireCallerId(callerId: number | undefined): number {
    if (!isValidIntId(callerId)) {
      throw new UnauthorizedException('Authentication required');
    }
    return callerId;
  }

  private async requireCallerExists(callerId: number): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: callerId },
      select: { id: true },
    });
    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }
  }
}
