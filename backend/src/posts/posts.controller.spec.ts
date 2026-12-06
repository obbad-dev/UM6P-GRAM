import 'reflect-metadata';
import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
  vi,
} from 'vitest';
import {
  ForbiddenException,
  NotFoundException,
  ParseIntPipe,
  RequestMethod,
  StreamableFile,
  UnauthorizedException,
  ValidationPipe,
  type INestApplication,
} from '@nestjs/common';
import {
  GUARDS_METADATA,
  HEADERS_METADATA,
  HTTP_CODE_METADATA,
  INTERCEPTORS_METADATA,
  METHOD_METADATA,
  PARAMTYPES_METADATA,
  PATH_METADATA,
  ROUTE_ARGS_METADATA,
} from '@nestjs/common/constants.js';
import { RouteParamtypes } from '@nestjs/common/enums/route-paramtypes.enum.js';
import { Test } from '@nestjs/testing';
import type { Request } from 'express';
import type { Server } from 'node:http';
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { PostsController } from './posts.controller.js';
import { PostsModule } from './posts.module.js';
import {
  PostsService,
  type CreatedPost,
  type PostsListResult,
  type SafePost,
} from './posts.service.js';
import { CreatePostDto, MAX_POST_CONTENT_LENGTH } from './dto/create-post.dto.js';
import { ListPostsQueryDto } from './dto/list-posts-query.dto.js';
import { UpdatePostDto } from './dto/update-post.dto.js';
import { PostUploadInterceptor } from './interceptors/post-upload.interceptor.js';
import {
  MAX_POST_FILE_BYTES,
  PostFileValidationPipe,
  type PostUploadedFile,
} from './pipes/post-file-validation.pipe.js';
import { SessionAuthGuard } from '../auth/guards/session-auth.guard.js';
import { PrismaService } from '../prisma/prisma.service.js';

const VALID_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d,
  0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01,
  0x00, 0x00, 0x00, 0x01,
  0x08, 0x06, 0x00, 0x00, 0x00,
  0x1f, 0x15, 0xc4, 0x89,
  0x00, 0x00, 0x00, 0x00,
  0x49, 0x44, 0x41, 0x54,
  0x00, 0x00, 0x00, 0x00,
  0x00, 0x00, 0x00, 0x00,
  0x49, 0x45, 0x4e, 0x44,
  0xae, 0x42, 0x60, 0x82,
]);

const VALID_PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n');

async function readStreamToBuffer(
  stream: NodeJS.ReadableStream,
): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

describe('PostsController', () => {
  describe('unit and metadata', () => {
    let controller: PostsController;
    let postsService: {
      createPost: ReturnType<typeof vi.fn>;
      listPosts: ReturnType<typeof vi.fn>;
      getPost: ReturnType<typeof vi.fn>;
      updatePost: ReturnType<typeof vi.fn>;
      deletePost: ReturnType<typeof vi.fn>;
      likePost: ReturnType<typeof vi.fn>;
      unlikePost: ReturnType<typeof vi.fn>;
      getPostFile: ReturnType<typeof vi.fn>;
    };

    const mockCreatedPost: CreatedPost = {
      id: 101,
      content: 'Hello campus',
      createdAt: new Date('2026-12-05T12:00:00.000Z'),
      updatedAt: new Date('2026-12-05T12:00:00.000Z'),
      author: {
        id: 7,
        username: 'oualid_dev',
      },
      upload: {
        id: 55,
        mimeType: 'image/png',
        sizeBytes: VALID_PNG.length,
      },
    };

    beforeEach(() => {
      postsService = {
        createPost: vi.fn(),
        listPosts: vi.fn(),
        getPost: vi.fn(),
        updatePost: vi.fn(),
        deletePost: vi.fn(),
        likePost: vi.fn(),
        unlikePost: vi.fn(),
        getPostFile: vi.fn(),
      };
      controller = new PostsController(postsService as unknown as PostsService);
    });

    it('forwards session caller ID, DTO, and validated file to postsService.createPost', async () => {
      postsService.createPost.mockResolvedValueOnce(mockCreatedPost);
      const req = { session: { userId: 7 } } as Request;
      const dto = Object.assign(new CreatePostDto(), {
        content: 'Hello campus',
      });
      const file: PostUploadedFile = {
        fieldname: 'file',
        originalname: 'photo.png',
        mimetype: 'image/png',
        size: VALID_PNG.length,
        buffer: VALID_PNG,
      };

      const result = await controller.createPost(req, dto, file);

      expect(postsService.createPost).toHaveBeenCalledTimes(1);
      expect(postsService.createPost).toHaveBeenCalledWith(7, dto, file);
      expect(result).toEqual(mockCreatedPost);
    });

    it.each([
      ['missing session', {} as Request],
      ['missing userId in session', { session: {} } as Request],
    ])('forwards undefined caller ID when request has %s', async (_, req) => {
      postsService.createPost.mockRejectedValueOnce(
        new UnauthorizedException('Authentication required'),
      );
      const dto = new CreatePostDto();
      const file: PostUploadedFile = {
        mimetype: 'image/png',
        size: VALID_PNG.length,
        buffer: VALID_PNG,
      };

      await expect(controller.createPost(req, dto, file)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
      expect(postsService.createPost).toHaveBeenCalledWith(undefined, dto, file);
    });

    it('configures POST /posts with SessionAuthGuard, PostUploadInterceptor, no-store header, and runtime DTO/pipe metadata', () => {
      const controllerPath: unknown = Reflect.getMetadata(
        PATH_METADATA,
        PostsController,
      );
      expect(controllerPath).toBe('posts');

      const descriptor = Object.getOwnPropertyDescriptor(
        PostsController.prototype,
        'createPost',
      );
      expect(descriptor).toBeDefined();
      const handler = descriptor?.value as object;

      expect(Reflect.getMetadata(METHOD_METADATA, handler)).toBe(
        RequestMethod.POST,
      );
      expect(Reflect.getMetadata(PATH_METADATA, handler)).toBe('/');
      expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toEqual([
        SessionAuthGuard,
      ]);
      expect(Reflect.getMetadata(INTERCEPTORS_METADATA, handler)).toEqual([
        PostUploadInterceptor,
      ]);
      expect(Reflect.getMetadata(HEADERS_METADATA, handler)).toEqual([
        { name: 'Cache-Control', value: 'no-store' },
      ]);
      expect(
        Reflect.getMetadata(
          PARAMTYPES_METADATA,
          PostsController.prototype,
          'createPost',
        ),
      ).toEqual([Object, CreatePostDto, Object]);

      const routeArgs = Reflect.getMetadata(
        ROUTE_ARGS_METADATA,
        PostsController,
        'createPost',
      ) as Record<string, { pipes?: unknown[] }>;
      expect(routeArgs[`${RouteParamtypes.REQUEST}:0`]).toBeDefined();
      expect(routeArgs[`${RouteParamtypes.BODY}:1`]).toBeDefined();
      expect(routeArgs[`${RouteParamtypes.FILE}:2`]?.pipes).toEqual([
        PostFileValidationPipe,
      ]);
    });

    it('forwards session caller ID and parsed post ID to postsService.getPost', async () => {
      const safePost: SafePost = {
        ...mockCreatedPost,
        id: 42,
        author: {
          id: 99,
          username: 'other_student',
        },
      };
      postsService.getPost.mockResolvedValueOnce(safePost);
      const req = { session: { userId: 7 } } as Request;

      const result = await controller.getPost(req, 42);

      expect(postsService.getPost).toHaveBeenCalledTimes(1);
      expect(postsService.getPost).toHaveBeenCalledWith(7, 42);
      expect(result).toEqual(safePost);
    });

    it('forwards undefined caller ID to postsService.getPost when session is missing', async () => {
      postsService.getPost.mockRejectedValueOnce(
        new UnauthorizedException('Authentication required'),
      );

      await expect(controller.getPost({} as Request, 42)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
      expect(postsService.getPost).toHaveBeenCalledWith(undefined, 42);
    });

    it('propagates NotFoundException from postsService.getPost unchanged', async () => {
      postsService.getPost.mockRejectedValueOnce(
        new NotFoundException('Post not found'),
      );

      await expect(
        controller.getPost({ session: { userId: 7 } } as Request, 404),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('configures GET /posts/:id with SessionAuthGuard, no-store header, ParseIntPipe, and parameter metadata', () => {
      const descriptor = Object.getOwnPropertyDescriptor(
        PostsController.prototype,
        'getPost',
      );
      expect(descriptor).toBeDefined();
      const handler = descriptor?.value as object;

      expect(Reflect.getMetadata(METHOD_METADATA, handler)).toBe(
        RequestMethod.GET,
      );
      expect(Reflect.getMetadata(PATH_METADATA, handler)).toBe(':id');
      expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toEqual([
        SessionAuthGuard,
      ]);
      expect(Reflect.getMetadata(HEADERS_METADATA, handler)).toEqual([
        { name: 'Cache-Control', value: 'no-store' },
      ]);
      expect(
        Reflect.getMetadata(
          PARAMTYPES_METADATA,
          PostsController.prototype,
          'getPost',
        ),
      ).toEqual([Object, Number]);

      const routeArgs = Reflect.getMetadata(
        ROUTE_ARGS_METADATA,
        PostsController,
        'getPost',
      ) as Record<string, { data?: unknown; pipes?: unknown[] }>;
      expect(routeArgs[`${RouteParamtypes.REQUEST}:0`]).toBeDefined();
      expect(routeArgs[`${RouteParamtypes.PARAM}:1`]).toMatchObject({
        data: 'id',
        pipes: [ParseIntPipe],
      });
    });

    it('forwards session caller ID, parsed post ID, and UpdatePostDto to postsService.updatePost', async () => {
      const updatedPost: SafePost = {
        ...mockCreatedPost,
        id: 42,
        content: 'Updated caption',
      };
      postsService.updatePost.mockResolvedValueOnce(updatedPost);
      const req = { session: { userId: 7 } } as Request;
      const dto = Object.assign(new UpdatePostDto(), {
        content: 'Updated caption',
      });

      const result = await controller.updatePost(req, 42, dto);

      expect(postsService.updatePost).toHaveBeenCalledTimes(1);
      expect(postsService.updatePost).toHaveBeenCalledWith(7, 42, dto);
      expect(result).toEqual(updatedPost);
    });

    it('forwards undefined caller ID to postsService.updatePost when session is missing', async () => {
      postsService.updatePost.mockRejectedValueOnce(
        new UnauthorizedException('Authentication required'),
      );
      const dto = Object.assign(new UpdatePostDto(), { content: null });

      await expect(
        controller.updatePost({} as Request, 42, dto),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(postsService.updatePost).toHaveBeenCalledWith(undefined, 42, dto);
    });

    it('propagates ForbiddenException from postsService.updatePost unchanged', async () => {
      postsService.updatePost.mockRejectedValueOnce(
        new ForbiddenException('You can only update your own posts'),
      );
      const dto = Object.assign(new UpdatePostDto(), { content: 'Updated' });

      await expect(
        controller.updatePost({ session: { userId: 7 } } as Request, 42, dto),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('configures PATCH /posts/:id with SessionAuthGuard, no-store header, ParseIntPipe, and runtime UpdatePostDto metadata', () => {
      const descriptor = Object.getOwnPropertyDescriptor(
        PostsController.prototype,
        'updatePost',
      );
      expect(descriptor).toBeDefined();
      const handler = descriptor?.value as object;

      expect(Reflect.getMetadata(METHOD_METADATA, handler)).toBe(
        RequestMethod.PATCH,
      );
      expect(Reflect.getMetadata(PATH_METADATA, handler)).toBe(':id');
      expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toEqual([
        SessionAuthGuard,
      ]);
      expect(Reflect.getMetadata(HEADERS_METADATA, handler)).toEqual([
        { name: 'Cache-Control', value: 'no-store' },
      ]);
      expect(
        Reflect.getMetadata(
          PARAMTYPES_METADATA,
          PostsController.prototype,
          'updatePost',
        ),
      ).toEqual([Object, Number, UpdatePostDto]);

      const routeArgs = Reflect.getMetadata(
        ROUTE_ARGS_METADATA,
        PostsController,
        'updatePost',
      ) as Record<string, { data?: unknown; pipes?: unknown[] }>;
      expect(routeArgs[`${RouteParamtypes.REQUEST}:0`]).toBeDefined();
      expect(routeArgs[`${RouteParamtypes.PARAM}:1`]).toMatchObject({
        data: 'id',
        pipes: [ParseIntPipe],
      });
      expect(routeArgs[`${RouteParamtypes.BODY}:2`]).toBeDefined();
    });

    it('forwards session caller ID and parsed post ID to postsService.deletePost and returns void', async () => {
      postsService.deletePost.mockResolvedValueOnce(undefined);
      const req = { session: { userId: 7 } } as Request;

      const result = await controller.deletePost(req, 42);

      expect(postsService.deletePost).toHaveBeenCalledTimes(1);
      expect(postsService.deletePost).toHaveBeenCalledWith(7, 42);
      expect(result).toBeUndefined();
    });

    it('forwards undefined caller ID to postsService.deletePost when session is missing', async () => {
      postsService.deletePost.mockRejectedValueOnce(
        new UnauthorizedException('Authentication required'),
      );

      await expect(
        controller.deletePost({} as Request, 42),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(postsService.deletePost).toHaveBeenCalledWith(undefined, 42);
    });

    it('propagates ForbiddenException from postsService.deletePost unchanged', async () => {
      postsService.deletePost.mockRejectedValueOnce(
        new ForbiddenException('You can only delete your own posts'),
      );

      await expect(
        controller.deletePost({ session: { userId: 7 } } as Request, 42),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('configures DELETE /posts/:id with 204 status, SessionAuthGuard, no-store header, ParseIntPipe, and parameter metadata', () => {
      const descriptor = Object.getOwnPropertyDescriptor(
        PostsController.prototype,
        'deletePost',
      );
      expect(descriptor).toBeDefined();
      const handler = descriptor?.value as object;

      expect(Reflect.getMetadata(METHOD_METADATA, handler)).toBe(
        RequestMethod.DELETE,
      );
      expect(Reflect.getMetadata(PATH_METADATA, handler)).toBe(':id');
      expect(Reflect.getMetadata(HTTP_CODE_METADATA, handler)).toBe(204);
      expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toEqual([
        SessionAuthGuard,
      ]);
      expect(Reflect.getMetadata(HEADERS_METADATA, handler)).toEqual([
        { name: 'Cache-Control', value: 'no-store' },
      ]);
      expect(
        Reflect.getMetadata(
          PARAMTYPES_METADATA,
          PostsController.prototype,
          'deletePost',
        ),
      ).toEqual([Object, Number]);

      const routeArgs = Reflect.getMetadata(
        ROUTE_ARGS_METADATA,
        PostsController,
        'deletePost',
      ) as Record<string, { data?: unknown; pipes?: unknown[] }>;
      expect(routeArgs[`${RouteParamtypes.REQUEST}:0`]).toBeDefined();
      expect(routeArgs[`${RouteParamtypes.PARAM}:1`]).toMatchObject({
        data: 'id',
        pipes: [ParseIntPipe],
      });
    });

    it('forwards session caller ID and parsed post ID to postsService.likePost and returns void', async () => {
      postsService.likePost.mockResolvedValueOnce(undefined);
      const req = { session: { userId: 7 } } as Request;

      const result = await controller.likePost(req, 42);

      expect(postsService.likePost).toHaveBeenCalledTimes(1);
      expect(postsService.likePost).toHaveBeenCalledWith(7, 42);
      expect(result).toBeUndefined();
    });

    it('forwards undefined caller ID to postsService.likePost when session is missing', async () => {
      postsService.likePost.mockRejectedValueOnce(
        new UnauthorizedException('Authentication required'),
      );

      await expect(
        controller.likePost({} as Request, 42),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(postsService.likePost).toHaveBeenCalledWith(undefined, 42);
    });

    it('propagates NotFoundException from postsService.likePost unchanged', async () => {
      postsService.likePost.mockRejectedValueOnce(
        new NotFoundException('Post not found'),
      );

      await expect(
        controller.likePost({ session: { userId: 7 } } as Request, 404),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('configures PUT /posts/:id/like with 204 status, SessionAuthGuard, no-store header, ParseIntPipe, and parameter metadata', () => {
      const descriptor = Object.getOwnPropertyDescriptor(
        PostsController.prototype,
        'likePost',
      );
      expect(descriptor).toBeDefined();
      const handler = descriptor?.value as object;

      expect(Reflect.getMetadata(METHOD_METADATA, handler)).toBe(
        RequestMethod.PUT,
      );
      expect(Reflect.getMetadata(PATH_METADATA, handler)).toBe(':id/like');
      expect(Reflect.getMetadata(HTTP_CODE_METADATA, handler)).toBe(204);
      expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toEqual([
        SessionAuthGuard,
      ]);
      expect(Reflect.getMetadata(HEADERS_METADATA, handler)).toEqual([
        { name: 'Cache-Control', value: 'no-store' },
      ]);
      expect(
        Reflect.getMetadata(
          PARAMTYPES_METADATA,
          PostsController.prototype,
          'likePost',
        ),
      ).toEqual([Object, Number]);

      const routeArgs = Reflect.getMetadata(
        ROUTE_ARGS_METADATA,
        PostsController,
        'likePost',
      ) as Record<string, { data?: unknown; pipes?: unknown[] }>;
      expect(routeArgs[`${RouteParamtypes.REQUEST}:0`]).toBeDefined();
      expect(routeArgs[`${RouteParamtypes.PARAM}:1`]).toMatchObject({
        data: 'id',
        pipes: [ParseIntPipe],
      });
    });

    it('forwards session caller ID and parsed post ID to postsService.unlikePost and returns void', async () => {
      postsService.unlikePost.mockResolvedValueOnce(undefined);
      const req = { session: { userId: 7 } } as Request;

      const result = await controller.unlikePost(req, 42);

      expect(postsService.unlikePost).toHaveBeenCalledTimes(1);
      expect(postsService.unlikePost).toHaveBeenCalledWith(7, 42);
      expect(result).toBeUndefined();
    });

    it('forwards undefined caller ID to postsService.unlikePost when session is missing', async () => {
      postsService.unlikePost.mockRejectedValueOnce(
        new UnauthorizedException('Authentication required'),
      );

      await expect(
        controller.unlikePost({} as Request, 42),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(postsService.unlikePost).toHaveBeenCalledWith(undefined, 42);
    });

    it('configures DELETE /posts/:id/like with 204 status, SessionAuthGuard, no-store header, ParseIntPipe, and parameter metadata', () => {
      const descriptor = Object.getOwnPropertyDescriptor(
        PostsController.prototype,
        'unlikePost',
      );
      expect(descriptor).toBeDefined();
      const handler = descriptor?.value as object;

      expect(Reflect.getMetadata(METHOD_METADATA, handler)).toBe(
        RequestMethod.DELETE,
      );
      expect(Reflect.getMetadata(PATH_METADATA, handler)).toBe(':id/like');
      expect(Reflect.getMetadata(HTTP_CODE_METADATA, handler)).toBe(204);
      expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toEqual([
        SessionAuthGuard,
      ]);
      expect(Reflect.getMetadata(HEADERS_METADATA, handler)).toEqual([
        { name: 'Cache-Control', value: 'no-store' },
      ]);
      expect(
        Reflect.getMetadata(
          PARAMTYPES_METADATA,
          PostsController.prototype,
          'unlikePost',
        ),
      ).toEqual([Object, Number]);

      const routeArgs = Reflect.getMetadata(
        ROUTE_ARGS_METADATA,
        PostsController,
        'unlikePost',
      ) as Record<string, { data?: unknown; pipes?: unknown[] }>;
      expect(routeArgs[`${RouteParamtypes.REQUEST}:0`]).toBeDefined();
      expect(routeArgs[`${RouteParamtypes.PARAM}:1`]).toMatchObject({
        data: 'id',
        pipes: [ParseIntPipe],
      });
    });

    it('wraps image bytes in inline StreamableFile for getPostFile', async () => {
      postsService.getPostFile.mockResolvedValueOnce({
        buffer: VALID_PNG,
        mimeType: 'image/png',
      });
      const req = { session: { userId: 7 } } as Request;

      const result = await controller.getPostFile(req, 42);

      expect(postsService.getPostFile).toHaveBeenCalledTimes(1);
      expect(postsService.getPostFile).toHaveBeenCalledWith(7, 42);
      expect(result).toBeInstanceOf(StreamableFile);
      expect(result.getHeaders()).toEqual({
        type: 'image/png',
        disposition: 'inline',
        length: VALID_PNG.length,
      });
      await expect(readStreamToBuffer(result.getStream())).resolves.toEqual(
        VALID_PNG,
      );
    });

    it('wraps PDF bytes in attachment StreamableFile for getPostFile', async () => {
      postsService.getPostFile.mockResolvedValueOnce({
        buffer: VALID_PDF,
        mimeType: 'application/pdf',
      });
      const req = { session: { userId: 7 } } as Request;

      const result = await controller.getPostFile(req, 42);

      expect(postsService.getPostFile).toHaveBeenCalledWith(7, 42);
      expect(result).toBeInstanceOf(StreamableFile);
      expect(result.getHeaders()).toEqual({
        type: 'application/pdf',
        disposition: 'attachment; filename="post.pdf"',
        length: VALID_PDF.length,
      });
      await expect(readStreamToBuffer(result.getStream())).resolves.toEqual(
        VALID_PDF,
      );
    });

    it('forwards undefined caller ID to postsService.getPostFile when session is missing', async () => {
      postsService.getPostFile.mockRejectedValueOnce(
        new UnauthorizedException('Authentication required'),
      );

      await expect(
        controller.getPostFile({} as Request, 42),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(postsService.getPostFile).toHaveBeenCalledWith(undefined, 42);
    });

    it('configures GET /posts/:id/file with SessionAuthGuard, security headers, ParseIntPipe, and parameter metadata', () => {
      const descriptor = Object.getOwnPropertyDescriptor(
        PostsController.prototype,
        'getPostFile',
      );
      expect(descriptor).toBeDefined();
      const handler = descriptor?.value as object;

      expect(Reflect.getMetadata(METHOD_METADATA, handler)).toBe(
        RequestMethod.GET,
      );
      expect(Reflect.getMetadata(PATH_METADATA, handler)).toBe(':id/file');
      expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toEqual([
        SessionAuthGuard,
      ]);
      const headers = Reflect.getMetadata(HEADERS_METADATA, handler) as unknown[];
      expect(headers).toHaveLength(2);
      expect(headers).toEqual(
        expect.arrayContaining([
          { name: 'Cache-Control', value: 'no-store' },
          { name: 'X-Content-Type-Options', value: 'nosniff' },
        ]),
      );
      expect(
        Reflect.getMetadata(
          PARAMTYPES_METADATA,
          PostsController.prototype,
          'getPostFile',
        ),
      ).toEqual([Object, Number]);

      const routeArgs = Reflect.getMetadata(
        ROUTE_ARGS_METADATA,
        PostsController,
        'getPostFile',
      ) as Record<string, { data?: unknown; pipes?: unknown[] }>;
      expect(routeArgs[`${RouteParamtypes.REQUEST}:0`]).toBeDefined();
      expect(routeArgs[`${RouteParamtypes.PARAM}:1`]).toMatchObject({
        data: 'id',
        pipes: [ParseIntPipe],
      });
    });

    it('forwards session caller ID and omitted beforeId to postsService.listPosts', async () => {
      const mockFeed: PostsListResult = {
        items: [mockCreatedPost],
        nextCursor: null,
      };
      postsService.listPosts.mockResolvedValueOnce(mockFeed);
      const req = { session: { userId: 7 } } as Request;
      const query = new ListPostsQueryDto();

      const result = await controller.listPosts(req, query);

      expect(postsService.listPosts).toHaveBeenCalledTimes(1);
      expect(postsService.listPosts).toHaveBeenCalledWith(7, undefined);
      expect(result).toBe(mockFeed);
    });

    it('forwards session caller ID and provided beforeId to postsService.listPosts', async () => {
      const mockFeed: PostsListResult = {
        items: [mockCreatedPost],
        nextCursor: 101,
      };
      postsService.listPosts.mockResolvedValueOnce(mockFeed);
      const req = { session: { userId: 7 } } as Request;
      const query = Object.assign(new ListPostsQueryDto(), { beforeId: 42 });

      const result = await controller.listPosts(req, query);

      expect(postsService.listPosts).toHaveBeenCalledWith(7, 42);
      expect(result).toBe(mockFeed);
    });

    it('forwards undefined caller ID to postsService.listPosts when session is missing', async () => {
      postsService.listPosts.mockRejectedValueOnce(
        new UnauthorizedException('Authentication required'),
      );

      await expect(
        controller.listPosts({} as Request, new ListPostsQueryDto()),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(postsService.listPosts).toHaveBeenCalledWith(undefined, undefined);
    });

    it('configures GET /posts with SessionAuthGuard, no-store header, and runtime ListPostsQueryDto metadata', () => {
      const descriptor = Object.getOwnPropertyDescriptor(
        PostsController.prototype,
        'listPosts',
      );
      expect(descriptor).toBeDefined();
      const handler = descriptor?.value as object;

      expect(Reflect.getMetadata(METHOD_METADATA, handler)).toBe(
        RequestMethod.GET,
      );
      expect(Reflect.getMetadata(PATH_METADATA, handler)).toBe('/');
      expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toEqual([
        SessionAuthGuard,
      ]);
      expect(Reflect.getMetadata(HEADERS_METADATA, handler)).toEqual([
        { name: 'Cache-Control', value: 'no-store' },
      ]);
      expect(
        Reflect.getMetadata(
          PARAMTYPES_METADATA,
          PostsController.prototype,
          'listPosts',
        ),
      ).toEqual([Object, ListPostsQueryDto]);

      const routeArgs = Reflect.getMetadata(
        ROUTE_ARGS_METADATA,
        PostsController,
        'listPosts',
      ) as Record<string, { data?: unknown; pipes?: unknown[] }>;
      expect(routeArgs[`${RouteParamtypes.REQUEST}:0`]).toBeDefined();
      expect(routeArgs[`${RouteParamtypes.QUERY}:1`]).toBeDefined();
      expect(routeArgs[`${RouteParamtypes.QUERY}:1`].data).toBeUndefined();
    });
  });

  describe('HTTP posts flow', () => {
    const originalUploadsDir = process.env.UPLOADS_DIR;
    const callerId = 7;
    let tempDir: string;
    let app: INestApplication | undefined;
    let sessionUserId: number | undefined;
    let fakePrisma: {
      user: {
        findUnique: ReturnType<typeof vi.fn>;
      };
      post: {
        create: ReturnType<typeof vi.fn>;
        findMany: ReturnType<typeof vi.fn>;
        findUnique: ReturnType<typeof vi.fn>;
        update: ReturnType<typeof vi.fn>;
        delete: ReturnType<typeof vi.fn>;
      };
      like: {
        createMany: ReturnType<typeof vi.fn>;
        deleteMany: ReturnType<typeof vi.fn>;
      };
      upload: {
        deleteMany: ReturnType<typeof vi.fn>;
      };
      $transaction: ReturnType<typeof vi.fn>;
    };

    const sendCreatePost = () =>
      request(app?.getHttpServer() as Server).post('/posts');

    const sendListPosts = (query?: string) =>
      request(app?.getHttpServer() as Server).get(
        query ? `/posts?${query}` : '/posts',
      );

    const sendGetPost = (id: string) =>
      request(app?.getHttpServer() as Server).get(`/posts/${id}`);

    const sendUpdatePost = (id: string) =>
      request(app?.getHttpServer() as Server).patch(`/posts/${id}`);

    const sendDeletePost = (id: string) =>
      request(app?.getHttpServer() as Server).delete(`/posts/${id}`);

    const sendLikePost = (id: string) =>
      request(app?.getHttpServer() as Server).put(`/posts/${id}/like`);

    const sendUnlikePost = (id: string) =>
      request(app?.getHttpServer() as Server).delete(`/posts/${id}/like`);

    const sendGetPostFile = (id: string) =>
      request(app?.getHttpServer() as Server).get(`/posts/${id}/file`);

    beforeAll(async () => {
      tempDir = await mkdtemp(path.join(os.tmpdir(), 'posts-controller-'));
      process.env.UPLOADS_DIR = tempDir;

      fakePrisma = {
        user: {
          findUnique: vi.fn(),
        },
        post: {
          create: vi.fn(),
          findMany: vi.fn(),
          findUnique: vi.fn(),
          update: vi.fn(),
          delete: vi.fn(),
        },
        like: {
          createMany: vi.fn(),
          deleteMany: vi.fn(),
        },
        upload: {
          deleteMany: vi.fn(),
        },
        $transaction: vi.fn(),
      };

      const moduleRef = await Test.createTestingModule({
        imports: [PostsModule],
      })
        .overrideProvider(PrismaService)
        .useValue(fakePrisma)
        .compile();

      app = moduleRef.createNestApplication();
      app.use(
        (
          req: { session?: { userId?: number } },
          _res: unknown,
          next: () => void,
        ) => {
          if (sessionUserId !== undefined) {
            req.session = { userId: sessionUserId };
          }
          next();
        },
      );
      app.useGlobalPipes(
        new ValidationPipe({
          transform: true,
          whitelist: true,
          forbidNonWhitelisted: true,
        }),
      );
      await app.init();
    });

    beforeEach(async () => {
      sessionUserId = undefined;
      fakePrisma.user.findUnique.mockReset();
      fakePrisma.user.findUnique.mockResolvedValue({ id: callerId });
      fakePrisma.post.create.mockReset();
      fakePrisma.post.create.mockImplementation(
        (args: {
          data: {
            content: string | null;
            upload: { create: { mimeType: string; sizeBytes: number } };
          };
        }) =>
          Promise.resolve({
            id: 101,
            content: args.data.content,
            createdAt: new Date('2026-12-05T12:00:00.000Z'),
            updatedAt: new Date('2026-12-05T12:00:00.000Z'),
            author: {
              id: callerId,
              username: 'oualid_dev',
            },
            upload: {
              id: 55,
              mimeType: args.data.upload.create.mimeType,
              sizeBytes: args.data.upload.create.sizeBytes,
            },
          }),
      );
      fakePrisma.post.findMany.mockReset();
      fakePrisma.post.findMany.mockResolvedValue([]);
      fakePrisma.post.findUnique.mockReset();
      fakePrisma.post.findUnique.mockResolvedValue({
        id: 42,
        content: 'Another student post',
        createdAt: new Date('2026-12-06T00:00:00.000Z'),
        updatedAt: new Date('2026-12-06T00:00:00.000Z'),
        author: {
          id: 99,
          username: 'other_student',
        },
        upload: {
          id: 88,
          mimeType: 'image/png',
          sizeBytes: VALID_PNG.length,
        },
      });
      fakePrisma.post.update.mockReset();
      fakePrisma.post.update.mockImplementation(
        (args: {
          where: { id: number };
          data: { content: string | null };
        }) =>
          Promise.resolve({
            id: args.where.id,
            content: args.data.content,
            createdAt: new Date('2026-12-06T00:00:00.000Z'),
            updatedAt: new Date('2026-12-06T03:00:00.000Z'),
            author: {
              id: callerId,
              username: 'oualid_dev',
            },
            upload: {
              id: 88,
              mimeType: 'image/png',
              sizeBytes: VALID_PNG.length,
            },
          }),
      );
      fakePrisma.post.delete.mockReset();
      fakePrisma.post.delete.mockResolvedValue({ id: 42 });
      fakePrisma.like.createMany.mockReset();
      fakePrisma.like.createMany.mockResolvedValue({ count: 1 });
      fakePrisma.like.deleteMany.mockReset();
      fakePrisma.like.deleteMany.mockResolvedValue({ count: 0 });
      fakePrisma.upload.deleteMany.mockReset();
      fakePrisma.upload.deleteMany.mockResolvedValue({ count: 1 });
      fakePrisma.$transaction.mockReset();
      fakePrisma.$transaction.mockImplementation(
        async (callback: (tx: typeof fakePrisma) => Promise<string | null>) =>
          callback(fakePrisma),
      );

      await rm(tempDir, { recursive: true, force: true });
      await mkdir(tempDir, { recursive: true });
    });

    afterAll(async () => {
      if (originalUploadsDir === undefined) {
        delete process.env.UPLOADS_DIR;
      } else {
        process.env.UPLOADS_DIR = originalUploadsDir;
      }

      if (app) {
        await app.close();
      }

      await rm(tempDir, { recursive: true, force: true });
    });

    it('returns 201, Cache-Control: no-store, and agreed response when signed in with valid caption and file', async () => {
      sessionUserId = callerId;

      const response = await sendCreatePost()
        .attach('file', VALID_PNG, 'campus.png')
        .field('content', '  Hello UM6P  ');

      expect(response.status).toBe(201);
      expect(response.headers['cache-control']).toBe('no-store');
      expect(response.body).toEqual({
        id: 101,
        content: 'Hello UM6P',
        createdAt: '2026-12-05T12:00:00.000Z',
        updatedAt: '2026-12-05T12:00:00.000Z',
        author: {
          id: callerId,
          username: 'oualid_dev',
        },
        upload: {
          id: 55,
          mimeType: 'image/png',
          sizeBytes: VALID_PNG.length,
        },
      });

      const storedFiles = await readdir(tempDir);
      expect(storedFiles).toHaveLength(1);
      expect(await readFile(path.join(tempDir, storedFiles[0]))).toEqual(
        VALID_PNG,
      );
    });

    it('returns 401 when there is no valid session', async () => {
      const response = await sendCreatePost()
        .attach('file', VALID_PNG, 'campus.png')
        .field('content', 'Hello UM6P');

      expect(response.status).toBe(401);
      expect(fakePrisma.post.create).not.toHaveBeenCalled();
      expect(await readdir(tempDir)).toEqual([]);
    });

    it('returns 400 when caption exceeds 2000 characters', async () => {
      sessionUserId = callerId;

      const response = await sendCreatePost()
        .attach('file', VALID_PNG, 'campus.png')
        .field('content', 'a'.repeat(MAX_POST_CONTENT_LENGTH + 1));

      expect(response.status).toBe(400);
      expect(fakePrisma.post.create).not.toHaveBeenCalled();
      expect(await readdir(tempDir)).toEqual([]);
    });

    it('returns 400 when file is missing', async () => {
      sessionUserId = callerId;

      const response = await sendCreatePost().field('content', 'Caption only');

      expect(response.status).toBe(400);
      expect(fakePrisma.post.create).not.toHaveBeenCalled();
      expect(await readdir(tempDir)).toEqual([]);
    });

    it('returns 400 when file bytes are unsupported (SVG)', async () => {
      sessionUserId = callerId;
      const svgBytes = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');

      const response = await sendCreatePost()
        .attach('file', svgBytes, {
          filename: 'fake.png',
          contentType: 'image/png',
        })
        .field('content', 'Valid caption');

      expect(response.status).toBe(400);
      expect(fakePrisma.post.create).not.toHaveBeenCalled();
      expect(await readdir(tempDir)).toEqual([]);
    });

    it('returns 400 when unexpected extra fields are sent', async () => {
      sessionUserId = callerId;

      const response = await sendCreatePost()
        .attach('file', VALID_PNG, 'campus.png')
        .field('authorId', '99');

      expect(response.status).toBe(400);
      expect(fakePrisma.post.create).not.toHaveBeenCalled();
      expect(await readdir(tempDir)).toEqual([]);
    });

    it('returns 413 when file is larger than 5 MiB', async () => {
      sessionUserId = callerId;
      const oversizedBuffer = Buffer.concat([
        VALID_PNG,
        Buffer.alloc(MAX_POST_FILE_BYTES + 1 - VALID_PNG.length),
      ]);

      const response = await sendCreatePost()
        .attach('file', oversizedBuffer, 'too-big.png')
        .field('content', 'Too large');

      expect(response.status).toBe(413);
      expect(fakePrisma.post.create).not.toHaveBeenCalled();
      expect(await readdir(tempDir)).toEqual([]);
    });

    it('returns 200, Cache-Control: no-store, and safe post fields when signed in and reading another author post', async () => {
      sessionUserId = callerId;

      const response = await sendGetPost('42');

      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
      expect(response.body).toEqual({
        id: 42,
        content: 'Another student post',
        createdAt: '2026-12-06T00:00:00.000Z',
        updatedAt: '2026-12-06T00:00:00.000Z',
        author: {
          id: 99,
          username: 'other_student',
        },
        upload: {
          id: 88,
          mimeType: 'image/png',
          sizeBytes: VALID_PNG.length,
        },
      });
    });

    it('returns 401 on GET /posts/:id when there is no valid session', async () => {
      const response = await sendGetPost('42');

      expect(response.status).toBe(401);
      expect(fakePrisma.post.findUnique).not.toHaveBeenCalled();
    });

    it.each(['abc', '0', '-1'])(
      'returns 400 on GET /posts/%s when signed in with invalid post ID',
      async (invalidId) => {
        sessionUserId = callerId;

        const response = await sendGetPost(invalidId);

        expect(response.status).toBe(400);
        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.post.findUnique).not.toHaveBeenCalled();
      },
    );

    it('returns 404 on GET /posts/:id when signed in and the post is missing', async () => {
      sessionUserId = callerId;
      fakePrisma.post.findUnique.mockResolvedValueOnce(null);

      const response = await sendGetPost('404');

      expect(response.status).toBe(404);
      expect(fakePrisma.post.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 404 },
        }),
      );
    });

    it('returns 200, Cache-Control: no-store, and updated safe post when author changes caption', async () => {
      sessionUserId = callerId;
      fakePrisma.post.findUnique.mockResolvedValueOnce({ authorId: callerId });

      const response = await sendUpdatePost('42').send({
        content: '  Updated caption  ',
      });

      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
      expect(response.body).toEqual({
        id: 42,
        content: 'Updated caption',
        createdAt: '2026-12-06T00:00:00.000Z',
        updatedAt: '2026-12-06T03:00:00.000Z',
        author: {
          id: callerId,
          username: 'oualid_dev',
        },
        upload: {
          id: 88,
          mimeType: 'image/png',
          sizeBytes: VALID_PNG.length,
        },
      });
      expect(fakePrisma.post.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 42, authorId: callerId },
          data: { content: 'Updated caption' },
        }),
      );
      expect(await readdir(tempDir)).toEqual([]);
    });

    it.each([
      ['null content', { content: null }],
      ['whitespace-only content', { content: '   ' }],
    ])(
      'returns 200 and clears caption when author sends %s',
      async (_, payload) => {
        sessionUserId = callerId;
        fakePrisma.post.findUnique.mockResolvedValueOnce({ authorId: callerId });

        const response = await sendUpdatePost('42').send(payload);

        expect(response.status).toBe(200);
        expect(response.headers['cache-control']).toBe('no-store');
        expect(response.body).toMatchObject({
          id: 42,
          content: null,
        });
        expect(fakePrisma.post.update).toHaveBeenCalledWith(
          expect.objectContaining({
            where: { id: 42, authorId: callerId },
            data: { content: null },
          }),
        );
      },
    );

    it('returns 403 on PATCH /posts/:id when another signed-in user attempts an update', async () => {
      sessionUserId = callerId;
      fakePrisma.post.findUnique.mockResolvedValueOnce({ authorId: 99 });

      const response = await sendUpdatePost('42').send({
        content: 'Hijacked caption',
      });

      expect(response.status).toBe(403);
      expect(fakePrisma.post.update).not.toHaveBeenCalled();
    });

    it('returns 401 on PATCH /posts/:id when there is no valid session', async () => {
      const response = await sendUpdatePost('42').send({
        content: 'Updated caption',
      });

      expect(response.status).toBe(401);
      expect(fakePrisma.post.findUnique).not.toHaveBeenCalled();
      expect(fakePrisma.post.update).not.toHaveBeenCalled();
    });

    it.each([
      ['non-numeric ID abc', 'abc', { content: 'Updated caption' }],
      ['ID 0', '0', { content: 'Updated caption' }],
      ['negative ID -1', '-1', { content: 'Updated caption' }],
      ['missing content {}', '42', {}],
      [
        'content > 2000 chars',
        '42',
        { content: 'a'.repeat(MAX_POST_CONTENT_LENGTH + 1) },
      ],
      ['forbidden authorId', '42', { content: 'Updated', authorId: 99 }],
      ['forbidden userId', '42', { content: 'Updated', userId: 99 }],
      ['forbidden file', '42', { content: 'Updated', file: 'photo.png' }],
    ])(
      'returns 400 on PATCH /posts/:id for %s',
      async (_, id, payload) => {
        sessionUserId = callerId;

        const response = await sendUpdatePost(id).send(payload);

        expect(response.status).toBe(400);
        expect(fakePrisma.post.update).not.toHaveBeenCalled();
      },
    );

    it('returns 404 on PATCH /posts/:id when signed in and the post is missing', async () => {
      sessionUserId = callerId;
      fakePrisma.post.findUnique.mockResolvedValueOnce(null);

      const response = await sendUpdatePost('404').send({
        content: 'Updated caption',
      });

      expect(response.status).toBe(404);
      expect(fakePrisma.post.update).not.toHaveBeenCalled();
    });

    it('returns 204 with empty body when author deletes an existing post', async () => {
      const storedKey = '550e8400-e29b-41d4-a716-446655440000.png';
      await writeFile(path.join(tempDir, storedKey), VALID_PNG);
      sessionUserId = callerId;
      fakePrisma.post.findUnique.mockResolvedValueOnce({
        authorId: callerId,
        upload: { storageKey: storedKey },
      });

      const response = await sendDeletePost('42');

      expect(response.status).toBe(204);
      expect(response.text).toBe('');
      expect(response.headers['cache-control']).toBe('no-store');
      expect(fakePrisma.like.deleteMany).toHaveBeenCalledWith({
        where: { postId: 42 },
      });
      expect(fakePrisma.upload.deleteMany).toHaveBeenCalledWith({
        where: { postId: 42 },
      });
      expect(fakePrisma.post.delete).toHaveBeenCalledWith({
        where: { id: 42, authorId: callerId },
      });
      expect(await readdir(tempDir)).toEqual([]);
    });

    it('returns 403 on DELETE /posts/:id when another signed-in user attempts deletion', async () => {
      const storedKey = '550e8400-e29b-41d4-a716-446655440000.png';
      await writeFile(path.join(tempDir, storedKey), VALID_PNG);
      sessionUserId = callerId;
      fakePrisma.post.findUnique.mockResolvedValueOnce({
        authorId: 99,
        upload: { storageKey: storedKey },
      });

      const response = await sendDeletePost('42');

      expect(response.status).toBe(403);
      expect(fakePrisma.like.deleteMany).not.toHaveBeenCalled();
      expect(fakePrisma.upload.deleteMany).not.toHaveBeenCalled();
      expect(fakePrisma.post.delete).not.toHaveBeenCalled();
      expect(await readdir(tempDir)).toEqual([storedKey]);
    });

    it('returns 401 on DELETE /posts/:id when there is no valid session', async () => {
      const response = await sendDeletePost('42');

      expect(response.status).toBe(401);
      expect(fakePrisma.$transaction).not.toHaveBeenCalled();
    });

    it.each(['abc', '0', '-1'])(
      'returns 400 on DELETE /posts/%s when signed in with invalid post ID',
      async (invalidId) => {
        sessionUserId = callerId;

        const response = await sendDeletePost(invalidId);

        expect(response.status).toBe(400);
        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.$transaction).not.toHaveBeenCalled();
      },
    );

    it('returns 404 on DELETE /posts/:id when post is missing', async () => {
      sessionUserId = callerId;
      fakePrisma.post.findUnique.mockResolvedValueOnce(null);

      const response = await sendDeletePost('404');

      expect(response.status).toBe(404);
      expect(fakePrisma.post.delete).not.toHaveBeenCalled();
    });

    it('returns 404 on DELETE /posts/:id when post was already deleted before tx delete', async () => {
      const storedKey = '550e8400-e29b-41d4-a716-446655440000.png';
      await writeFile(path.join(tempDir, storedKey), VALID_PNG);
      sessionUserId = callerId;
      fakePrisma.post.findUnique.mockResolvedValueOnce({
        authorId: callerId,
        upload: { storageKey: storedKey },
      });
      fakePrisma.post.delete.mockRejectedValueOnce({ code: 'P2025' });

      const response = await sendDeletePost('42');

      expect(response.status).toBe(404);
      expect(await readdir(tempDir)).toEqual([storedKey]);
    });

    it('returns 204 with empty body on first and repeated PUT /posts/:id/like', async () => {
      sessionUserId = callerId;
      fakePrisma.post.findUnique
        .mockResolvedValueOnce({ id: 42 })
        .mockResolvedValueOnce({ id: 42 });
      fakePrisma.like.createMany
        .mockResolvedValueOnce({ count: 1 })
        .mockResolvedValueOnce({ count: 0 });

      const firstResponse = await sendLikePost('42');
      const secondResponse = await sendLikePost('42');

      expect(firstResponse.status).toBe(204);
      expect(firstResponse.text).toBe('');
      expect(firstResponse.headers['cache-control']).toBe('no-store');

      expect(secondResponse.status).toBe(204);
      expect(secondResponse.text).toBe('');
      expect(secondResponse.headers['cache-control']).toBe('no-store');

      expect(fakePrisma.like.createMany).toHaveBeenCalledTimes(2);
      expect(fakePrisma.like.createMany).toHaveBeenNthCalledWith(1, {
        data: [{ userId: callerId, postId: 42 }],
        skipDuplicates: true,
      });
      expect(fakePrisma.like.createMany).toHaveBeenNthCalledWith(2, {
        data: [{ userId: callerId, postId: 42 }],
        skipDuplicates: true,
      });
    });

    it('returns 401 on PUT /posts/:id/like when there is no valid session', async () => {
      const response = await sendLikePost('42');

      expect(response.status).toBe(401);
      expect(fakePrisma.like.createMany).not.toHaveBeenCalled();
    });

    it.each(['abc', '0', '-1'])(
      'returns 400 on PUT /posts/%s/like when signed in with invalid post ID',
      async (invalidId) => {
        sessionUserId = callerId;

        const response = await sendLikePost(invalidId);

        expect(response.status).toBe(400);
        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.like.createMany).not.toHaveBeenCalled();
      },
    );

    it('returns 404 on PUT /posts/:id/like when post is missing', async () => {
      sessionUserId = callerId;
      fakePrisma.post.findUnique.mockResolvedValueOnce(null);

      const response = await sendLikePost('404');

      expect(response.status).toBe(404);
      expect(fakePrisma.like.createMany).not.toHaveBeenCalled();
    });

    it('returns 204 with empty body on first removal, repeated removal, and missing post for DELETE /posts/:id/like', async () => {
      sessionUserId = callerId;
      fakePrisma.like.deleteMany
        .mockResolvedValueOnce({ count: 1 })
        .mockResolvedValueOnce({ count: 0 })
        .mockResolvedValueOnce({ count: 0 });

      const firstResponse = await sendUnlikePost('42');
      const secondResponse = await sendUnlikePost('42');
      const missingPostResponse = await sendUnlikePost('999999');

      for (const response of [
        firstResponse,
        secondResponse,
        missingPostResponse,
      ]) {
        expect(response.status).toBe(204);
        expect(response.text).toBe('');
        expect(response.headers['cache-control']).toBe('no-store');
      }

      expect(fakePrisma.like.deleteMany).toHaveBeenCalledTimes(3);
      expect(fakePrisma.like.deleteMany).toHaveBeenNthCalledWith(1, {
        where: { userId: callerId, postId: 42 },
      });
      expect(fakePrisma.like.deleteMany).toHaveBeenNthCalledWith(2, {
        where: { userId: callerId, postId: 42 },
      });
      expect(fakePrisma.like.deleteMany).toHaveBeenNthCalledWith(3, {
        where: { userId: callerId, postId: 999_999 },
      });
    });

    it('returns 401 on DELETE /posts/:id/like when there is no valid session', async () => {
      const response = await sendUnlikePost('42');

      expect(response.status).toBe(401);
      expect(fakePrisma.like.deleteMany).not.toHaveBeenCalled();
    });

    it.each(['abc', '0', '-1'])(
      'returns 400 on DELETE /posts/%s/like when signed in with invalid post ID',
      async (invalidId) => {
        sessionUserId = callerId;

        const response = await sendUnlikePost(invalidId);

        expect(response.status).toBe(400);
        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.like.deleteMany).not.toHaveBeenCalled();
      },
    );

    it('returns 200 with inline image bytes and security headers on GET /posts/:id/file', async () => {
      sessionUserId = callerId;
      const storageKey = '11111111-1111-4111-8111-111111111111.png';
      await writeFile(path.join(tempDir, storageKey), VALID_PNG);
      fakePrisma.post.findUnique.mockResolvedValueOnce({
        upload: {
          storageKey,
          mimeType: 'image/png',
        },
      });

      const response = await sendGetPostFile('42');

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toMatch(/^image\/png\b/);
      expect(response.headers['content-disposition']).toBe('inline');
      expect(response.headers['cache-control']).toBe('no-store');
      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(Buffer.isBuffer(response.body)).toBe(true);
      expect(response.body).toEqual(VALID_PNG);
      expect(fakePrisma.post.findUnique).toHaveBeenCalledWith({
        where: { id: 42 },
        select: {
          upload: {
            select: {
              storageKey: true,
              mimeType: true,
            },
          },
        },
      });
    });

    it('returns 200 with PDF attachment download headers and bytes on GET /posts/:id/file', async () => {
      sessionUserId = callerId;
      const storageKey = '22222222-2222-4222-8222-222222222222.pdf';
      await writeFile(path.join(tempDir, storageKey), VALID_PDF);
      fakePrisma.post.findUnique.mockResolvedValueOnce({
        upload: {
          storageKey,
          mimeType: 'application/pdf',
        },
      });

      const response = await sendGetPostFile('42');

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toMatch(/^application\/pdf\b/);
      expect(response.headers['content-disposition']).toBe(
        'attachment; filename="post.pdf"',
      );
      expect(response.headers['cache-control']).toBe('no-store');
      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(Buffer.isBuffer(response.body)).toBe(true);
      expect(response.body).toEqual(VALID_PDF);
    });

    it('returns 401 on GET /posts/:id/file when there is no valid session', async () => {
      const response = await sendGetPostFile('42');

      expect(response.status).toBe(401);
      expect(fakePrisma.post.findUnique).not.toHaveBeenCalled();
    });

    it.each(['abc', '0', '-1'])(
      'returns 400 on GET /posts/%s/file when signed in with invalid post ID',
      async (invalidId) => {
        sessionUserId = callerId;

        const response = await sendGetPostFile(invalidId);

        expect(response.status).toBe(400);
        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.post.findUnique).not.toHaveBeenCalled();
      },
    );

    it('returns 404 on GET /posts/:id/file when the post does not exist', async () => {
      sessionUserId = callerId;
      fakePrisma.post.findUnique.mockResolvedValueOnce(null);

      const response = await sendGetPostFile('404');

      expect(response.status).toBe(404);
    });

    it('returns 404 on GET /posts/:id/file when the post has no upload record', async () => {
      sessionUserId = callerId;
      fakePrisma.post.findUnique.mockResolvedValueOnce({ upload: null });

      const response = await sendGetPostFile('42');

      expect(response.status).toBe(404);
    });

    it('returns 404 on GET /posts/:id/file when the file is missing on disk', async () => {
      sessionUserId = callerId;
      fakePrisma.post.findUnique.mockResolvedValueOnce({
        upload: {
          storageKey: '33333333-3333-4333-8333-333333333333.png',
          mimeType: 'image/png',
        },
      });

      const response = await sendGetPostFile('42');

      expect(response.status).toBe(404);
    });

    it('returns 200, Cache-Control: no-store, and { items, nextCursor } on GET /posts with no query', async () => {
      sessionUserId = callerId;
      const rows = Array.from({ length: 21 }, (_, idx) => ({
        id: 100 - idx,
        content: `Post ${100 - idx}`,
        createdAt: new Date('2026-12-06T00:00:00.000Z'),
        updatedAt: new Date('2026-12-06T00:00:00.000Z'),
        author: {
          id: 99,
          username: 'other_student',
        },
        upload: {
          id: 200 + idx,
          mimeType: 'image/png',
          sizeBytes: VALID_PNG.length,
        },
      }));
      fakePrisma.post.findMany.mockResolvedValueOnce(rows);

      const response = await sendListPosts();

      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
      expect(response.body.items).toHaveLength(20);
      expect(response.body.items[0].id).toBe(100);
      expect(response.body.items[19].id).toBe(81);
      expect(response.body.nextCursor).toBe(81);
      expect(fakePrisma.post.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {},
          orderBy: { id: 'desc' },
          take: 21,
        }),
      );
    });

    it('returns 200 and only IDs below 42 on GET /posts?beforeId=42 when signed in', async () => {
      sessionUserId = callerId;
      const rows = [41, 35].map((id) => ({
        id,
        content: `Post ${id}`,
        createdAt: new Date('2026-12-06T00:00:00.000Z'),
        updatedAt: new Date('2026-12-06T00:00:00.000Z'),
        author: {
          id: 99,
          username: 'other_student',
        },
        upload: null,
      }));
      fakePrisma.post.findMany.mockResolvedValueOnce(rows);

      const response = await sendListPosts('beforeId=42');

      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
      expect(response.body).toEqual({
        items: [
          {
            id: 41,
            content: 'Post 41',
            createdAt: '2026-12-06T00:00:00.000Z',
            updatedAt: '2026-12-06T00:00:00.000Z',
            author: { id: 99, username: 'other_student' },
            upload: null,
          },
          {
            id: 35,
            content: 'Post 35',
            createdAt: '2026-12-06T00:00:00.000Z',
            updatedAt: '2026-12-06T00:00:00.000Z',
            author: { id: 99, username: 'other_student' },
            upload: null,
          },
        ],
        nextCursor: null,
      });
      for (const item of response.body.items as Array<{ id: number }>) {
        expect(item.id).toBeLessThan(42);
      }
      expect(fakePrisma.post.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: { lt: 42 } },
          orderBy: { id: 'desc' },
          take: 21,
        }),
      );
    });

    it.each(['abc', '0', '-1', '1.5', '2147483648'])(
      'returns 400 on GET /posts?beforeId=%s when signed in with invalid cursor',
      async (badCursor) => {
        sessionUserId = callerId;

        const response = await sendListPosts(`beforeId=${badCursor}`);

        expect(response.status).toBe(400);
        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.post.findMany).not.toHaveBeenCalled();
      },
    );

    it.each(['callerId=4', 'beforeId=42&callerId=4', 'q=campus', 'beforeId=7&q=campus'])(
      'returns 400 on GET /posts?%s when unexpected query field is sent',
      async (query) => {
        sessionUserId = callerId;

        const response = await sendListPosts(query);

        expect(response.status).toBe(400);
        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.post.findMany).not.toHaveBeenCalled();
      },
    );

    it('returns 401 on GET /posts when there is no valid session', async () => {
      const response = await sendListPosts();

      expect(response.status).toBe(401);
      expect(fakePrisma.post.findMany).not.toHaveBeenCalled();
    });
  });
});
