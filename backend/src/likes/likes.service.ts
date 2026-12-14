import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class LikesService {
  constructor(private readonly prisma: PrismaService) {}

  async likePost(userId: number, postId: number) {
    if (
      !Number.isSafeInteger(userId) || userId <= 0 ||
      !Number.isSafeInteger(postId) || postId <= 0
    ) {
      throw new BadRequestException('Invalid user or post ID');
    }

    const post = await this.prisma.post.findUnique({
      where: { id: postId },
    });

    if (!post) {
      throw new BadRequestException('Post not found');
    }

    await this.prisma.like.upsert({
      where: {
        userId_postId: { userId, postId },
      },
      update: {},
      create: { userId, postId },
    });

    const likesCount = await this.prisma.like.count({
      where: { postId },
    });

    return { postId, likesCount, liked: true };
  }
  async unlikePost(userId: number, postId: number) {
	if (
		!Number.isSafeInteger(userId) || userId <= 0 ||
		!Number.isSafeInteger(postId) || postId <= 0
	) {
		throw new BadRequestException('Invalid user or post ID');
	}

	const post = await this.prisma.post.findUnique({
		where: { id: postId },
	});

	if (!post) {
		throw new BadRequestException('Post not found');
	}

	await this.prisma.like.deleteMany({
		where: { userId, postId },
	});

	const likesCount = await this.prisma.like.count({
		where: { postId },
	});

	return { postId, likesCount, liked: false };
	}
}
