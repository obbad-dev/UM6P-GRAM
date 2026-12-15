import {
	Controller,
	Get,
	Header,
	Query,
	Req,
	UnauthorizedException,
	UseGuards,
} from '@nestjs/common';
import type {Request } from 'express';
import { SessionAuthGuard } from '../auth/guards/session-auth.guard.js';
import { ChatService } from './chat.service.js';

@Controller('conversations')
@UseGuards(SessionAuthGuard)
export	class ConversationsController {
	constructor(private readonly chatService: ChatService) {}
	@Get()
	@Header('Cache-Control', 'no-store')
	listConversations(
		@Req() req: Request,
		@Query('cursor') cursor?: string,
	) {
		const	userId = req.session?.userId;

		if (
			typeof userId !== 'number' ||
			!Number.isSafeInteger(userId) ||
			userId <= 0
		) {
			throw new UnauthorizedException('Authentication required');
		}
		return this.chatService.listConversations(userId, cursor);
	}

}
