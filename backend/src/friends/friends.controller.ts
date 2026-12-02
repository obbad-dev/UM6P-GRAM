import { Controller, Delete, Header, HttpCode, Param, ParseIntPipe, Put, Req, UseGuards, } from '@nestjs/common';
import { FriendsService } from './friends.service.js';
import { SessionAuthGuard } from '../auth/guards/session-auth.guard.js';
import type { Request } from 'express'

@Controller('friends')
export class FriendsController {
  constructor(private readonly friendsService: FriendsService) {}

  @Put('/:friendId')
  @UseGuards(SessionAuthGuard)
  @Header('Cache-Control', 'no-store')
  @HttpCode(204)
  async addFriend(@Req() req: Request, @Param('friendId', ParseIntPipe) friendId: number): Promise<void> {
    const callerId = req.session?.userId;
    await this.friendsService.addFriend(callerId, friendId);
  }

  @Delete('/:friendId')
  @UseGuards(SessionAuthGuard)
  @Header('Cache-Control', 'no-store')
  @HttpCode(204)
  async removeFriend(@Req() req: Request, @Param('friendId', ParseIntPipe) friendId: number): Promise<void> {
    const callerId = req.session?.userId;
    await this.friendsService.removeFriend(callerId, friendId);
  }
}
