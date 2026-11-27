import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  async saveMessage(
    senderId: number,
    receiverId: number,
    content: string,
  ) {
    if (
      !Number.isSafeInteger(senderId) ||
      senderId <= 0 ||
      !Number.isSafeInteger(receiverId) ||
      receiverId <= 0
    ) {
      throw new BadRequestException('Invalid user ID');
    }

    if (senderId === receiverId) {
      throw new BadRequestException('Cannot message yourself');
    }

    if (typeof content !== 'string') {
      throw new BadRequestException('Invalid message');
    }

    const text = content.trim();

    if (!text || text.length > 2000) {
      throw new BadRequestException('Invalid message length');
    }

    return this.prisma.message.create({
      data: {
        senderId,
        receiverId,
        content: text,
      },
    });
  }
  async getConversation(
	userId: number,
	otherUserId: number,
	page: number = 1,
	) {
	if (
		!Number.isSafeInteger(userId) ||
		userId <= 0 ||
		!Number.isSafeInteger(otherUserId) ||
		otherUserId <= 0 ||
		userId === otherUserId ||
		!Number.isSafeInteger(page) ||
		page < 1 ||
		page > 1000
	) {
		throw new BadRequestException('Invalid conversation parameters');
	}

	const limit = 50;

	return this.prisma.message.findMany({
		where: {
		OR: [
			{ senderId: userId, receiverId: otherUserId },
			{ senderId: otherUserId, receiverId: userId },
		],
		},
		orderBy: [
		{ createdAt: 'desc' },
		{ id: 'desc' },
		],
		skip: (page - 1) * limit,
		take: limit,
	});
	}
}