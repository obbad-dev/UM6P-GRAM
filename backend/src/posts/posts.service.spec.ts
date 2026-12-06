import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  BadRequestException,
  ForbiddenException,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  PostsService,
  type CreatedPost,
  type PostFileResult,
  type PostsListResult,
  type SafePost,
} from './posts.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PostFileStorageService } from './storage/post-file-storage.service.js';
import type { CreatePostDto } from './dto/create-post.dto.js';
import type { UpdatePostDto } from './dto/update-post.dto.js';
import type { PostUploadedFile } from './pipes/post-file-validation.pipe.js';

function makeValidatedFile(
  overrides: Partial<PostUploadedFile> = {},
): PostUploadedFile {
  const buffer = overrides.buffer ?? Buffer.from([0x89, 0x50, 0x4e, 0x47]);
  return {
    fieldname: 'file',
    originalname: 'campus-photo.png',
    mimetype: 'image/png',
    size: buffer.length,
    buffer,
    ...overrides,
  };
}

describe('PostsService - createPost', () => {
  let service: PostsService;
  let fakePrisma: {
    user: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    post: {
      create: ReturnType<typeof vi.fn>;
    };
  };
  let fakeFileStorage: {
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };

  const callerId = 7;
  const generatedKey = '550e8400-e29b-41d4-a716-446655440000.png';

  const makeCreatedPost = (content: string | null): CreatedPost => ({
    id: 101,
    content,
    createdAt: new Date('2026-12-04T12:00:00.000Z'),
    updatedAt: new Date('2026-12-04T12:00:00.000Z'),
    author: {
      id: callerId,
      username: 'oualid_dev',
    },
    upload: {
      id: 55,
      mimeType: 'image/png',
      sizeBytes: 4,
    },
  });

  beforeEach(() => {
    fakePrisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: callerId }),
      },
      post: {
        create: vi.fn().mockResolvedValue(makeCreatedPost('Hello UM6P')),
      },
    };
    fakeFileStorage = {
      save: vi.fn().mockResolvedValue(generatedKey),
      remove: vi.fn().mockResolvedValue(undefined),
    };

    service = new PostsService(
      fakePrisma as unknown as PrismaService,
      fakeFileStorage as unknown as PostFileStorageService,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('caller validation', () => {
    it.each([
      ['undefined', undefined],
      ['null', null as unknown as number],
      ['zero', 0],
      ['negative', -1],
      ['float', 7.5],
      ['NaN', Number.NaN],
      ['above INT_MAX', 2_147_483_648],
      ['string ID', '7' as unknown as number],
    ])(
      'throws 401 for invalid caller ID (%s) before touching database or storage',
      async (_, invalidCallerId) => {
        await expect(
          service.createPost(invalidCallerId, {}, makeValidatedFile()),
        ).rejects.toBeInstanceOf(UnauthorizedException);

        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakeFileStorage.save).not.toHaveBeenCalled();
        expect(fakePrisma.post.create).not.toHaveBeenCalled();
      },
    );

    it('looks up only user id and throws 401 when caller is missing before saving a file', async () => {
      fakePrisma.user.findUnique.mockResolvedValueOnce(null);

      await expect(
        service.createPost(callerId, { content: 'Hello' }, makeValidatedFile()),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(fakePrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: callerId },
        select: { id: true },
      });
      expect(fakeFileStorage.save).not.toHaveBeenCalled();
      expect(fakePrisma.post.create).not.toHaveBeenCalled();
    });
  });

  describe('post and upload creation', () => {
    it('saves file first, creates post + nested upload with caller ownership, and returns agreed fields', async () => {
      const actualBuffer = Buffer.from([1, 2, 3, 4, 5, 6]);
      const file = makeValidatedFile({
        originalname: 'lecture-notes.pdf',
        mimetype: 'application/pdf',
        size: 999, // mismatched reported size to prove actual buffer.length is used
        buffer: actualBuffer,
      });
      const expected = {
        ...makeCreatedPost('Exam schedule'),
        upload: {
          id: 55,
          mimeType: 'application/pdf',
          sizeBytes: actualBuffer.length,
        },
      };
      fakePrisma.post.create.mockResolvedValueOnce(expected);

      const dto = {
        content: 'Exam schedule',
        authorId: 999,
      } as CreatePostDto;

      const result = await service.createPost(callerId, dto, file);

      expect(result).toEqual(expected);
      expect(
        fakePrisma.user.findUnique.mock.invocationCallOrder[0],
      ).toBeLessThan(fakeFileStorage.save.mock.invocationCallOrder[0]);
      expect(fakeFileStorage.save.mock.invocationCallOrder[0]).toBeLessThan(
        fakePrisma.post.create.mock.invocationCallOrder[0],
      );

      expect(fakeFileStorage.save).toHaveBeenCalledWith(file);
      expect(fakePrisma.post.create).toHaveBeenCalledWith({
        data: {
          authorId: callerId,
          content: 'Exam schedule',
          upload: {
            create: {
              userId: callerId,
              storageKey: generatedKey,
              originalName: 'lecture-notes.pdf',
              mimeType: 'application/pdf',
              sizeBytes: actualBuffer.length,
            },
          },
        },
        select: {
          id: true,
          content: true,
          createdAt: true,
          updatedAt: true,
          author: {
            select: {
              id: true,
              username: true,
            },
          },
          upload: {
            select: {
              id: true,
              mimeType: true,
              sizeBytes: true,
            },
          },
        },
      });
    });

    it.each([
      ['omitted content', {} as CreatePostDto],
      ['null content', { content: null } as CreatePostDto],
    ])(
      'stores null content when %s and defaults missing originalname to "upload"',
      async (_, dto) => {
        const file = makeValidatedFile({ originalname: undefined });
        fakePrisma.post.create.mockResolvedValueOnce(makeCreatedPost(null));

        await service.createPost(callerId, dto, file);

        expect(fakePrisma.post.create).toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({
              content: null,
              upload: {
                create: expect.objectContaining({
                  originalName: 'upload',
                }),
              },
            }),
          }),
        );
      },
    );

    it('defaults empty originalname to "upload"', async () => {
      const file = makeValidatedFile({ originalname: '' });

      await service.createPost(callerId, { content: 'Photo' }, file);

      expect(fakePrisma.post.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            upload: {
              create: expect.objectContaining({
                originalName: 'upload',
              }),
            },
          }),
        }),
      );
    });

    it('propagates storage error without creating database records or calling remove', async () => {
      const storageError = new Error('Disk full');
      fakeFileStorage.save.mockRejectedValueOnce(storageError);

      await expect(
        service.createPost(callerId, { content: 'Hello' }, makeValidatedFile()),
      ).rejects.toBe(storageError);

      expect(fakePrisma.post.create).not.toHaveBeenCalled();
      expect(fakeFileStorage.remove).not.toHaveBeenCalled();
    });
  });

  describe('database error and disappearing caller handling', () => {
    it('removes stored file and preserves the database error on generic database failure', async () => {
      const dbError = new Error('Database connection lost');
      fakePrisma.post.create.mockRejectedValueOnce(dbError);

      await expect(
        service.createPost(callerId, { content: 'Hello' }, makeValidatedFile()),
      ).rejects.toBe(dbError);

      expect(fakeFileStorage.remove).toHaveBeenCalledTimes(1);
      expect(fakeFileStorage.remove).toHaveBeenCalledWith(generatedKey);
      expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(1);
    });

    it('logs cleanup failure while preserving the original database error', async () => {
      const dbError = new Error('Database write failed');
      const cleanupError = new Error('Unlink permission denied');
      const loggerSpy = vi
        .spyOn(Logger.prototype, 'error')
        .mockImplementation(() => undefined);

      fakePrisma.post.create.mockRejectedValueOnce(dbError);
      fakeFileStorage.remove.mockRejectedValueOnce(cleanupError);

      await expect(
        service.createPost(callerId, { content: 'Hello' }, makeValidatedFile()),
      ).rejects.toBe(dbError);

      expect(fakeFileStorage.remove).toHaveBeenCalledWith(generatedKey);
      expect(loggerSpy).toHaveBeenCalledTimes(1);
    });

    it.each(['P2003', 'P2025'])(
      'cleans up file first, then throws 401 when %s occurs and caller disappeared',
      async (prismaCode) => {
        fakePrisma.user.findUnique
          .mockResolvedValueOnce({ id: callerId })
          .mockResolvedValueOnce(null);
        fakePrisma.post.create.mockRejectedValueOnce({ code: prismaCode });

        await expect(
          service.createPost(callerId, { content: 'Hello' }, makeValidatedFile()),
        ).rejects.toBeInstanceOf(UnauthorizedException);

        expect(fakeFileStorage.remove).toHaveBeenCalledWith(generatedKey);
        expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(2);
        expect(fakeFileStorage.remove.mock.invocationCallOrder[0]).toBeLessThan(
          fakePrisma.user.findUnique.mock.invocationCallOrder[1],
        );
      },
    );

    it.each(['P2003', 'P2025'])(
      'cleans up file and preserves %s error when caller still exists on recheck',
      async (prismaCode) => {
        const prismaError = { code: prismaCode };
        fakePrisma.user.findUnique
          .mockResolvedValueOnce({ id: callerId })
          .mockResolvedValueOnce({ id: callerId });
        fakePrisma.post.create.mockRejectedValueOnce(prismaError);

        await expect(
          service.createPost(callerId, { content: 'Hello' }, makeValidatedFile()),
        ).rejects.toBe(prismaError);

        expect(fakeFileStorage.remove).toHaveBeenCalledWith(generatedKey);
        expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(2);
        expect(fakeFileStorage.remove.mock.invocationCallOrder[0]).toBeLessThan(
          fakePrisma.user.findUnique.mock.invocationCallOrder[1],
        );
      },
    );

    it('still throws 401 on P2003 when cleanup fails and caller disappeared', async () => {
      const loggerSpy = vi
        .spyOn(Logger.prototype, 'error')
        .mockImplementation(() => undefined);
      fakePrisma.user.findUnique
        .mockResolvedValueOnce({ id: callerId })
        .mockResolvedValueOnce(null);
      fakePrisma.post.create.mockRejectedValueOnce({ code: 'P2003' });
      fakeFileStorage.remove.mockRejectedValueOnce(new Error('Unlink failed'));

      await expect(
        service.createPost(callerId, { content: 'Hello' }, makeValidatedFile()),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(loggerSpy).toHaveBeenCalledTimes(1);
      expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(2);
    });
  });
});

describe('PostsService - getPost', () => {
  let service: PostsService;
  let fakePrisma: {
    user: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    post: {
      findUnique: ReturnType<typeof vi.fn>;
    };
  };
  let fakeFileStorage: {
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };

  const callerId = 7;
  const otherAuthorId = 99;

  const makeSafePost = (id: number, authorId = otherAuthorId): SafePost => ({
    id,
    content: 'Another student post',
    createdAt: new Date('2026-12-06T00:00:00.000Z'),
    updatedAt: new Date('2026-12-06T00:00:00.000Z'),
    author: {
      id: authorId,
      username: 'other_student',
    },
    upload: {
      id: 88,
      mimeType: 'image/png',
      sizeBytes: 1234,
    },
  });

  beforeEach(() => {
    fakePrisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: callerId }),
      },
      post: {
        findUnique: vi.fn().mockResolvedValue(makeSafePost(42)),
      },
    };
    fakeFileStorage = {
      save: vi.fn(),
      remove: vi.fn(),
    };

    service = new PostsService(
      fakePrisma as unknown as PrismaService,
      fakeFileStorage as unknown as PostFileStorageService,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('caller and postId validation', () => {
    it.each([
      ['undefined', undefined],
      ['null', null as unknown as number],
      ['zero', 0],
      ['negative', -1],
      ['float', 7.5],
      ['NaN', Number.NaN],
      ['above INT_MAX', 2_147_483_648],
      ['string ID', '7' as unknown as number],
    ])(
      'throws 401 for invalid caller ID (%s) before validating postId or querying DB',
      async (_, invalidCallerId) => {
        await expect(
          service.getPost(invalidCallerId, -1),
        ).rejects.toBeInstanceOf(UnauthorizedException);

        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.post.findUnique).not.toHaveBeenCalled();
      },
    );

    it.each([
      ['zero', 0],
      ['negative', -1],
      ['float', 42.5],
      ['NaN', Number.NaN],
      ['Infinity', Number.POSITIVE_INFINITY],
      ['above INT_MAX', 2_147_483_648],
      ['string ID', '42' as unknown as number],
      ['null', null as unknown as number],
      ['undefined', undefined as unknown as number],
    ])(
      'throws 400 for invalid postId (%s) before any database calls',
      async (_, invalidPostId) => {
        await expect(
          service.getPost(callerId, invalidPostId),
        ).rejects.toBeInstanceOf(BadRequestException);

        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.post.findUnique).not.toHaveBeenCalled();
      },
    );

    it('throws 401 when caller disappeared before querying post', async () => {
      fakePrisma.user.findUnique.mockResolvedValueOnce(null);

      await expect(service.getPost(callerId, 42)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );

      expect(fakePrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: callerId },
        select: { id: true },
      });
      expect(fakePrisma.post.findUnique).not.toHaveBeenCalled();
    });
  });

  describe('reading posts', () => {
    it('reads another author post by ID using safe nested select and performs only reads', async () => {
      const expected = makeSafePost(42, otherAuthorId);
      fakePrisma.post.findUnique.mockResolvedValueOnce(expected);

      const result = await service.getPost(callerId, 42);

      expect(result).toEqual(expected);
      expect(
        fakePrisma.user.findUnique.mock.invocationCallOrder[0],
      ).toBeLessThan(fakePrisma.post.findUnique.mock.invocationCallOrder[0]);
      expect(fakePrisma.post.findUnique).toHaveBeenCalledWith({
        where: { id: 42 },
        select: {
          id: true,
          content: true,
          createdAt: true,
          updatedAt: true,
          author: {
            select: {
              id: true,
              username: true,
            },
          },
          upload: {
            select: {
              id: true,
              mimeType: true,
              sizeBytes: true,
            },
          },
        },
      });
      expect(fakeFileStorage.save).not.toHaveBeenCalled();
      expect(fakeFileStorage.remove).not.toHaveBeenCalled();
    });

    it.each([1, 2_147_483_647])(
      'accepts boundary valid postId %i',
      async (validPostId) => {
        const expected = makeSafePost(validPostId);
        fakePrisma.post.findUnique.mockResolvedValueOnce(expected);

        const result = await service.getPost(callerId, validPostId);

        expect(result).toEqual(expected);
        expect(fakePrisma.post.findUnique).toHaveBeenCalledWith(
          expect.objectContaining({
            where: { id: validPostId },
          }),
        );
      },
    );

    it('throws 404 "Post not found" when the post does not exist', async () => {
      fakePrisma.post.findUnique.mockResolvedValueOnce(null);

      try {
        await service.getPost(callerId, 404);
        expect.fail('Should have thrown NotFoundException');
      } catch (err) {
        expect(err).toBeInstanceOf(NotFoundException);
        expect((err as NotFoundException).getStatus()).toBe(404);
        expect((err as NotFoundException).message).toBe('Post not found');
      }
    });

    it('propagates unexpected database errors from user lookup', async () => {
      const dbError = new Error('User lookup failed');
      fakePrisma.user.findUnique.mockRejectedValueOnce(dbError);

      await expect(service.getPost(callerId, 42)).rejects.toBe(dbError);
      expect(fakePrisma.post.findUnique).not.toHaveBeenCalled();
    });

    it('propagates unexpected database errors from post lookup', async () => {
      const dbError = new Error('Post query failed');
      fakePrisma.post.findUnique.mockRejectedValueOnce(dbError);

      await expect(service.getPost(callerId, 42)).rejects.toBe(dbError);
    });
  });
});

describe('PostsService - updatePost', () => {
  let service: PostsService;
  let fakePrisma: {
    user: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    post: {
      findUnique: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
  };
  let fakeFileStorage: {
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };

  const callerId = 7;
  const otherAuthorId = 99;

  const makeUpdatedPost = (id: number, content: string | null): SafePost => ({
    id,
    content,
    createdAt: new Date('2026-12-06T00:00:00.000Z'),
    updatedAt: new Date('2026-12-06T02:00:00.000Z'),
    author: {
      id: callerId,
      username: 'oualid_dev',
    },
    upload: {
      id: 88,
      mimeType: 'image/png',
      sizeBytes: 1234,
    },
  });

  beforeEach(() => {
    fakePrisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: callerId }),
      },
      post: {
        findUnique: vi.fn().mockResolvedValue({ authorId: callerId }),
        update: vi
          .fn()
          .mockResolvedValue(makeUpdatedPost(42, 'Updated caption')),
      },
    };
    fakeFileStorage = {
      save: vi.fn(),
      remove: vi.fn(),
    };

    service = new PostsService(
      fakePrisma as unknown as PrismaService,
      fakeFileStorage as unknown as PostFileStorageService,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('caller, postId, and ownership checks', () => {
    it.each([
      ['undefined', undefined],
      ['null', null as unknown as number],
      ['zero', 0],
      ['negative', -1],
      ['float', 7.5],
      ['NaN', Number.NaN],
      ['above INT_MAX', 2_147_483_648],
      ['string ID', '7' as unknown as number],
    ])(
      'throws 401 for invalid caller ID (%s) before validating postId or querying DB',
      async (_, invalidCallerId) => {
        const dto: UpdatePostDto = { content: 'Updated' };

        await expect(
          service.updatePost(invalidCallerId, -1, dto),
        ).rejects.toBeInstanceOf(UnauthorizedException);

        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.post.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.post.update).not.toHaveBeenCalled();
      },
    );

    it.each([
      ['zero', 0],
      ['negative', -1],
      ['float', 42.5],
      ['NaN', Number.NaN],
      ['Infinity', Number.POSITIVE_INFINITY],
      ['above INT_MAX', 2_147_483_648],
      ['string ID', '42' as unknown as number],
      ['null', null as unknown as number],
      ['undefined', undefined as unknown as number],
    ])(
      'throws 400 for invalid postId (%s) before any database calls',
      async (_, invalidPostId) => {
        const dto: UpdatePostDto = { content: 'Updated' };

        await expect(
          service.updatePost(callerId, invalidPostId, dto),
        ).rejects.toBeInstanceOf(BadRequestException);

        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.post.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.post.update).not.toHaveBeenCalled();
      },
    );

    it('throws 401 when caller disappeared before looking up the post', async () => {
      fakePrisma.user.findUnique.mockResolvedValueOnce(null);

      await expect(
        service.updatePost(callerId, 42, { content: 'Updated' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(fakePrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: callerId },
        select: { id: true },
      });
      expect(fakePrisma.post.findUnique).not.toHaveBeenCalled();
      expect(fakePrisma.post.update).not.toHaveBeenCalled();
    });

    it('throws 404 "Post not found" when the post does not exist', async () => {
      fakePrisma.post.findUnique.mockResolvedValueOnce(null);

      try {
        await service.updatePost(callerId, 404, { content: 'Updated' });
        expect.fail('Should have thrown NotFoundException');
      } catch (err) {
        expect(err).toBeInstanceOf(NotFoundException);
        expect((err as NotFoundException).getStatus()).toBe(404);
        expect((err as NotFoundException).message).toBe('Post not found');
      }

      expect(fakePrisma.post.findUnique).toHaveBeenCalledWith({
        where: { id: 404 },
        select: { authorId: true },
      });
      expect(fakePrisma.post.update).not.toHaveBeenCalled();
    });

    it('throws 403 before attempting an update when another user owns the post', async () => {
      fakePrisma.post.findUnique.mockResolvedValueOnce({
        authorId: otherAuthorId,
      });

      await expect(
        service.updatePost(callerId, 42, { content: 'Hijacked caption' }),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(fakePrisma.post.findUnique).toHaveBeenCalledWith({
        where: { id: 42 },
        select: { authorId: true },
      });
      expect(fakePrisma.post.update).not.toHaveBeenCalled();
      expect(fakeFileStorage.save).not.toHaveBeenCalled();
      expect(fakeFileStorage.remove).not.toHaveBeenCalled();
    });
  });

  describe('updating post content', () => {
    it('updates content and returns safe post fields in the required order without touching storage', async () => {
      const expected = makeUpdatedPost(42, 'Updated caption');
      fakePrisma.post.update.mockResolvedValueOnce(expected);

      const result = await service.updatePost(callerId, 42, {
        content: 'Updated caption',
      });

      expect(result).toEqual(expected);
      expect(
        fakePrisma.user.findUnique.mock.invocationCallOrder[0],
      ).toBeLessThan(fakePrisma.post.findUnique.mock.invocationCallOrder[0]);
      expect(
        fakePrisma.post.findUnique.mock.invocationCallOrder[0],
      ).toBeLessThan(fakePrisma.post.update.mock.invocationCallOrder[0]);

      expect(fakePrisma.post.findUnique).toHaveBeenCalledWith({
        where: { id: 42 },
        select: { authorId: true },
      });
      expect(fakePrisma.post.update).toHaveBeenCalledWith({
        where: { id: 42, authorId: callerId },
        data: { content: 'Updated caption' },
        select: {
          id: true,
          content: true,
          createdAt: true,
          updatedAt: true,
          author: {
            select: {
              id: true,
              username: true,
            },
          },
          upload: {
            select: {
              id: true,
              mimeType: true,
              sizeBytes: true,
            },
          },
        },
      });
      expect(fakeFileStorage.save).not.toHaveBeenCalled();
      expect(fakeFileStorage.remove).not.toHaveBeenCalled();
    });

    it('preserves null when clearing the caption', async () => {
      const expected = makeUpdatedPost(42, null);
      fakePrisma.post.update.mockResolvedValueOnce(expected);

      const result = await service.updatePost(callerId, 42, { content: null });

      expect(result).toEqual(expected);
      expect(fakePrisma.post.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 42, authorId: callerId },
          data: { content: null },
        }),
      );
    });

    it.each([1, 2_147_483_647])(
      'accepts boundary valid postId %i',
      async (validPostId) => {
        const expected = makeUpdatedPost(validPostId, 'Boundary post');
        fakePrisma.post.update.mockResolvedValueOnce(expected);

        const result = await service.updatePost(callerId, validPostId, {
          content: 'Boundary post',
        });

        expect(result).toEqual(expected);
        expect(fakePrisma.post.update).toHaveBeenCalledWith(
          expect.objectContaining({
            where: { id: validPostId, authorId: callerId },
          }),
        );
      },
    );

    it('maps Prisma P2025 to 404 when the post disappears between lookup and update', async () => {
      fakePrisma.post.update.mockRejectedValueOnce({ code: 'P2025' });

      try {
        await service.updatePost(callerId, 42, { content: 'Updated' });
        expect.fail('Should have thrown NotFoundException');
      } catch (err) {
        expect(err).toBeInstanceOf(NotFoundException);
        expect((err as NotFoundException).getStatus()).toBe(404);
        expect((err as NotFoundException).message).toBe('Post not found');
      }
    });

    it('preserves unexpected database errors from post update', async () => {
      const dbError = new Error('Database write failed');
      fakePrisma.post.update.mockRejectedValueOnce(dbError);

      await expect(
        service.updatePost(callerId, 42, { content: 'Updated' }),
      ).rejects.toBe(dbError);
      expect(fakeFileStorage.save).not.toHaveBeenCalled();
      expect(fakeFileStorage.remove).not.toHaveBeenCalled();
    });
  });
});

describe('PostsService - deletePost', () => {
  let service: PostsService;
  let fakeTx: {
    post: {
      findUnique: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
    like: {
      deleteMany: ReturnType<typeof vi.fn>;
    };
    upload: {
      deleteMany: ReturnType<typeof vi.fn>;
    };
  };
  let fakePrisma: {
    user: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    $transaction: ReturnType<typeof vi.fn>;
  };
  let fakeFileStorage: {
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };

  const callerId = 7;
  const otherAuthorId = 99;
  const storedKey = '550e8400-e29b-41d4-a716-446655440000.png';

  beforeEach(() => {
    fakeTx = {
      post: {
        findUnique: vi.fn().mockResolvedValue({
          authorId: callerId,
          upload: { storageKey: storedKey },
        }),
        delete: vi.fn().mockResolvedValue({ id: 42 }),
      },
      like: {
        deleteMany: vi.fn().mockResolvedValue({ count: 3 }),
      },
      upload: {
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
    };
    fakePrisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: callerId }),
      },
      $transaction: vi.fn(
        async (callback: (tx: typeof fakeTx) => Promise<string | null>) =>
          callback(fakeTx),
      ),
    };
    fakeFileStorage = {
      save: vi.fn(),
      remove: vi.fn().mockResolvedValue(undefined),
    };

    service = new PostsService(
      fakePrisma as unknown as PrismaService,
      fakeFileStorage as unknown as PostFileStorageService,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('caller, postId, and ownership checks', () => {
    it.each([
      ['undefined', undefined],
      ['null', null as unknown as number],
      ['zero', 0],
      ['negative', -1],
      ['float', 7.5],
      ['NaN', Number.NaN],
      ['above INT_MAX', 2_147_483_648],
      ['string ID', '7' as unknown as number],
    ])(
      'throws 401 for invalid caller ID (%s) before validating postId or starting transaction',
      async (_, invalidCallerId) => {
        await expect(
          service.deletePost(invalidCallerId, -1),
        ).rejects.toBeInstanceOf(UnauthorizedException);

        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.$transaction).not.toHaveBeenCalled();
        expect(fakeFileStorage.remove).not.toHaveBeenCalled();
      },
    );

    it.each([
      ['zero', 0],
      ['negative', -1],
      ['float', 42.5],
      ['NaN', Number.NaN],
      ['Infinity', Number.POSITIVE_INFINITY],
      ['above INT_MAX', 2_147_483_648],
      ['string ID', '42' as unknown as number],
      ['null', null as unknown as number],
      ['undefined', undefined as unknown as number],
    ])(
      'throws 400 for invalid postId (%s) before any database calls',
      async (_, invalidPostId) => {
        await expect(
          service.deletePost(callerId, invalidPostId),
        ).rejects.toBeInstanceOf(BadRequestException);

        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.$transaction).not.toHaveBeenCalled();
        expect(fakeFileStorage.remove).not.toHaveBeenCalled();
      },
    );

    it('throws 401 when caller disappeared before starting transaction', async () => {
      fakePrisma.user.findUnique.mockResolvedValueOnce(null);

      await expect(service.deletePost(callerId, 42)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );

      expect(fakePrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: callerId },
        select: { id: true },
      });
      expect(fakePrisma.$transaction).not.toHaveBeenCalled();
      expect(fakeFileStorage.remove).not.toHaveBeenCalled();
    });

    it('throws 404 "Post not found" when post does not exist inside transaction', async () => {
      fakeTx.post.findUnique.mockResolvedValueOnce(null);

      try {
        await service.deletePost(callerId, 404);
        expect.fail('Should have thrown NotFoundException');
      } catch (err) {
        expect(err).toBeInstanceOf(NotFoundException);
        expect((err as NotFoundException).getStatus()).toBe(404);
        expect((err as NotFoundException).message).toBe('Post not found');
      }

      expect(fakeTx.post.findUnique).toHaveBeenCalledWith({
        where: { id: 404 },
        select: {
          authorId: true,
          upload: { select: { storageKey: true } },
        },
      });
      expect(fakeTx.like.deleteMany).not.toHaveBeenCalled();
      expect(fakeTx.upload.deleteMany).not.toHaveBeenCalled();
      expect(fakeTx.post.delete).not.toHaveBeenCalled();
      expect(fakeFileStorage.remove).not.toHaveBeenCalled();
    });

    it('throws 403 before any deletion when another user owns the post', async () => {
      fakeTx.post.findUnique.mockResolvedValueOnce({
        authorId: otherAuthorId,
        upload: { storageKey: storedKey },
      });

      await expect(service.deletePost(callerId, 42)).rejects.toBeInstanceOf(
        ForbiddenException,
      );

      expect(fakeTx.like.deleteMany).not.toHaveBeenCalled();
      expect(fakeTx.upload.deleteMany).not.toHaveBeenCalled();
      expect(fakeTx.post.delete).not.toHaveBeenCalled();
      expect(fakeFileStorage.remove).not.toHaveBeenCalled();
    });
  });

  describe('deleting post, related rows, and file', () => {
    it('deletes likes, upload, and post inside transaction, then removes stored file after commit', async () => {
      let txCommitted = false;
      fakePrisma.$transaction.mockImplementationOnce(
        async (callback: (tx: typeof fakeTx) => Promise<string | null>) => {
          const result = await callback(fakeTx);
          txCommitted = true;
          return result;
        },
      );
      fakeFileStorage.remove.mockImplementationOnce(() => {
        expect(txCommitted).toBe(true);
        return Promise.resolve();
      });

      await expect(service.deletePost(callerId, 42)).resolves.toBeUndefined();

      expect(
        fakePrisma.user.findUnique.mock.invocationCallOrder[0],
      ).toBeLessThan(fakePrisma.$transaction.mock.invocationCallOrder[0]);
      expect(fakeTx.post.findUnique.mock.invocationCallOrder[0]).toBeLessThan(
        fakeTx.like.deleteMany.mock.invocationCallOrder[0],
      );
      expect(fakeTx.like.deleteMany.mock.invocationCallOrder[0]).toBeLessThan(
        fakeTx.upload.deleteMany.mock.invocationCallOrder[0],
      );
      expect(fakeTx.upload.deleteMany.mock.invocationCallOrder[0]).toBeLessThan(
        fakeTx.post.delete.mock.invocationCallOrder[0],
      );
      expect(fakeTx.post.delete.mock.invocationCallOrder[0]).toBeLessThan(
        fakeFileStorage.remove.mock.invocationCallOrder[0],
      );

      expect(fakeTx.like.deleteMany).toHaveBeenCalledWith({
        where: { postId: 42 },
      });
      expect(fakeTx.upload.deleteMany).toHaveBeenCalledWith({
        where: { postId: 42 },
      });
      expect(fakeTx.post.delete).toHaveBeenCalledWith({
        where: { id: 42, authorId: callerId },
      });
      expect(fakeFileStorage.remove).toHaveBeenCalledWith(storedKey);
      expect(fakeFileStorage.save).not.toHaveBeenCalled();
    });

    it('deletes post with null upload without calling fileStorage.remove', async () => {
      fakeTx.post.findUnique.mockResolvedValueOnce({
        authorId: callerId,
        upload: null,
      });

      await expect(service.deletePost(callerId, 42)).resolves.toBeUndefined();

      expect(fakeTx.like.deleteMany).toHaveBeenCalledWith({
        where: { postId: 42 },
      });
      expect(fakeTx.upload.deleteMany).toHaveBeenCalledWith({
        where: { postId: 42 },
      });
      expect(fakeTx.post.delete).toHaveBeenCalledWith({
        where: { id: 42, authorId: callerId },
      });
      expect(fakeFileStorage.remove).not.toHaveBeenCalled();
    });

    it.each([1, 2_147_483_647])(
      'accepts boundary valid postId %i',
      async (validPostId) => {
        await expect(
          service.deletePost(callerId, validPostId),
        ).resolves.toBeUndefined();

        expect(fakeTx.post.delete).toHaveBeenCalledWith({
          where: { id: validPostId, authorId: callerId },
        });
      },
    );

    it('maps Prisma P2025 to 404 and preserves stored file', async () => {
      fakeTx.post.delete.mockRejectedValueOnce({ code: 'P2025' });

      try {
        await service.deletePost(callerId, 42);
        expect.fail('Should have thrown NotFoundException');
      } catch (err) {
        expect(err).toBeInstanceOf(NotFoundException);
        expect((err as NotFoundException).getStatus()).toBe(404);
        expect((err as NotFoundException).message).toBe('Post not found');
      }

      expect(fakeFileStorage.remove).not.toHaveBeenCalled();
    });

    it('preserves unexpected transaction errors and keeps stored file', async () => {
      const txError = new Error('Transaction failed');
      fakeTx.post.delete.mockRejectedValueOnce(txError);

      await expect(service.deletePost(callerId, 42)).rejects.toBe(txError);
      expect(fakeFileStorage.remove).not.toHaveBeenCalled();
    });

    it('logs post-commit file removal failure and resolves normally', async () => {
      const cleanupError = new Error('Unlink EACCES');
      const loggerSpy = vi
        .spyOn(Logger.prototype, 'error')
        .mockImplementation(() => undefined);
      fakeFileStorage.remove.mockRejectedValueOnce(cleanupError);

      await expect(service.deletePost(callerId, 42)).resolves.toBeUndefined();

      expect(fakeFileStorage.remove).toHaveBeenCalledWith(storedKey);
      expect(loggerSpy).toHaveBeenCalledTimes(1);
    });
  });
});

describe('PostsService - likePost', () => {
  let service: PostsService;
  let fakePrisma: {
    user: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    post: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    like: {
      createMany: ReturnType<typeof vi.fn>;
    };
  };
  let fakeFileStorage: {
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };

  const callerId = 7;
  const otherCallerId = 99;

  beforeEach(() => {
    fakePrisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: callerId }),
      },
      post: {
        findUnique: vi.fn().mockResolvedValue({ id: 42 }),
      },
      like: {
        createMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
    };
    fakeFileStorage = {
      save: vi.fn(),
      remove: vi.fn(),
    };

    service = new PostsService(
      fakePrisma as unknown as PrismaService,
      fakeFileStorage as unknown as PostFileStorageService,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('caller, postId, and existence checks', () => {
    it.each([
      ['undefined', undefined],
      ['null', null as unknown as number],
      ['zero', 0],
      ['negative', -1],
      ['float', 7.5],
      ['NaN', Number.NaN],
      ['above INT_MAX', 2_147_483_648],
      ['string ID', '7' as unknown as number],
    ])(
      'throws 401 for invalid caller ID (%s) before validating postId or querying DB',
      async (_, invalidCallerId) => {
        await expect(
          service.likePost(invalidCallerId, -1),
        ).rejects.toBeInstanceOf(UnauthorizedException);

        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.post.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.like.createMany).not.toHaveBeenCalled();
      },
    );

    it.each([
      ['zero', 0],
      ['negative', -1],
      ['float', 42.5],
      ['NaN', Number.NaN],
      ['Infinity', Number.POSITIVE_INFINITY],
      ['above INT_MAX', 2_147_483_648],
      ['string ID', '42' as unknown as number],
      ['null', null as unknown as number],
      ['undefined', undefined as unknown as number],
    ])(
      'throws 400 for invalid postId (%s) before any database calls',
      async (_, invalidPostId) => {
        await expect(
          service.likePost(callerId, invalidPostId),
        ).rejects.toBeInstanceOf(BadRequestException);

        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.post.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.like.createMany).not.toHaveBeenCalled();
      },
    );

    it('throws 401 when caller is missing before checking post or inserting like', async () => {
      fakePrisma.user.findUnique.mockResolvedValueOnce(null);

      await expect(service.likePost(callerId, 42)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );

      expect(fakePrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: callerId },
        select: { id: true },
      });
      expect(fakePrisma.post.findUnique).not.toHaveBeenCalled();
      expect(fakePrisma.like.createMany).not.toHaveBeenCalled();
    });

    it('throws 404 "Post not found" when the post does not exist before inserting like', async () => {
      fakePrisma.post.findUnique.mockResolvedValueOnce(null);

      try {
        await service.likePost(callerId, 404);
        expect.fail('Should have thrown NotFoundException');
      } catch (err) {
        expect(err).toBeInstanceOf(NotFoundException);
        expect((err as NotFoundException).getStatus()).toBe(404);
        expect((err as NotFoundException).message).toBe('Post not found');
      }

      expect(fakePrisma.post.findUnique).toHaveBeenCalledWith({
        where: { id: 404 },
        select: { id: true },
      });
      expect(fakePrisma.like.createMany).not.toHaveBeenCalled();
    });
  });

  describe('inserting likes and P2003 handling', () => {
    it('inserts a like with skipDuplicates and resolves void in order', async () => {
      await expect(service.likePost(callerId, 42)).resolves.toBeUndefined();

      expect(
        fakePrisma.user.findUnique.mock.invocationCallOrder[0],
      ).toBeLessThan(fakePrisma.post.findUnique.mock.invocationCallOrder[0]);
      expect(
        fakePrisma.post.findUnique.mock.invocationCallOrder[0],
      ).toBeLessThan(fakePrisma.like.createMany.mock.invocationCallOrder[0]);

      expect(fakePrisma.post.findUnique).toHaveBeenCalledWith({
        where: { id: 42 },
        select: { id: true },
      });
      expect(fakePrisma.like.createMany).toHaveBeenCalledWith({
        data: [{ userId: callerId, postId: 42 }],
        skipDuplicates: true,
      });
      expect(fakeFileStorage.save).not.toHaveBeenCalled();
      expect(fakeFileStorage.remove).not.toHaveBeenCalled();
    });

    it('succeeds when the same user likes the post again (count: 0)', async () => {
      fakePrisma.like.createMany.mockResolvedValueOnce({ count: 0 });

      await expect(service.likePost(callerId, 42)).resolves.toBeUndefined();
      expect(fakePrisma.like.createMany).toHaveBeenCalledWith({
        data: [{ userId: callerId, postId: 42 }],
        skipDuplicates: true,
      });
    });

    it('uses callerId so another user creates a separate like on the same post', async () => {
      fakePrisma.user.findUnique.mockResolvedValueOnce({ id: otherCallerId });

      await expect(
        service.likePost(otherCallerId, 42),
      ).resolves.toBeUndefined();

      expect(fakePrisma.like.createMany).toHaveBeenCalledWith({
        data: [{ userId: otherCallerId, postId: 42 }],
        skipDuplicates: true,
      });
    });

    it.each([1, 2_147_483_647])(
      'accepts boundary valid postId %i',
      async (validPostId) => {
        fakePrisma.post.findUnique.mockResolvedValueOnce({ id: validPostId });

        await expect(
          service.likePost(callerId, validPostId),
        ).resolves.toBeUndefined();

        expect(fakePrisma.like.createMany).toHaveBeenCalledWith({
          data: [{ userId: callerId, postId: validPostId }],
          skipDuplicates: true,
        });
      },
    );

    it('throws 401 on P2003 when caller disappeared before insert', async () => {
      fakePrisma.user.findUnique
        .mockResolvedValueOnce({ id: callerId })
        .mockResolvedValueOnce(null);
      fakePrisma.like.createMany.mockRejectedValueOnce({ code: 'P2003' });

      await expect(service.likePost(callerId, 42)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );

      expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(2);
    });

    it('throws 404 "Post not found" on P2003 when caller still exists', async () => {
      fakePrisma.user.findUnique
        .mockResolvedValueOnce({ id: callerId })
        .mockResolvedValueOnce({ id: callerId });
      fakePrisma.like.createMany.mockRejectedValueOnce({ code: 'P2003' });

      try {
        await service.likePost(callerId, 42);
        expect.fail('Should have thrown NotFoundException');
      } catch (err) {
        expect(err).toBeInstanceOf(NotFoundException);
        expect((err as NotFoundException).getStatus()).toBe(404);
        expect((err as NotFoundException).message).toBe('Post not found');
      }

      expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(2);
    });

    it('rethrows non-P2003 errors unchanged without rechecking caller', async () => {
      const dbError = new Error('Database insert failed');
      fakePrisma.like.createMany.mockRejectedValueOnce(dbError);

      await expect(service.likePost(callerId, 42)).rejects.toBe(dbError);
      expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(1);
    });
  });
});

describe('PostsService - unlikePost', () => {
  let service: PostsService;
  let fakePrisma: {
    user: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    post: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    like: {
      deleteMany: ReturnType<typeof vi.fn>;
    };
  };
  let fakeFileStorage: {
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };

  const callerId = 7;

  beforeEach(() => {
    fakePrisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: callerId }),
      },
      post: {
        findUnique: vi.fn(),
      },
      like: {
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
    };
    fakeFileStorage = {
      save: vi.fn(),
      remove: vi.fn(),
    };

    service = new PostsService(
      fakePrisma as unknown as PrismaService,
      fakeFileStorage as unknown as PostFileStorageService,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('caller and postId checks', () => {
    it.each([
      ['undefined', undefined],
      ['null', null as unknown as number],
      ['zero', 0],
      ['negative', -1],
      ['float', 7.5],
      ['NaN', Number.NaN],
      ['above INT_MAX', 2_147_483_648],
      ['string ID', '7' as unknown as number],
    ])(
      'throws 401 for invalid caller ID (%s) before validating postId or querying DB',
      async (_, invalidCallerId) => {
        await expect(
          service.unlikePost(invalidCallerId, -1),
        ).rejects.toBeInstanceOf(UnauthorizedException);

        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.like.deleteMany).not.toHaveBeenCalled();
      },
    );

    it.each([
      ['zero', 0],
      ['negative', -1],
      ['float', 42.5],
      ['NaN', Number.NaN],
      ['Infinity', Number.POSITIVE_INFINITY],
      ['above INT_MAX', 2_147_483_648],
      ['string ID', '42' as unknown as number],
      ['null', null as unknown as number],
      ['undefined', undefined as unknown as number],
    ])(
      'throws 400 for invalid postId (%s) before any database calls',
      async (_, invalidPostId) => {
        await expect(
          service.unlikePost(callerId, invalidPostId),
        ).rejects.toBeInstanceOf(BadRequestException);

        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.like.deleteMany).not.toHaveBeenCalled();
      },
    );

    it('throws 401 when caller is missing before deleting likes', async () => {
      fakePrisma.user.findUnique.mockResolvedValueOnce(null);

      await expect(service.unlikePost(callerId, 42)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );

      expect(fakePrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: callerId },
        select: { id: true },
      });
      expect(fakePrisma.like.deleteMany).not.toHaveBeenCalled();
    });
  });

  describe('removing likes', () => {
    it('deletes only the caller like for postId without querying post existence and resolves void', async () => {
      await expect(service.unlikePost(callerId, 42)).resolves.toBeUndefined();

      expect(
        fakePrisma.user.findUnique.mock.invocationCallOrder[0],
      ).toBeLessThan(fakePrisma.like.deleteMany.mock.invocationCallOrder[0]);
      expect(fakePrisma.post.findUnique).not.toHaveBeenCalled();
      expect(fakePrisma.like.deleteMany).toHaveBeenCalledTimes(1);
      expect(fakePrisma.like.deleteMany).toHaveBeenCalledWith({
        where: {
          userId: callerId,
          postId: 42,
        },
      });
      expect(fakeFileStorage.save).not.toHaveBeenCalled();
      expect(fakeFileStorage.remove).not.toHaveBeenCalled();
    });

    it('succeeds when repeating removal or unliking a missing post (count: 0)', async () => {
      fakePrisma.like.deleteMany.mockResolvedValueOnce({ count: 0 });

      await expect(
        service.unlikePost(callerId, 999_999),
      ).resolves.toBeUndefined();

      expect(fakePrisma.post.findUnique).not.toHaveBeenCalled();
      expect(fakePrisma.like.deleteMany).toHaveBeenCalledWith({
        where: {
          userId: callerId,
          postId: 999_999,
        },
      });
    });

    it.each([1, 2_147_483_647])(
      'accepts boundary valid postId %i',
      async (validPostId) => {
        await expect(
          service.unlikePost(callerId, validPostId),
        ).resolves.toBeUndefined();

        expect(fakePrisma.like.deleteMany).toHaveBeenCalledWith({
          where: {
            userId: callerId,
            postId: validPostId,
          },
        });
      },
    );

    it('propagates unexpected database errors from caller lookup or deleteMany', async () => {
      const dbError = new Error('Database delete failed');
      fakePrisma.like.deleteMany.mockRejectedValueOnce(dbError);

      await expect(service.unlikePost(callerId, 42)).rejects.toBe(dbError);
    });
  });
});

describe('PostsService - getPostFile', () => {
  let service: PostsService;
  let fakePrisma: {
    user: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    post: {
      findUnique: ReturnType<typeof vi.fn>;
    };
  };
  let fakeFileStorage: {
    read: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };

  const callerId = 7;
  const storedKey = '550e8400-e29b-41d4-a716-446655440000.png';
  const fileBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

  beforeEach(() => {
    fakePrisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: callerId }),
      },
      post: {
        findUnique: vi.fn().mockResolvedValue({
          upload: {
            storageKey: storedKey,
            mimeType: 'image/png',
          },
        }),
      },
    };
    fakeFileStorage = {
      read: vi.fn().mockResolvedValue(fileBytes),
      save: vi.fn(),
      remove: vi.fn(),
    };

    service = new PostsService(
      fakePrisma as unknown as PrismaService,
      fakeFileStorage as unknown as PostFileStorageService,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('caller and postId validation', () => {
    it.each([
      ['undefined', undefined],
      ['null', null as unknown as number],
      ['zero', 0],
      ['negative', -1],
      ['float', 7.5],
      ['NaN', Number.NaN],
      ['above INT_MAX', 2_147_483_648],
      ['string ID', '7' as unknown as number],
    ])(
      'throws 401 for invalid caller ID (%s) before validating postId or touching DB/storage',
      async (_, invalidCallerId) => {
        await expect(
          service.getPostFile(invalidCallerId, -1),
        ).rejects.toBeInstanceOf(UnauthorizedException);

        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.post.findUnique).not.toHaveBeenCalled();
        expect(fakeFileStorage.read).not.toHaveBeenCalled();
      },
    );

    it.each([
      ['zero', 0],
      ['negative', -1],
      ['float', 42.5],
      ['NaN', Number.NaN],
      ['Infinity', Number.POSITIVE_INFINITY],
      ['above INT_MAX', 2_147_483_648],
      ['string ID', '42' as unknown as number],
      ['null', null as unknown as number],
      ['undefined', undefined as unknown as number],
    ])(
      'throws 400 for invalid postId (%s) before any database or storage calls',
      async (_, invalidPostId) => {
        await expect(
          service.getPostFile(callerId, invalidPostId),
        ).rejects.toBeInstanceOf(BadRequestException);

        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.post.findUnique).not.toHaveBeenCalled();
        expect(fakeFileStorage.read).not.toHaveBeenCalled();
      },
    );

    it('throws 401 when caller disappeared before looking up the post', async () => {
      fakePrisma.user.findUnique.mockResolvedValueOnce(null);

      await expect(service.getPostFile(callerId, 42)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );

      expect(fakePrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: callerId },
        select: { id: true },
      });
      expect(fakePrisma.post.findUnique).not.toHaveBeenCalled();
      expect(fakeFileStorage.read).not.toHaveBeenCalled();
    });
  });

  describe('reading post file', () => {
    it('allows any signed-in user to read file bytes and returns only buffer and mimeType', async () => {
      const result: PostFileResult = await service.getPostFile(callerId, 42);

      expect(result).toEqual({
        buffer: fileBytes,
        mimeType: 'image/png',
      });
      expect(Object.keys(result).sort()).toEqual(['buffer', 'mimeType']);

      expect(
        fakePrisma.user.findUnique.mock.invocationCallOrder[0],
      ).toBeLessThan(fakePrisma.post.findUnique.mock.invocationCallOrder[0]);
      expect(
        fakePrisma.post.findUnique.mock.invocationCallOrder[0],
      ).toBeLessThan(fakeFileStorage.read.mock.invocationCallOrder[0]);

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
      expect(fakeFileStorage.read).toHaveBeenCalledWith(storedKey);
      expect(fakeFileStorage.save).not.toHaveBeenCalled();
      expect(fakeFileStorage.remove).not.toHaveBeenCalled();
    });

    it.each([1, 2_147_483_647])(
      'accepts boundary valid postId %i',
      async (validPostId) => {
        await expect(
          service.getPostFile(callerId, validPostId),
        ).resolves.toEqual({
          buffer: fileBytes,
          mimeType: 'image/png',
        });

        expect(fakePrisma.post.findUnique).toHaveBeenCalledWith(
          expect.objectContaining({
            where: { id: validPostId },
          }),
        );
      },
    );

    it('throws 404 "Post not found" when the post does not exist', async () => {
      fakePrisma.post.findUnique.mockResolvedValueOnce(null);

      try {
        await service.getPostFile(callerId, 404);
        expect.fail('Should have thrown NotFoundException');
      } catch (err) {
        expect(err).toBeInstanceOf(NotFoundException);
        expect((err as NotFoundException).getStatus()).toBe(404);
        expect((err as NotFoundException).message).toBe('Post not found');
      }

      expect(fakeFileStorage.read).not.toHaveBeenCalled();
    });

    it('throws 404 "File not found" when the post has no upload record', async () => {
      fakePrisma.post.findUnique.mockResolvedValueOnce({ upload: null });

      try {
        await service.getPostFile(callerId, 42);
        expect.fail('Should have thrown NotFoundException');
      } catch (err) {
        expect(err).toBeInstanceOf(NotFoundException);
        expect((err as NotFoundException).getStatus()).toBe(404);
        expect((err as NotFoundException).message).toBe('File not found');
      }

      expect(fakeFileStorage.read).not.toHaveBeenCalled();
    });

    it('propagates 404 NotFoundException("File not found") when disk file is missing', async () => {
      fakeFileStorage.read.mockRejectedValueOnce(
        new NotFoundException('File not found'),
      );

      await expect(service.getPostFile(callerId, 42)).rejects.toMatchObject({
        status: 404,
        message: 'File not found',
      });
    });

    it('propagates unexpected storage or database errors unchanged', async () => {
      const storageError = new Error('Disk read failed');
      fakeFileStorage.read.mockRejectedValueOnce(storageError);

      await expect(service.getPostFile(callerId, 42)).rejects.toBe(
        storageError,
      );
    });
  });
});

describe('PostsService - listPosts', () => {
  let service: PostsService;
  let fakePrisma: {
    user: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    post: {
      findMany: ReturnType<typeof vi.fn>;
    };
  };
  let fakeFileStorage: {
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
    read: ReturnType<typeof vi.fn>;
  };

  const callerId = 7;

  const makeSafePosts = (ids: number[]): SafePost[] =>
    ids.map((id, idx) => ({
      id,
      content: `Post ${id}`,
      createdAt: new Date(Date.UTC(2026, 11, 6, 12, 0, idx)),
      updatedAt: new Date(Date.UTC(2026, 11, 6, 12, 0, idx)),
      author: {
        id: 100 + idx,
        username: `student_${100 + idx}`,
      },
      upload:
        idx % 2 === 0
          ? {
              id: 500 + id,
              mimeType: 'image/png',
              sizeBytes: 128,
            }
          : null,
    }));

  const expectResultType = (result: PostsListResult): PostsListResult => result;

  beforeEach(() => {
    fakePrisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: callerId }),
      },
      post: {
        findMany: vi.fn().mockResolvedValue([]),
      },
    };
    fakeFileStorage = {
      save: vi.fn(),
      remove: vi.fn(),
      read: vi.fn(),
    };

    service = new PostsService(
      fakePrisma as unknown as PrismaService,
      fakeFileStorage as unknown as PostFileStorageService,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ['undefined', undefined],
    ['null', null as unknown as number],
    ['zero', 0],
    ['negative', -1],
    ['float', 7.5],
    ['NaN', Number.NaN],
    ['above INT_MAX', 2_147_483_648],
    ['string', '7' as unknown as number],
  ])(
    'rejects invalid callerId (%s) with 401 before querying database',
    async (_, badCallerId) => {
      await expect(
        service.listPosts(badCallerId as number | undefined),
      ).rejects.toMatchObject({
        status: 401,
        message: 'Authentication required',
      });

      expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
      expect(fakePrisma.post.findMany).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['null', null as unknown as number],
    ['zero', 0],
    ['negative', -1],
    ['float', 4.5],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['above INT_MAX', 2_147_483_648],
    ['string', '42' as unknown as number],
  ])(
    'rejects invalid beforeId (%s) with 400 before querying database',
    async (_, badBeforeId) => {
      await expect(service.listPosts(callerId, badBeforeId)).rejects.toThrow(
        BadRequestException,
      );

      expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
      expect(fakePrisma.post.findMany).not.toHaveBeenCalled();
    },
  );

  it('prioritizes 401 over 400 when callerId and beforeId are both invalid', async () => {
    await expect(service.listPosts(0, 0)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );

    expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
    expect(fakePrisma.post.findMany).not.toHaveBeenCalled();
  });

  it('throws 401 when caller does not exist in database', async () => {
    fakePrisma.user.findUnique.mockResolvedValueOnce(null);

    await expect(service.listPosts(callerId)).rejects.toMatchObject({
      status: 401,
      message: 'Authentication required',
    });

    expect(fakePrisma.post.findMany).not.toHaveBeenCalled();
  });

  it('returns empty items and null nextCursor when there are no posts', async () => {
    const result = expectResultType(await service.listPosts(callerId));

    expect(result).toEqual({ items: [], nextCursor: null });
    expect(fakePrisma.post.findMany).toHaveBeenCalledTimes(1);
    expect(fakePrisma.post.findMany).toHaveBeenCalledWith({
      where: {},
      orderBy: { id: 'desc' },
      take: 21,
      select: {
        id: true,
        content: true,
        createdAt: true,
        updatedAt: true,
        author: {
          select: {
            id: true,
            username: true,
          },
        },
        upload: {
          select: {
            id: true,
            mimeType: true,
            sizeBytes: true,
          },
        },
      },
    });
  });

  it('returns all matching posts from all authors and null nextCursor when at most 20 rows exist', async () => {
    const ids = Array.from({ length: 20 }, (_, i) => 50 - i);
    const posts = makeSafePosts(ids);
    fakePrisma.post.findMany.mockResolvedValueOnce(posts);

    const result = await service.listPosts(callerId);

    expect(result.items).toHaveLength(20);
    expect(result.items).toEqual(posts);
    expect(result.nextCursor).toBeNull();
  });

  it('returns first 20 items and sets nextCursor to the 20th post ID when 21 rows exist', async () => {
    const ids = Array.from({ length: 21 }, (_, i) => 100 - i);
    const posts = makeSafePosts(ids);
    fakePrisma.post.findMany.mockResolvedValueOnce(posts);

    const result = await service.listPosts(callerId);

    expect(result.items).toHaveLength(20);
    expect(result.items).toEqual(posts.slice(0, 20));
    // 20th returned post ID is 81; 21st fetched row (ID 80) is excluded.
    expect(result.nextCursor).toBe(81);
  });

  it.each([1, 42, 2_147_483_647])(
    'filters with id < beforeId (%i) when beforeId is supplied',
    async (beforeId) => {
      const posts =
        beforeId > 1 ? makeSafePosts([beforeId - 1]) : makeSafePosts([]);
      fakePrisma.post.findMany.mockResolvedValueOnce(posts);

      const result = await service.listPosts(callerId, beforeId);

      expect(fakePrisma.post.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: { lt: beforeId } },
          orderBy: { id: 'desc' },
          take: 21,
        }),
      );
      expect(result).toEqual({
        items: posts,
        nextCursor: null,
      });
      for (const item of result.items) {
        expect(item.id).toBeLessThan(beforeId);
      }
    },
  );

  it('propagates unexpected database errors from caller lookup or findMany unchanged', async () => {
    const dbError = new Error('Database query failed');
    fakePrisma.post.findMany.mockRejectedValueOnce(dbError);

    await expect(service.listPosts(callerId, 42)).rejects.toBe(dbError);
  });
});
