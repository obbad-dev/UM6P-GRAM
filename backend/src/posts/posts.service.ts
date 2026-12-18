import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  hasPrismaErrorCode,
  isPrismaWriteConflict,
} from '../prisma/prisma-error.js';
import { isValidIntId } from '../common/int-id.js';
import type { CreatePostDto } from './dto/create-post.dto.js';
import type { UpdatePostDto } from './dto/update-post.dto.js';
import type { PostUploadedFile } from './pipes/post-file-validation.pipe.js';
import { PostFileStorageService } from './storage/post-file-storage.service.js';
import { School } from '../generated/prisma/enums.js';

const POSTS_PAGE_SIZE = 20;

const SAFE_POST_SELECT = {
  id: true,
  content: true,
  createdAt: true,
  updatedAt: true,
  author: {
    select: {
      id: true,
      username: true,
      fullname: true,
      school: true,
      profileImage: {
        select: {
          storageKey: true,
        },
      },
    },
  },
  upload: {
    select: {
      id: true,
      mimeType: true,
      sizeBytes: true,
      storageKey: true,
    },
  },
  _count: { select: {likes: true } }
} as const;

interface PostRow {
  id: number;
  content: string | null;
  createdAt: Date;
  updatedAt: Date;
  author: {
    id: number;
    username: string;
    fullname: string;
    school: School;
    profileImage: {
      storageKey: string;
    } | null;
  };
  _count: { likes: number };
  likes: {id: number}[];
  upload: SafePost['upload'];
}

export interface SafePost {
  id: number;
  content: string | null;
  createdAt: Date;
  updatedAt: Date;
  author: {
    id: number;
    username: string;
    fullName: string;
    school: School;
    profileImage: {
      storageKey: string;
    } | null;
  };
  upload: {
    id: number;
    mimeType: string;
    sizeBytes: number;
    storageKey: string;
  } | null;
  likesCount: number;
  isLiked: boolean;
}

export type CreatedPost = SafePost;

export interface PostsListResult {
  items: SafePost[];
  nextCursor: number | null;
}

@Injectable()
export class PostsService {
  private readonly logger = new Logger(PostsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly fileStorage: PostFileStorageService,
  ) {}

  async createPost(
    callerId: number | undefined,
    dto: CreatePostDto,
    file: PostUploadedFile | undefined,
  ): Promise<SafePost> {
    const content = dto.content ?? null;
    if (!file && content === null) {
      throw new BadRequestException(
        'upload or content one of them is required',
      );
    }

    const validCallerId = this.requireCallerId(callerId);
    await this.requireCallerExists(validCallerId);
    let storageKey: string | undefined = undefined;

    try {
      let post: PostRow;
      if (file === undefined) {
        post = await this.prisma.post.create({
          data: {
            authorId: validCallerId,
            content: dto.content,
          },
          select: this.selectPostForViewer(validCallerId),
        });
      } else {
        storageKey = await this.fileStorage.save(file);
        post = await this.prisma.post.create({
          data: {
            authorId: validCallerId,
            content,
            upload: {
              create: {
                userId: validCallerId,
                storageKey,
                mimeType: file.mimetype,
                sizeBytes: file.size,
                originalName: file.originalname || 'upload',
              },
            },
          },
          select: this.selectPostForViewer(validCallerId),
        });
      }
      return this.convertToSafePost(post);
    } catch (error) {
      if (storageKey !== undefined)
        await this.cleanupStoredFile(storageKey, 'after database failure');
      if (
        hasPrismaErrorCode(error, 'P2003') ||
        hasPrismaErrorCode(error, 'P2025')
      ) {
        await this.requireCallerExists(validCallerId);
      }

      throw error;
    }
  }
  private selectPostForViewer(userId: number) {
    return {
      ...SAFE_POST_SELECT,
      likes: {
        where: { userId },
        select: { id: true },
      },
    } as const;
  }
  private convertToSafePost(post: PostRow): SafePost {
    return {
      id: post.id,
      content: post.content,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
      author: {
        id: post.author.id,
        username: post.author.username,
        fullName: post.author.fullname,
        school: post.author.school,
        profileImage: post.author.profileImage,
      },
      upload: post.upload
        ? {
            id: post.upload.id,
            mimeType: post.upload.mimeType,
            sizeBytes: post.upload.sizeBytes,
            storageKey: post.upload.storageKey,
          }
        : null,
    likesCount: post._count.likes,
    isLiked: post.likes.length > 0,
    };
  }

  async getPost(
    callerId: number | undefined,
    postId: number,
  ): Promise<SafePost> {
    const validCallerId = this.requireCallerId(callerId);
    const validPostId = this.requirePostId(postId);

    await this.requireCallerExists(validCallerId);
    const post = await this.prisma.$transaction(
      (tx) => tx.post.findUnique({
          where: { id: validPostId },
          select: this.selectPostForViewer(validCallerId),
        }),
      { isolationLevel: 'RepeatableRead' },
    );
    if (!post) {
      throw new NotFoundException('Post not found');
    }
    return this.convertToSafePost(post);
  }

  async listPosts(
    callerId: number | undefined,
    beforeId?: number,
    onlyMine: boolean = false,
  ): Promise<PostsListResult> {
    const validCallerId = this.requireCallerId(callerId);

    if (beforeId !== undefined && !isValidIntId(beforeId)) {
      throw new BadRequestException('Invalid cursor ID');
    }

    await this.requireCallerExists(validCallerId);

    const where: {
      id?: { lt: number };
      authorId?: number,
    } = {};

    if (beforeId !== undefined) {
      where.id = { lt: beforeId };
    }
    if (onlyMine)
      where.authorId = validCallerId;

    const rows = await this.prisma.$transaction(
      (tx) => tx.post.findMany({
        where,
        orderBy: { id: 'desc' },
        take: POSTS_PAGE_SIZE + 1,
        select: this.selectPostForViewer(validCallerId)
    }),
    { isolationLevel: 'RepeatableRead' },
  );

    const hasMore = rows.length > POSTS_PAGE_SIZE;
    const items = rows.slice(0, POSTS_PAGE_SIZE);
    const nextCursor = hasMore ? items[items.length - 1].id : null;
    const safeItems = items.map((item) => this.convertToSafePost(item));

    return { items: safeItems, nextCursor };
  }

  async updatePost(
    callerId: number | undefined,
    postId: number,
    dto: UpdatePostDto,
  ): Promise<SafePost> {
    const validCallerId = this.requireCallerId(callerId);
    const validPostId = this.requirePostId(postId);

    await this.requireCallerExists(validCallerId);

    const existingPost = await this.prisma.post.findUnique({
      where: { id: validPostId },
      select: { authorId: true, upload: { select: { id: true } } },
    });
    if (!existingPost) {
      throw new NotFoundException('Post not found');
    }
    if (existingPost.authorId !== validCallerId) {
      throw new ForbiddenException('You can only update your own posts');
    }
    if (existingPost.upload == null && dto.content === null) {
      throw new BadRequestException('Post content cannot be null');
    }
    try {
      const updatedPost = await this.prisma.$transaction(
        (tx) => tx.post.update({
            where: { id: validPostId, authorId: validCallerId },
            data: { content: dto.content },
            select: this.selectPostForViewer(validCallerId),
          }),
        { isolationLevel: 'RepeatableRead' },
      );
      return this.convertToSafePost(updatedPost);

    } catch (error) {
      if (isPrismaWriteConflict(error)) {
        throw new ConflictException(
          'The post changed during this request. Please retry.',
        );
      }
      this.rethrowPostMutationError(error);
    }
  }

  async deletePost(
    callerId: number | undefined,
    postId: number,
  ): Promise<void> {
    const validCallerId = this.requireCallerId(callerId);
    const validPostId = this.requirePostId(postId);

    await this.requireCallerExists(validCallerId);

    let storageKey: string | null;
    try {
        const existingPost = await this.prisma.post.findUnique({
          where: { id: validPostId },
          select: {
            authorId: true,
            upload: {
              select: { storageKey: true },
            },
          },
        });
        if (!existingPost) {
          throw new NotFoundException('Post not found');
        }
        if (existingPost.authorId !== validCallerId) {
          throw new ForbiddenException('You can only delete your own posts');
        }
         await this.prisma.post.delete({
          where: { id: validPostId, authorId: validCallerId },
        });
        storageKey =  existingPost.upload?.storageKey ?? null;
    } catch (error) {
      this.rethrowPostMutationError(error);
    }
    if (storageKey) {
      await this.cleanupStoredFile(storageKey, 'after deleting post');
    }
  }

  async likePost(callerId: number | undefined, postId: number): Promise<void> {
    const validCallerId = this.requireCallerId(callerId);
    const validPostId = this.requirePostId(postId);

    await this.requireCallerExists(validCallerId);

    const post = await this.prisma.post.findUnique({
      where: { id: validPostId },
      select: { id: true },
    });
    if (!post) {
      throw new NotFoundException('Post not found');
    }

    try {
      await this.prisma.like.createMany({
        data: [{ userId: validCallerId, postId: validPostId }],
        skipDuplicates: true,
      });
    } catch (error) {
      if (hasPrismaErrorCode(error, 'P2003')) {
        await this.requireCallerExists(validCallerId);
        throw new NotFoundException('Post not found');
      }
      throw error;
    }
  }

  async unlikePost(
    callerId: number | undefined,
    postId: number,
  ): Promise<void> {
    const validCallerId = this.requireCallerId(callerId);
    const validPostId = this.requirePostId(postId);

    await this.requireCallerExists(validCallerId);

    await this.prisma.like.deleteMany({
      where: {
        userId: validCallerId,
        postId: validPostId,
      },
    });
  }

  private rethrowPostMutationError(error: unknown): never {
    if (hasPrismaErrorCode(error, 'P2025')) {
      throw new NotFoundException('Post not found');
    }
    throw error;
  }

  private requireCallerId(callerId: number | undefined): number {
    if (!isValidIntId(callerId)) {
      throw new UnauthorizedException('Authentication required');
    }
    return callerId;
  }

  private requirePostId(postId: number): number {
    if (!isValidIntId(postId)) {
      throw new BadRequestException('Invalid post ID');
    }
    return postId;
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

  private async cleanupStoredFile(
    storageKey: string,
    context: string,
  ): Promise<void> {
    try {
      await this.fileStorage.remove(storageKey);
    } catch (cleanupError) {
      this.logger.error(
        `Failed to remove uploaded file "${storageKey}" ${context}`,
        String(cleanupError),
      );
    }
  }
}
