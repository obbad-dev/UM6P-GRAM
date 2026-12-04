import 'reflect-metadata';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import {
  Body,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  ValidationPipe,
  type INestApplication,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { PostUploadInterceptor } from './post-upload.interceptor.js';
import { CreatePostDto } from '../dto/create-post.dto.js';
import {
  MAX_POST_FILE_BYTES,
  PostFileValidationPipe,
  type PostUploadedFile,
} from '../pipes/post-file-validation.pipe.js';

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

@Controller('test-posts')
class TestPostUploadController {
  @Post()
  @UseInterceptors(PostUploadInterceptor)
  create(
    @Body() body: CreatePostDto,
    @UploadedFile(PostFileValidationPipe) file: PostUploadedFile,
  ) {
    return {
      content: body.content,
      file: {
        originalname: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
      },
    };
  }
}

describe('PostUploadInterceptor', () => {
  let app: INestApplication;

  const postUpload = () => request(app.getHttpServer() as Server).post('/test-posts');

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [TestPostUploadController],
      providers: [PostFileValidationPipe],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('accepts one valid file with a caption and normalizes the caption', async () => {
    const response = await postUpload()
      .attach('file', VALID_PNG, 'photo.png')
      .field('content', '  Hello campus  ');

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      content: 'Hello campus',
      file: {
        originalname: 'photo.png',
        mimetype: 'image/png',
        size: VALID_PNG.length,
      },
    });
  });

  it('accepts one valid file without a caption', async () => {
    const response = await postUpload().attach('file', VALID_PNG, 'photo.png');

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      file: {
        originalname: 'photo.png',
        mimetype: 'image/png',
        size: VALID_PNG.length,
      },
    });
  });

  it('normalizes a whitespace-only caption to null alongside a valid file', async () => {
    const response = await postUpload()
      .attach('file', VALID_PNG, 'photo.png')
      .field('content', '   ');

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      content: null,
      file: {
        originalname: 'photo.png',
        mimetype: 'image/png',
        size: VALID_PNG.length,
      },
    });
  });

  it('accepts a valid file of exactly 5 MiB (5,242,880 bytes)', async () => {
    const exactLimitBuffer = Buffer.concat([
      VALID_PNG,
      Buffer.alloc(MAX_POST_FILE_BYTES - VALID_PNG.length),
    ]);

    const response = await postUpload().attach(
      'file',
      exactLimitBuffer,
      'exact.png',
    );

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      file: {
        originalname: 'exact.png',
        mimetype: 'image/png',
        size: MAX_POST_FILE_BYTES,
      },
    });
  });

  it('rejects a file of 5 MiB + 1 byte with 413', async () => {
    const oversizedBuffer = Buffer.concat([
      VALID_PNG,
      Buffer.alloc(MAX_POST_FILE_BYTES + 1 - VALID_PNG.length),
    ]);

    const response = await postUpload().attach(
      'file',
      oversizedBuffer,
      'too-big.png',
    );

    expect(response.status).toBe(413);
  });

  it('rejects uploading two files with 400', async () => {
    const response = await postUpload()
      .attach('file', VALID_PNG, 'first.png')
      .attach('file', VALID_PNG, 'second.png');

    expect(response.status).toBe(400);
  });

  it('rejects a file uploaded under a field name other than "file" with 400', async () => {
    const response = await postUpload().attach('image', VALID_PNG, 'photo.png');

    expect(response.status).toBe(400);
  });

  it('rejects a request with a caption and no file with 400', async () => {
    const response = await postUpload().field('content', 'Caption only');

    expect(response.status).toBe(400);
  });

  it('rejects an empty request with no file and no caption with 400', async () => {
    const response = await postUpload().send({});

    expect(response.status).toBe(400);
  });

  it('rejects an unexpected text field alongside a valid caption with 400', async () => {
    const response = await postUpload()
      .attach('file', VALID_PNG, 'photo.png')
      .field('content', 'Valid caption')
      .field('extra', 'unexpected');

    expect(response.status).toBe(400);
  });

  it('rejects a single unexpected text field with 400', async () => {
    const response = await postUpload()
      .attach('file', VALID_PNG, 'photo.png')
      .field('authorId', '99');

    expect(response.status).toBe(400);
  });
});
