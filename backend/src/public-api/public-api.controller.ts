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
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiQuery,
  ApiSecurity,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import {
  ApiKeyGuard,
  type ApiKeyRequest,
} from '../api-keys/guards/api-key.guard.js';
import { INT_MAX } from '../common/int-id.js';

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
    UserProfileDetails,
  UsersService,
  type UsersSearchResult,
} from '../users/users.service.js';
import { PublicPostDto } from './dto/public-post.dto.js';
import { PublicPostsPageDto } from './dto/public-posts-page.dto.js';
import { PublicProfilesPageDto } from './dto/public-profiles-page.dto.js';
import { PublicUserProfileDetailsDto } from './dto/public-user-profile.dto.js';

const cursorSchema = { type: 'integer', minimum: 1, maximum: INT_MAX } as const;

@Controller('public')
@UseGuards(ApiKeyGuard)
@ApiSecurity('publicApiKey')
@ApiBadRequestResponse({ description: 'Invalid ID or query parameters.' })
@ApiUnauthorizedResponse({
  description: 'Missing, invalid, expired, or revoked API key.',
})
export class PublicApiController {
  constructor(
    private readonly postsService: PostsService,
    private readonly usersService: UsersService,
    private readonly friendsService: FriendsService,
  ) {}

  @Get('posts')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: PublicPostsPageDto })
  @ApiQuery({
    name: 'beforeId',
    required: false,
    description: 'Optional integer. Use `nextCursor` to fetch older posts.',
    schema: cursorSchema,
  })
  listPosts(
    @Req() request: ApiKeyRequest,
    @Query() query: ListPostsQueryDto,
  ): Promise<PostsListResult> {
    return this.postsService.listPosts(request.apiKey?.userId, query.beforeId);
  }

  @Get('posts/:id')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: PublicPostDto })
  @ApiNotFoundResponse({ description: 'Post not found.' })
  getPost(
    @Req() request: ApiKeyRequest,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<SafePost> {
    return this.postsService.getPost(request.apiKey?.userId, id);
  }

  @Get('users')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({description: 'A page of user profiles', type: PublicProfilesPageDto })
  @ApiQuery({
    name: 'q',
    required: true,
    type: String,
    description: 'Username search text, 1–20 characters after trimming.',
  })
  @ApiQuery({
    name: 'afterId',
    required: false,
    description:
      'Optional integer. Use `nextCursor` from the previous search page.',
    schema: cursorSchema,
  })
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
  @ApiOkResponse({ description: 'The user profile', type: PublicUserProfileDetailsDto })
  @ApiNotFoundResponse({ description: 'User not found.' })
  getProfile(@Param('id', ParseIntPipe) id: number): Promise<UserProfileDetails> {
    return this.usersService.getProfile(id);
  }

  @Get('friends')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({description: 'A page of friends', type: PublicProfilesPageDto })
  @ApiQuery({
    name: 'afterId',
    required: false,
    description:
      'Optional integer. Use `nextCursor` from the previous friends page.',
    schema: cursorSchema,
  })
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