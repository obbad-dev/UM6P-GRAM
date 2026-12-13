import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma, School } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { hasPrismaErrorCode } from '../prisma/prisma-error.js';
import { isValidIntId } from '../common/int-id.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

const USERS_SEARCH_PAGE_SIZE = 20;

const SAFE_USER_SELECT = {
  id: true,
  username: true,
  createdAt: true,
  fullname: true,
  school: true,
} as const;

export interface UserProfile {
  id: number;
  username: string;
  fullName: string;
  school: School;
  createdAt: Date;
}

export interface UserProfileDetails extends UserProfile {
  bio: string | null;
}

export interface UsersSearchResult {
  items: UserProfile[];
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

interface Data{
  username?: string;
  fullname?: string;
  bio?: string | null;
  school?: School;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) { }

  async getProfile(userId: number): Promise<UserProfileDetails> {
    if (!isValidIntId(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...SAFE_USER_SELECT,
        bio: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      id: user.id,
      username: user.username,
      fullName: user.fullname,
      school: user.school,
      createdAt: user.createdAt,
      bio: user.bio,
    };
  }

  async updateProfile(
    userId: number | undefined,
    dto: UpdateProfileDto,
  ): Promise<UserProfile> {
    const validCallerId = this.requireCallerId(userId);

    if (dto.username === undefined && dto.fullName === undefined && dto.school === undefined && dto.bio === undefined) {
      throw new BadRequestException('At least one field (username or fullName or school or bio) must be provided for update');
    }
    const data: Data = {};

    if (dto.username !== undefined) {
      data.username = dto.username;
    }
    if (dto.fullName !== undefined) {
      data.fullname = dto.fullName;
    }
    if (dto.school !== undefined) {
      data.school = dto.school;
    }
    if (dto.bio !== undefined) {
      data.bio = dto.bio;
    }

    try {
      const userUpdated = await this.prisma.user.update({
        where: { id: validCallerId },
        data,
        select: SAFE_USER_SELECT,
      });

      return {
        id: userUpdated.id,
        username: userUpdated.username,
        fullName: userUpdated.fullname,
        school: userUpdated.school,
        createdAt: userUpdated.createdAt,
      };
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
    const resultItems = rows.slice(0, USERS_SEARCH_PAGE_SIZE);
    const nextCursor = hasMore ? resultItems[resultItems.length - 1].id : null;

    const items: UserProfile[] = resultItems.map((user) => ({
      id: user.id,
      username: user.username,
      fullName: user.fullname,
      school: user.school,
      createdAt: user.createdAt,
    }));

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
