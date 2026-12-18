import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';


type ConversationRow = {
  userId: number;
  fullName: string;
  username: string;
  school: string;
  messageId: number | null;
  senderId: number | null;
  receiverId: number | null;
  content: string | null;
  createdAt: Date | null;
  readAt: Date | null;
};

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
  async getConversation( userId: number, otherUserId: number, page: number = 1,) {
	if (
		!Number.isSafeInteger(userId) || userId <= 0 || !Number.isSafeInteger(otherUserId) ||
		otherUserId <= 0 || userId === otherUserId || !Number.isSafeInteger(page) ||
		page < 1 || page > 1000 ) {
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


	async listConversations(userId: number, cursor?: string, otherUserId?: number,) {
		if (!Number.isSafeInteger(userId) || userId <= 0) {
			throw new BadRequestException('Invalid user ID');
		}

		const limit = 20;

		// 1. Find friends and the latest messages in each direction.
		const [friends, sent, received] = await Promise.all([
			this.prisma.friend.findMany({
				where: { userId,
					...(otherUserId !== undefined ? { friendId: otherUserId } : {}) },
				select: { friendId: true },
			}),

			this.prisma.message.findMany({
				where: { senderId: userId,
					...(otherUserId !== undefined ? { receiverId: otherUserId } : {}),
				},
				orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
				distinct: ['receiverId'],
				select: {
					id: true,
					senderId: true,
					receiverId: true,
					content: true,
					createdAt: true,
					readAt: true,
				},
			}),

			this.prisma.message.findMany({
				where: { receiverId: userId,
					...(otherUserId !== undefined ? { senderId: otherUserId } : {}),
				 },
				orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
				distinct: ['senderId'],
				select: {
					id: true,
					senderId: true,
					receiverId: true,
					content: true,
					createdAt: true,
					readAt: true,
				},
			}),
		]);

		// 2. Keep the latest message for each partner.
		type MessagePreview = (typeof sent)[number];
		const latestByUser = new Map<number, MessagePreview>();

		for (const message of [...sent, ...received]) {
				const partnerId = message.senderId === userId ? message.receiverId: message.senderId;

				const previous = latestByUser.get(partnerId);

				if ( !previous || message.createdAt > previous.createdAt ||
				(message.createdAt.getTime() === previous.createdAt.getTime() && message.id > previous.id)) {
					latestByUser.set(partnerId, message);
				}
		}

		// 3. Combine friends and message partners without duplicates.
		const partnerIds = [
			...new Set([
			...friends.map((friend) => friend.friendId),
			...latestByUser.keys(),
			]),
		];

		// 4. Retrieve their public profile information.
		const users = await this.prisma.user.findMany({
			where: { id: { in: partnerIds } },
			select: {
				id: true,
				fullname: true,
				username: true,
				school: true,
				profileImage: {
					select: {
						storageKey: true,
					},
				},
			},
		});

		const summaries = users.map((user) => ({
			user: {
				id: user.id,
				fullName: user.fullname,
				username: user.username,
				school: user.school,
				profileImage: user.profileImage,
			},
			lastMessage: latestByUser.get(user.id) ?? null,
		}));

		// 5. Sort latest conversations first; friends without messages last.
		summaries.sort((a, b) => {
			if (!a.lastMessage && !b.lastMessage) {
				return a.user.id - b.user.id;
			}

			if (!a.lastMessage) return 1;
			if (!b.lastMessage) return -1;

			return ( b.lastMessage.createdAt.getTime() - a.lastMessage.createdAt.getTime() ||
					 b.lastMessage.id - a.lastMessage.id || a.user.id - b.user.id );
		});

		// 6. Paginate the sorted results.
		let start = 0;

		if (cursor !== undefined) {
			const cursorId = Number(cursor);

			if ( !/^[1-9]\d*$/.test(cursor) || !Number.isSafeInteger(cursorId) || cursorId > 2147483647 ) {
				throw new BadRequestException('Invalid cursor');
			}

			const index = summaries.findIndex((item) => item.user.id === cursorId,);

			if (index === -1) {
				throw new BadRequestException('Invalid cursor');
			}

			start = index + 1;
		}

		const page = summaries.slice(start, start + limit);
		const hasMore = start + limit < summaries.length;

		return {
			items: page,
			nextCursor: hasMore
			? String(page[page.length - 1].user.id)
			: null,
		};
	}

	async	getConversationSummary(userId: number, otherUserId: number) {
		if (!Number.isSafeInteger(otherUserId) || otherUserId <= 0 || otherUserId === userId) {
			throw new BadRequestException('Invalid user ID');
		}
		const	result = await this.listConversations(userId, undefined, otherUserId, );
		if (result.items.length === 0) {
			throw new NotFoundException('Conversation not found');
		}

		return result.items[0];
	}

}