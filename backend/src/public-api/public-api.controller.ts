import {
  Controller,
  Get,
  Header,
  Param,
  ParseIntPipe,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiSecurity } from '@nestjs/swagger';

import {
  ApiKeyGuard,
  type ApiKeyRequest,
} from '../api-keys/guards/api-key.guard.js';

import { ListFriendsQueryDto } from '../friends/dto/list-friends-query.dto.js';
import {
  FriendsService,
  type FriendsListResult,
} from '../friends/friends.service.js';

import { ListPostsQueryDto } from '../posts/dto/list-posts-query.dto.js';

import {
  PostsService,
  type PostsListResult,
  type SafePost,
} from '../posts/posts.service.js';

import { SearchUsersQueryDto } from '../users/dto/search-users-query.dto.js';
import {
  UsersService,
  type PublicUserProfile,
  type UsersSearchResult,
} from '../users/users.service.js';

@Controller('public')
@UseGuards(ApiKeyGuard)
@ApiSecurity('publicApiKey')
export class PublicApiController {
  constructor(
    private readonly postsService: PostsService,
    private readonly usersService: UsersService,
    private readonly friendsService: FriendsService,
  ) {}

  @Get('posts')
  @Header('Cache-Control', 'no-store')
  listPosts(
    @Req() request: ApiKeyRequest,
    @Query() query: ListPostsQueryDto,
  ): Promise<PostsListResult> {
    return this.postsService.listPosts(request.apiKey?.userId, query.beforeId);
  }

  @Get('posts/:id')
  @Header('Cache-Control', 'no-store')
  getPost(
    @Req() request: ApiKeyRequest,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<SafePost> {
    return this.postsService.getPost(request.apiKey?.userId, id);
  }

  @Get('users')
  @Header('Cache-Control', 'no-store')
  searchUsers(
    @Req() request: ApiKeyRequest,
    @Query() query: SearchUsersQueryDto,
  ): Promise<UsersSearchResult> {
    return this.usersService.searchUsers(
      request.apiKey?.userId,
      query.q,
      query.afterId,
    );
  }

  @Get('users/:id')
  @Header('Cache-Control', 'no-store')
  getProfile(@Param('id', ParseIntPipe) id: number): Promise<PublicUserProfile> {
    return this.usersService.getProfile(id);
  }

  @Get('friends')
  @Header('Cache-Control', 'no-store')
  listFriends(
    @Req() request: ApiKeyRequest,
    @Query() query: ListFriendsQueryDto,
  ): Promise<FriendsListResult> {
    return this.friendsService.listFriends(
      request.apiKey?.userId,
      query.afterId,
    );
  }
}
