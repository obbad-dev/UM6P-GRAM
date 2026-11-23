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
}