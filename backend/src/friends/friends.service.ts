import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { hasPrismaErrorCode } from '../prisma/prisma-error.js';
import { isValidIntId } from '../common/int-id.js';
import { School } from '../generated/prisma/enums.js';

const FRIENDS_PAGE_SIZE = 20;

export interface FriendProfile {
  id: number;
  username: string;
  fullName: string;
  school: School;
  createdAt: Date;
  profileImage: {
    storageKey: string;
  } | null;

}

export interface FriendsListResult {
  items: FriendProfile[];
  nextCursor: number | null;
}
const SAFE_FRIEND_SELECT = {
  id: true,
  username: true,
  fullname: true,
  school: true,
  createdAt: true,
  profileImage: {
    select: {
      storageKey: true,
    },
  },
} as const;

@Injectable()
export class FriendsService {
  constructor(private readonly prisma: PrismaService) { }

  async addFriend(callerId: number | undefined, friendId: number): Promise<void> {
    const validCallerId = this.requireCallerId(callerId);
    this.requireValidTargetId(
      validCallerId,
      friendId,
      'Cannot add yourself as a friend',
    );

    await this.requireCallerExists(validCallerId);

    const targetExists = await this.userExists(friendId);
    if (!targetExists) {
      throw new NotFoundException('User not found');
    }

    try {
      await this.prisma.friend.createMany({
        data: [{ userId: validCallerId, friendId }],
        skipDuplicates: true,
      });
    } catch (error) {
      if (hasPrismaErrorCode(error, 'P2003')) {
        await this.requireCallerExists(validCallerId);
        throw new NotFoundException('User not found');
      }
      throw error;
    }
  }

  async removeFriend(callerId: number | undefined, friendId: number): Promise<void> {
    const validCallerId = this.requireCallerId(callerId);
    this.requireValidTargetId(
      validCallerId,
      friendId,
      'Cannot remove yourself as a friend',
    );

    await this.requireCallerExists(validCallerId);

    await this.prisma.friend.deleteMany({
      where: {
        userId: validCallerId,
        friendId,
      },
    });
  }

  async listFriends(
    callerId: number | undefined,
    afterId?: number,
  ): Promise<FriendsListResult> {

    const validCallerId = this.requireCallerId(callerId);

    if (afterId !== undefined && !isValidIntId(afterId)) {
      throw new BadRequestException('Invalid cursor ID');
    }

    await this.requireCallerExists(validCallerId);

    const where: { 
      userId: number; 
      id?: { gt: number }
    } = { userId: validCallerId };

    if (afterId !== undefined) {
      where.id = { gt: afterId };
    }

    const rows = await this.prisma.friend.findMany({
      where,
      orderBy: { id: 'asc' },
      take: FRIENDS_PAGE_SIZE + 1,
      select: {
        id: true,
        friend: {
          select: SAFE_FRIEND_SELECT,
        },
      },
    });

    const hasMore = rows.length > FRIENDS_PAGE_SIZE;
    const pageRows = rows.slice(0, FRIENDS_PAGE_SIZE);
    const items = pageRows.map((row) => {
      return {
        id: row.friend.id,
        username: row.friend.username,
        fullName: row.friend.fullname,
        school: row.friend.school,
        createdAt: row.friend.createdAt,
        profileImage: row.friend.profileImage,
      };
    });

    let nextCursor: number | null = null;
    if (hasMore) {
      const lastRow = pageRows[pageRows.length - 1];
      nextCursor = lastRow.id;
    }
    
    return { items, nextCursor };
  }

  private requireCallerId(callerId: number | undefined): number {
    if (!isValidIntId(callerId)) {
      throw new UnauthorizedException('Authentication required');
    }
    return callerId;
  }

  private requireValidTargetId(
    callerId: number,
    friendId: number,
    selfMessage: string,
  ): void {
    if (!isValidIntId(friendId)) {
      throw new BadRequestException('Invalid user ID');
    }
    if (callerId === friendId) {
      throw new BadRequestException(selfMessage);
    }
  }

  private async requireCallerExists(callerId: number): Promise<void> {
    const exists = await this.userExists(callerId);
    if (!exists) {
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
