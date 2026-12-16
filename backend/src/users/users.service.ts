import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ConflictException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { Prisma, School } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  hasPrismaErrorCode,
  isPrismaWriteConflict,
} from '../prisma/prisma-error.js';
import { isValidIntId } from '../common/int-id.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { PostFileStorageService } from '../posts/storage/post-file-storage.service.js';
import { PostUploadedFile } from '../posts/pipes/post-file-validation.pipe.js';

const USERS_SEARCH_PAGE_SIZE = 20;

const SAFE_USER_SELECT = {
  id: true,
  username: true,
  createdAt: true,
  fullname: true,
  school: true,
  profileImage: {
    select: {
      storageKey: true,
    },
  },
} as const;

export interface UserProfile {
  id: number;
  username: string;
  fullName: string;
  school: School;
  profileImage: {
    storageKey: string;
  } | null;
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

interface ProfileImageData {
  originalName: string;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
}

interface ProfileUpdateData {
  username?: string;
  fullname?: string;
  bio?: string | null;
  school?: School;
  profileImage?: {
    create?: ProfileImageData & { userId: number };
    update?: ProfileImageData;
  };
}

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly postFileStorage: PostFileStorageService,
  ) {}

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
      profileImage: user.profileImage,
      bio: user.bio,
    };
  }

  async updateProfile(
    userId: number | undefined,
    dto: UpdateProfileDto,
    file?: PostUploadedFile,
  ): Promise<UserProfile> {
    const validCallerId = this.requireCallerId(userId);
    const data = this.buildProfileUpdateData(dto);

    if (file === undefined && Object.keys(data).length === 0) {
      throw new BadRequestException(
        'At least one field (username or fullName or school or bio) must be provided for update',
      );
    }

    await this.requireCallerExists(validCallerId);
    const imageData =
      file === undefined ? undefined : await this.saveProfileImage(file);
    const { updatedUser, previousStorageKey } = await this.writeProfileUpdate(
      validCallerId,
      data,
      imageData,
    );

    if (previousStorageKey !== undefined) {
      await this.cleanupStoredFile(previousStorageKey);
    }

    return {
      id: updatedUser.id,
      username: updatedUser.username,
      fullName: updatedUser.fullname,
      school: updatedUser.school,
      createdAt: updatedUser.createdAt,
      profileImage: updatedUser.profileImage,
    };
  }

  private buildProfileUpdateData(dto: UpdateProfileDto): ProfileUpdateData {
    const data: ProfileUpdateData = {};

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
    return data;
  }

  private async saveProfileImage(
    file: PostUploadedFile,
  ): Promise<ProfileImageData> {
    return {
      originalName: file.originalname || 'profile_image',
      storageKey: await this.postFileStorage.save(file),
      mimeType: file.mimetype,
      sizeBytes: file.size,
    };
  }

  private async writeProfileUpdate(
    userId: number,
    data: ProfileUpdateData,
    imageData?: ProfileImageData,
  ) {
    try {
      if (imageData !== undefined) {
        return await this.updateProfileWithImage(userId, data, imageData);
      }

      const updatedUser = await this.prisma.user.update({
        where: { id: userId },
        data,
        select: SAFE_USER_SELECT,
      });
      return { updatedUser, previousStorageKey: undefined };
    } catch (error) {
      if (imageData !== undefined) {
        await this.cleanupStoredFile(imageData.storageKey);
      }
      this.rethrowProfileUpdateError(error);
    }
  }

  private updateProfileWithImage(
    userId: number,
    data: ProfileUpdateData,
    imageData: ProfileImageData,
  ) {
    return this.prisma.$transaction(
      async (tx) => {
        const currentUser = await tx.user.findUnique({
          where: { id: userId },
          select: {
            profileImageId: true,
            profileImage: { select: { storageKey: true } },
          },
        });
        if (currentUser === null) {
          throw new UnauthorizedException('Authentication required');
        }

        data.profileImage =
          currentUser.profileImageId === null
            ? { create: { ...imageData, userId } }
            : { update: imageData };
        const updatedUser = await tx.user.update({
          where: { id: userId },
          data,
          select: SAFE_USER_SELECT,
        });
        return {
          updatedUser,
          previousStorageKey: currentUser.profileImage?.storageKey,
        };
      },
      { isolationLevel: 'Serializable' },
    );
  }

  private rethrowProfileUpdateError(error: unknown): never {
    if (isPrismaWriteConflict(error)) {
      throw new ConflictException(
        'Profile update conflicted with another request. Please retry.',
      );
    }
    if (hasPrismaErrorCode(error, 'P2002')) {
      throw new ConflictException('Username is already in use');
    }
    if (hasPrismaErrorCode(error, 'P2025')) {
      throw new UnauthorizedException('Authentication required');
    }
    throw error;
  }

  private async cleanupStoredFile(storageKey: string): Promise<void> {
    try {
      await this.postFileStorage.remove(storageKey);
    } catch (cleanupError) {
      this.logger.error(
        `Failed to remove uploaded file "${storageKey}"`,
        String(cleanupError),
      );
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
        afterId !== undefined
          ? { not: validCallerId, gt: afterId }
          : { not: validCallerId },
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
      profileImage: user.profileImage,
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
