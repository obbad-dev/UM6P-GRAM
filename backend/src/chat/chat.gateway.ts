import {
  WebSocketGateway,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';

import type { Request } from 'express';

import {
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';

import { BadRequestException } from '@nestjs/common';
import { ChatService } from './chat.service.js';
import { WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: false,
  },
})
export class ChatGateway
  implements OnGatewayConnection, OnGatewayDisconnect {
	constructor(private readonly chatService: ChatService,) {}

	@WebSocketServer()
	server: Server;

	handleConnection(client: Socket)
	{
		const req = client.request as Request;
		const userId = req.session?.userId;

		if (!Number.isSafeInteger(userId) || !userId || userId <= 0) {
			console.log(`Unauthorized connection: ${client.id}`);
			client.disconnect(true);
			return;
		}

		client.data.userId = userId;

		client.join(`user:${userId}`);
		const  room = `user:${userId}`;

		const  connections = 
			this.server.sockets.adapter.rooms.get(room)?.size ?? 0;
		
		if (connections == 1) {
			this.server.to(`presence:${userId}`).emit('user_status_changed', { userId, online: true,});
		}

		console.log(`User ${userId} connected: ${client.id}`);
	}

	handleDisconnect(client: Socket) {
		const userId = client.data.userId;

		if (!Number.isSafeInteger(userId) || userId <= 0) {
			return;
		}

		const room = `user:${userId}`;

		const connections = this.server.sockets.adapter.rooms.get(room)?.size ?? 0;

		if (connections === 0) {
			this.server.to(`presence:${userId}`).emit('user_status_changed', { userId, online: false,});
		}
	}	
	@SubscribeMessage('get_conversation')
	async handleGetConversation( @ConnectedSocket() client: Socket, @MessageBody() data: { otherUserId: number; page?: number },) {
		const userId = client.data.userId;

		if (!Number.isSafeInteger(userId) || userId <= 0) {
			client.disconnect(true);
			return { ok: false, error: 'Unauthorized' };
		}

		if (!data || typeof data !== 'object' || Array.isArray(data)) {
			return { ok: false, error: 'Invalid request' };
		}

		try {
			const messages = await this.chatService.getConversation(userId, data.otherUserId, data.page ?? 1,);

			return { ok: true, messages };
		} catch (error) {
			if (error instanceof BadRequestException) {
				return { ok: false, error: error.message };
			}

			console.error('Failed to retrieve conversation:', error);
			return { ok: false, error: 'Unable to retrieve conversation' };
		}
	}
	@SubscribeMessage('send_message')
	async handleSendMessage( @ConnectedSocket() client: Socket, @MessageBody() data: { receiverId: number; content: string },) {
		const senderId = client.data.userId;

		// Only authenticated users can send messages.
		if (!Number.isSafeInteger(senderId) || senderId <= 0) {
			client.disconnect(true);
			return { ok: false, error: 'Unauthorized' };
		}

		if (!data || typeof data !== 'object' || Array.isArray(data)) {
			return { ok: false, error: 'Invalid message' };
		}

		try {
			const message = await this.chatService.saveMessage(senderId, data.receiverId, data.content,);

			this.server.to(`user:${message.receiverId}`).emit('new_message', message)
			return { ok: true, message };
		} catch (error) {
			if (error instanceof BadRequestException) {
			return { ok: false, error: error.message };
			}

			console.error('Failed to save message:', error);
			return { ok: false, error: 'Unable to save message' };
		}
	}
	@SubscribeMessage('get_user_status')
	handleGetUserStatus( @ConnectedSocket() client: Socket, @MessageBody() data: {userId: number},) {
		const calleId = client.data.userId;
		if (!Number.isSafeInteger(calleId) || calleId <= 0){
			client.disconnect(true);
			return { ok: false, error: 'Unauthorized'};
		}
		if (!data || !Number.isSafeInteger(data.userId) || data.userId <= 0) {
			return { ok: false, error: 'Invalid user ID' };
		}
		const	room = `user:${data.userId}`;
		const	connections = this.server.sockets.adapter.rooms.get(room)?.size ?? 0;
		return { ok: true, userId: data.userId, online: connections > 0, };
	}
	@SubscribeMessage('watch_user_status')
	handleWatchUserStatus(@ConnectedSocket() client: Socket, @MessageBody() data: { userId: number },) {
		const	calleId = client.data.userId;
		if (!Number.isSafeInteger(calleId) || calleId <= 0 ) {
			client.disconnect(true);
			return { ok: false, error: 'Unauthorized' };
		}
		if (!data || !Number.isSafeInteger(data.userId) || data.userId <= 0 ) {
			return { ok: false, error: 'Invalid user ID' };
		}
		client.join(`presence:${data.userId}`);
		const	connections = this.server.sockets.adapter.rooms.get(`user:${data.userId}`)?.size ?? 0;
		return { ok: true, userId: data.userId, online: connections > 0 };
	}
	@SubscribeMessage('unwatch_user_status')
	handleUnwatchUserStatus( @ConnectedSocket() client: Socket, @MessageBody() data: { userId: number },) {
		const	calleId = client.data.userId;

		if (!Number.isSafeInteger(calleId) || calleId <= 0 ) {
			client.disconnect(true);
			return { ok: false, error: 'Unauthorized' };
		}
		if (!data || !Number.isSafeInteger(data.userId) || data.userId <= 0 ) {
			return { ok: false, error: 'Invalid user ID' };
		}

		client.leave(`presence:${data.userId}`);
		return { ok: true };
	}
}