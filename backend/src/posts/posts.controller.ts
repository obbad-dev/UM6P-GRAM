import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import type { Request } from 'express';
import { SessionAuthGuard } from '../auth/guards/session-auth.guard.js';
import {
  PostsService,
  type CreatedPost,
  type PostsListResult,
  type SafePost,
} from './posts.service.js';
import { CreatePostDto } from './dto/create-post.dto.js';
import { ListPostsQueryDto } from './dto/list-posts-query.dto.js';
import { UpdatePostDto } from './dto/update-post.dto.js';
import { PostUploadInterceptor } from './interceptors/post-upload.interceptor.js';
import {
  PostFileValidationPipe,
  type PostUploadedFile,
} from './pipes/post-file-validation.pipe.js';

@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Post()
  @UseGuards(SessionAuthGuard)
  @UseInterceptors(PostUploadInterceptor)
  @Header('Cache-Control', 'no-store')
  createPost(
    @Req() req: Request,
    @Body() dto: CreatePostDto,
    @UploadedFile(PostFileValidationPipe) file: PostUploadedFile | undefined,
  ): Promise<CreatedPost> {
    return this.postsService.createPost(req.session?.userId, dto, file);
  }

  @Get()
  @UseGuards(SessionAuthGuard)
  @Header('Cache-Control', 'no-store')
  listPosts(
    @Req() req: Request,
    @Query() query: ListPostsQueryDto,
  ): Promise<PostsListResult> {
    return this.postsService.listPosts(req.session?.userId, query.beforeId);
  }

  @Get(':id')
  @UseGuards(SessionAuthGuard)
  @Header('Cache-Control', 'no-store')
  getPost(
    @Req() req: Request,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<SafePost> {
    return this.postsService.getPost(req.session?.userId, id);
  }

  @Patch(':id')
  @UseGuards(SessionAuthGuard)
  @Header('Cache-Control', 'no-store')
  updatePost(
    @Req() req: Request,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePostDto,
  ): Promise<SafePost> {
    return this.postsService.updatePost(req.session?.userId, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @UseGuards(SessionAuthGuard)
  @Header('Cache-Control', 'no-store')
  deletePost(
    @Req() req: Request,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<void> {
    return this.postsService.deletePost(req.session?.userId, id);
  }

  @Put(':id/like')
  @HttpCode(204)
  @UseGuards(SessionAuthGuard)
  @Header('Cache-Control', 'no-store')
  likePost(
    @Req() req: Request,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<void> {
    return this.postsService.likePost(req.session?.userId, id);
  }

  @Delete(':id/like')
  @HttpCode(204)
  @UseGuards(SessionAuthGuard)
  @Header('Cache-Control', 'no-store')
  unlikePost(
    @Req() req: Request,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<void> {
    return this.postsService.unlikePost(req.session?.userId, id);
  }

  @Get(':id/file')
  @UseGuards(SessionAuthGuard)
  @Header('Cache-Control', 'no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async getPostFile(
    @Req() req: Request,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<StreamableFile> {
    const { buffer, mimeType } = await this.postsService.getPostFile(
      req.session?.userId,
      id,
    );
    const disposition = mimeType.startsWith('image/')
      ? 'inline'
      : mimeType === 'application/pdf'
        ? 'attachment; filename="post.pdf"'
        : 'attachment';

    return new StreamableFile(buffer, {
      type: mimeType,
      disposition,
    });
  }
}
