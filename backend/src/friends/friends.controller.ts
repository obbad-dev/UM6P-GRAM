import {
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  ParseIntPipe,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { FriendsService, type FriendsListResult } from './friends.service.js';
import { SessionAuthGuard } from '../auth/guards/session-auth.guard.js';
import { ListFriendsQueryDto } from './dto/list-friends-query.dto.js';

@Controller('friends')
export class FriendsController {
  constructor(private readonly friendsService: FriendsService) {}

  @Get()
  @UseGuards(SessionAuthGuard)
  @Header('Cache-Control', 'no-store')
  listFriends(
    @Req() req: Request,
    @Query() query: ListFriendsQueryDto,
  ): Promise<FriendsListResult> {
    return this.friendsService.listFriends(req.session?.userId, query.afterId);
  }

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
