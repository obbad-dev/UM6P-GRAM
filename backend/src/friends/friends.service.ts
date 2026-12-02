import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { hasPrismaErrorCode } from '../prisma/prisma-error.js';
import { isValidIntId } from '../common/int-id.js';

const FRIENDS_PAGE_SIZE = 20;

export interface FriendProfile {
  id: number;
  username: string;
  createdAt: Date;
}

export interface FriendsListResult {
  items: FriendProfile[];
  nextCursor: number | null;
}

@Injectable()
export class FriendsService {
  constructor(private readonly prisma: PrismaService) {}

  async addFriend(callerId: number | undefined, friendId: number): Promise<void> {
    this.assertValidCallerAndTarget(
      callerId,
      friendId,
      'Cannot add yourself as a friend',
    );
    await this.assertCallerExists(callerId);

    if (!(await this.userExists(friendId))) {
      throw new NotFoundException('User not found');
    }

    try {
      await this.prisma.friend.createMany({
        data: [{ userId: callerId, friendId }],
        skipDuplicates: true,
      });
    } catch (error) {
      if (hasPrismaErrorCode(error, 'P2003')) {
        await this.assertCallerExists(callerId);
        throw new NotFoundException('User not found');
      }
      throw error;
    }
  }

  async removeFriend(callerId: number | undefined, friendId: number): Promise<void> {
    this.assertValidCallerAndTarget(
      callerId,
      friendId,
      'Cannot remove yourself as a friend',
    );
    await this.assertCallerExists(callerId);

    await this.prisma.friend.deleteMany({
      where: {
        userId: callerId,
        friendId,
      },
    });
  }

  async listFriends(
    callerId?: number,
    afterId?: number,
  ): Promise<FriendsListResult> {
    
    this.assertValidCallerId(callerId);

    if (afterId !== undefined && !isValidIntId(afterId)) {
      throw new BadRequestException('Invalid cursor ID');
    }

    await this.assertCallerExists(callerId);

    const rows = await this.prisma.friend.findMany({
      where: {
        userId: callerId,
        ...(afterId !== undefined ? { id: { gt: afterId } } : {}),
      },
      orderBy: { id: 'asc' },
      // Fetch one extra row to detect whether another page exists.
      take: FRIENDS_PAGE_SIZE + 1,
      select: {
        id: true,
        friend: {
          select: {
            id: true,
            username: true,
            createdAt: true,
          },
        },
      },
    });

    const hasMore = rows.length > FRIENDS_PAGE_SIZE;
    const pageRows = hasMore ? rows.slice(0, FRIENDS_PAGE_SIZE) : rows;
    const lastRow = pageRows.at(-1);

    return {
      items: pageRows.map((row) => row.friend),
      nextCursor: hasMore && lastRow ? lastRow.id : null,
    };
  }

  private assertValidCallerId(
    callerId: number | undefined,
  ): asserts callerId is number {
    if (!isValidIntId(callerId)) {
      throw new UnauthorizedException('Authentication required');
    }
  }

  private assertValidCallerAndTarget(
    callerId: number | undefined,
    friendId: number,
    selfMessage: string,
  ): asserts callerId is number {
    this.assertValidCallerId(callerId);

    if (!isValidIntId(friendId)) {
      throw new BadRequestException('Invalid user ID');
    }

    if (callerId === friendId) {
      throw new BadRequestException(selfMessage);
    }
  }

  private async assertCallerExists(callerId: number): Promise<void> {
    if (!(await this.userExists(callerId))) {
      throw new UnauthorizedException('Authentication required');
    }
  }

  private async userExists(userId: number): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    return user !== null && user !== undefined;
  }
}
