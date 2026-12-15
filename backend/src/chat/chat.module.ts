import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { ChatGateway } from './chat.gateway.js';
import { ChatService } from './chat.service.js';
import { ConversationsController } from './conv.controller.js';

@Module({
  imports: [PrismaModule],
  controllers: [ConversationsController],
  providers: [ChatGateway, ChatService],
})
export class ChatModule {}