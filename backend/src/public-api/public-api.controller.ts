import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiCreatedResponse,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiQuery,
  ApiSecurity,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';

import {
  ApiKeyGuard,
  type ApiKeyRequest,
} from '../api-keys/guards/api-key.guard.js';
import { INT_MAX } from '../common/int-id.js';
import { CreatePostDto } from '../posts/dto/create-post.dto.js';
import { ListPostsQueryDto } from '../posts/dto/list-posts-query.dto.js';
import { UpdatePostDto } from '../posts/dto/update-post.dto.js';
import {
  PostsService,
  type PostsListResult,
  type SafePost,
} from '../posts/posts.service.js';
import { PublicPostDto } from './dto/public-post.dto.js';
import { PublicPostsPageDto } from './dto/public-posts-page.dto.js';

const cursorSchema = { type: 'integer', minimum: 1, maximum: INT_MAX } as const;

@Controller('public')
@UseGuards(ApiKeyGuard, ThrottlerGuard)
@ApiSecurity('publicApiKey')
@ApiBadRequestResponse({ description: 'Invalid ID or query parameters.' })
@ApiUnauthorizedResponse({
  description: 'Missing, invalid, expired, or revoked API key.',
})
@ApiTooManyRequestsResponse({
  description:
    'API key limit exceeded. Wait for the number of seconds in Retry-After before retrying.',
})
export class PublicApiController {
  constructor(private readonly postsService: PostsService) {}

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

  @Post('posts')
  @Header('Cache-Control', 'no-store')
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['content'],
      additionalProperties: false,
      properties: {
        content: {
          type: 'string',
          minLength: 1,
          maxLength: 2000,
          example: 'hello world',
        },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Send 1–2,000 characters after trimming, with no extra fields.',
  })
  @ApiCreatedResponse({type: PublicPostDto})
  createPost(@Body() dto: CreatePostDto, @Req() req: ApiKeyRequest){
    return this.postsService.createPost(req.apiKey?.userId, dto, undefined);
  }

  @Put('posts/:id/content')
  @Header('Cache-Control', 'no-store')
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['content'],
      additionalProperties: false,
      properties: {
        content: {
          type: 'string',
          nullable: true,
          maxLength: 2000,
          example: 'Updated text',
          description:
            'Null or blank text clears the caption only when the post has an attachment.',
        },
      },
    },
  })
  @ApiOkResponse({ description: 'The updated post', type: PublicPostDto })
  @ApiConflictResponse({
    description: 'The post changed during this request. Retry the update.',
  })
  @ApiForbiddenResponse({ description: 'Only the post owner can edit it.' })
  @ApiNotFoundResponse({ description: 'Post not found.' })
  @ApiBadRequestResponse({
    description:
      'Invalid post ID or request body; text can only be cleared from a post with an attachment.',
  })
  updatePostContent(
    @Req() request: ApiKeyRequest,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePostDto,
  ): Promise<SafePost> {
    return this.postsService.updatePost(request.apiKey?.userId, id, dto);
  }

  @Delete('posts/:id')
  @HttpCode(204)
  @Header('Cache-Control', 'no-store')
  @ApiNoContentResponse()
  @ApiBadRequestResponse({ description: 'Invalid post ID.' })
  @ApiForbiddenResponse({ description: 'Only the post owner can delete it.' })
  @ApiNotFoundResponse({ description: 'Post not found.' })
  deletePost(
    @Req() request: ApiKeyRequest,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<void> {
    return this.postsService.deletePost(request.apiKey?.userId, id);
  }
}
