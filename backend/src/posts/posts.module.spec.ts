import 'reflect-metadata';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Test, type TestingModule } from '@nestjs/testing';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { PostsModule } from './posts.module.js';
import { PostsService } from './posts.service.js';
import { PostFileValidationPipe } from './pipes/post-file-validation.pipe.js';
import { PostFileStorageService } from './storage/post-file-storage.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('PostsModule', () => {
  const originalUploadsDir = process.env.UPLOADS_DIR;
  let tempDir: string;
  let moduleRef: TestingModule | undefined;
  const fakePrisma = {} as PrismaService;

  const compilePostsModule = () =>
    Test.createTestingModule({
      imports: [PostsModule],
    })
      .overrideProvider(PrismaService)
      .useValue(fakePrisma)
      .compile();

  beforeEach(async () => {
    tempDir = await mkdtemp(path.join(os.tmpdir(), 'posts-module-'));
    moduleRef = undefined;
  });

  afterEach(async () => {
    if (originalUploadsDir === undefined) {
      delete process.env.UPLOADS_DIR;
    } else {
      process.env.UPLOADS_DIR = originalUploadsDir;
    }

    if (moduleRef) {
      await moduleRef.close();
    }

    await rm(tempDir, { recursive: true, force: true });
  });

  it('creates PostFileStorageService from UPLOADS_DIR and injects it into PostsService', async () => {
    process.env.UPLOADS_DIR = tempDir;

    moduleRef = await compilePostsModule();
    const storage = moduleRef.get(PostFileStorageService);
    const postsService = moduleRef.get(PostsService);
    const validationPipe = moduleRef.get(PostFileValidationPipe);

    expect(storage).toBeInstanceOf(PostFileStorageService);
    expect(postsService).toBeInstanceOf(PostsService);
    expect(validationPipe).toBeInstanceOf(PostFileValidationPipe);
    expect(Object.values(postsService)).toContain(fakePrisma);
    expect(Object.values(postsService)).toContain(storage);

    const payload = Buffer.from('wired-storage-test');
    const storageKey = await storage.save({
      fieldname: 'file',
      originalname: 'photo.png',
      mimetype: 'image/png',
      size: payload.length,
      buffer: payload,
    });

    const savedBytes = await readFile(path.join(tempDir, storageKey));
    expect(savedBytes).toEqual(payload);
  });

  it('throws a startup error when UPLOADS_DIR is missing', async () => {
    delete process.env.UPLOADS_DIR;

    await expect(compilePostsModule()).rejects.toThrow(
      'UPLOADS_DIR is missing in environment variables',
    );
  });

  it('throws a startup error when UPLOADS_DIR is blank', async () => {
    process.env.UPLOADS_DIR = '   ';

    await expect(compilePostsModule()).rejects.toThrow(
      'UPLOADS_DIR is missing in environment variables',
    );
  });

  it('rejects relative UPLOADS_DIR paths using PostFileStorageService validation', async () => {
    process.env.UPLOADS_DIR = 'uploads';

    await expect(compilePostsModule()).rejects.toThrow(
      'Storage directory must be an absolute path',
    );
  });
});
