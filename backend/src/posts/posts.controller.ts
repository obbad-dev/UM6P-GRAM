import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import type { Request } from 'express';
import { SessionAuthGuard } from '../auth/guards/session-auth.guard.js';
import {
  PostsService,
  type CreatedPost,
  type SafePost,
} from './posts.service.js';
import { CreatePostDto } from './dto/create-post.dto.js';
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
    @UploadedFile(PostFileValidationPipe) file: PostUploadedFile,
  ): Promise<CreatedPost> {
    return this.postsService.createPost(req.session?.userId, dto, file);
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
}
