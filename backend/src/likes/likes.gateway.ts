import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';

import { BadRequestException } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import type { Request } from 'express';
import { LikesService } from './likes.service.js';

@WebSocketGateway({
  cors: { origin: false },
})
export class LikesGateway {
  @WebSocketServer()
  server: Server;

  constructor(private readonly likesService: LikesService) {}

  @SubscribeMessage('like_post')
  async handleLike(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { postId: number },
  ) {
    return this.updateLike(client, data, true);
  }

  @SubscribeMessage('unlike_post')
  async handleUnlike(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { postId: number },
  ) {
    return this.updateLike(client, data, false);
  }

  private async updateLike(
    client: Socket,
    data: { postId: number },
    liked: boolean,
  ) {
    const req = client.request as Request;
    const userId = req.session?.userId;

    if (!Number.isSafeInteger(userId) || !userId || userId <= 0) {
      client.disconnect(true);
      return { ok: false, error: 'Unauthorized' };
    }

    if (!data || !Number.isSafeInteger(data.postId) || data.postId <= 0) {
      return { ok: false, error: 'Invalid post ID' };
    }

    try {
      const result = liked
        ? await this.likesService.likePost(userId, data.postId)
        : await this.likesService.unlikePost(userId, data.postId);

      this.server.to(`post:${data.postId}`).emit(
        'likes_updated',
		{
		  postId: result.postId,
    	  likesCount: result.likesCount,	
		},
      );

      return { ok: true, ...result };
    } catch (error) {
      if (error instanceof BadRequestException) {
        return { ok: false, error: error.message };
      }

      console.error('Like operation failed:', error);
      return { ok: false, error: 'Like operation failed' };
    }
  }
  @SubscribeMessage('watch_post')
handleWatchPost(
  @ConnectedSocket() client: Socket,
  @MessageBody() data: { postId: number },
) {
  const userId = (client.request as Request).session?.userId;

  if (!Number.isSafeInteger(userId) || !userId || userId <= 0) {
    client.disconnect(true);
    return { ok: false, error: 'Unauthorized' };
  }

  if (!data || !Number.isSafeInteger(data.postId) || data.postId <= 0) {
    return { ok: false, error: 'Invalid post ID' };
  }

  client.join(`post:${data.postId}`);

  return { ok: true, postId: data.postId };
}

@SubscribeMessage('unwatch_post')
handleUnwatchPost(
  @ConnectedSocket() client: Socket,
  @MessageBody() data: { postId: number },
) {
  const userId = (client.request as Request).session?.userId;

  if (!Number.isSafeInteger(userId) || !userId || userId <= 0) {
    client.disconnect(true);
    return { ok: false, error: 'Unauthorized' };
  }

  if (!data || !Number.isSafeInteger(data.postId) || data.postId <= 0) {
    return { ok: false, error: 'Invalid post ID' };
  }

  client.leave(`post:${data.postId}`);

  return { ok: true, postId: data.postId };
}
}