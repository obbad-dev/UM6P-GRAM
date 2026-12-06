import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { promises as fsPromises } from 'node:fs';
import {
  mkdir,
  mkdtemp,
  open as realOpen,
  readdir,
  readFile,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { PostFileStorageService } from './post-file-storage.service.js';
import type { PostUploadedFile } from '../pipes/post-file-validation.pipe.js';

function makeValidatedFile(
  content: Buffer,
  mimetype: string,
): PostUploadedFile {
  return {
    fieldname: 'file',
    originalname: 'upload.bin',
    mimetype,
    size: content.length,
    buffer: content,
  };
}

describe('PostFileStorageService', () => {
  let tempDir: string;
  let service: PostFileStorageService;

  beforeEach(async () => {
    tempDir = await mkdtemp(path.join(os.tmpdir(), 'post-file-storage-'));
    service = new PostFileStorageService(tempDir);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(tempDir, { recursive: true, force: true });
  });

  it('rejects empty or relative storage directories in constructor', () => {
    expect(() => new PostFileStorageService('')).toThrow();
    expect(() => new PostFileStorageService('relative/uploads')).toThrow();
  });

  describe('save', () => {
    it('saves bytes matching input, creates directory if missing, and sets 0o600 permissions', async () => {
      const nestedDir = path.join(tempDir, 'nested', 'uploads');
      const nestedService = new PostFileStorageService(nestedDir);
      const inputBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x01, 0x02]);

      const storageKey = await nestedService.save(
        makeValidatedFile(inputBytes, 'image/png'),
      );

      const savedPath = path.join(nestedDir, storageKey);
      const savedBytes = await readFile(savedPath);
      const fileStats = await stat(savedPath);

      expect(savedBytes).toEqual(inputBytes);
      expect(fileStats.mode & 0o777).toBe(0o600);
    });

    it('generates different storage keys when saving twice', async () => {
      const file = makeValidatedFile(Buffer.from('same-bytes'), 'image/png');

      const firstKey = await service.save(file);
      const secondKey = await service.save(file);

      expect(firstKey).not.toBe(secondKey);
    });

    it.each([
      ['image/jpeg', '.jpg'],
      ['image/png', '.png'],
      ['application/pdf', '.pdf'],
    ])(
      'uses %s extension %s matching the validated MIME type',
      async (mimetype, expectedExt) => {
        const storageKey = await service.save(
          makeValidatedFile(Buffer.from('file-data'), mimetype),
        );

        expect(storageKey.endsWith(expectedExt)).toBe(true);
        expect(storageKey).toMatch(
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|pdf)$/,
        );
      },
    );

    it('rejects unsupported MIME types', async () => {
      await expect(
        service.save(makeValidatedFile(Buffer.from('GIF89a'), 'image/gif')),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('protects an existing file if exclusive creation collides', async () => {
      const fixedUuid = '550e8400-e29b-41d4-a716-446655440000';
      const existingPath = path.join(tempDir, `${fixedUuid}.png`);
      const originalData = Buffer.from('original-untouched-content');
      await writeFile(existingPath, originalData);

      vi.spyOn(crypto, 'randomUUID').mockReturnValue(fixedUuid);

      await expect(
        service.save(makeValidatedFile(Buffer.from('new-content'), 'image/png')),
      ).rejects.toMatchObject({ code: 'EEXIST' });

      const dataAfterCollision = await readFile(existingPath);
      expect(dataAfterCollision).toEqual(originalData);
    });

    it('cleans up partial file and preserves original error if writing fails', async () => {
      const invalidBufferFile = makeValidatedFile(
        Buffer.from('ignored'),
        'image/png',
      );
      invalidBufferFile.buffer = null as unknown as Buffer;

      await expect(service.save(invalidBufferFile)).rejects.toThrow(TypeError);

      const remainingFiles = await readdir(tempDir);
      expect(remainingFiles).toEqual([]);
    });

    const mockNextCloseFailure = (closeError: Error) => {
      vi.spyOn(fsPromises, 'open').mockImplementationOnce(
        async (filePath, flags, mode) => {
          const handle = await realOpen(filePath, flags, mode);
          const closeSpy = vi
            .spyOn(handle, 'close')
            .mockImplementationOnce(async () => {
              closeSpy.mockRestore();
              await handle.close();
              throw closeError;
            });
          return handle;
        },
      );
    };

    it('removes the created file and preserves original error if closing fails', async () => {
      const closeError = new Error('Simulated close failure');
      mockNextCloseFailure(closeError);

      await expect(
        service.save(makeValidatedFile(Buffer.from('file-bytes'), 'image/png')),
      ).rejects.toBe(closeError);

      expect(await readdir(tempDir)).toEqual([]);
    });

    it('preserves the original close error even if cleanup unlink also fails', async () => {
      const closeError = new Error('Original close failure');
      mockNextCloseFailure(closeError);
      vi.spyOn(fsPromises, 'unlink').mockRejectedValueOnce(
        new Error('Unlink cleanup failure'),
      );

      await expect(
        service.save(makeValidatedFile(Buffer.from('file-bytes'), 'image/png')),
      ).rejects.toBe(closeError);
    });
  });

  describe('remove', () => {
    it('deletes a saved file and succeeds when called a second time', async () => {
      const storageKey = await service.save(
        makeValidatedFile(Buffer.from('to-delete'), 'application/pdf'),
      );
      const savedPath = path.join(tempDir, storageKey);

      await expect(service.remove(storageKey)).resolves.toBeUndefined();
      await expect(stat(savedPath)).rejects.toMatchObject({ code: 'ENOENT' });

      await expect(service.remove(storageKey)).resolves.toBeUndefined();
    });

    it.each([
      ['path traversal ../outside.png', '../outside.png'],
      ['nested traversal ../550e8400-e29b-41d4-a716-446655440000.png', '../550e8400-e29b-41d4-a716-446655440000.png'],
      ['subdirectory path', 'sub/550e8400-e29b-41d4-a716-446655440000.png'],
      ['absolute path', '/550e8400-e29b-41d4-a716-446655440000.png'],
      ['disallowed extension .gif', '550e8400-e29b-41d4-a716-446655440000.gif'],
      ['disallowed extension .exe', '550e8400-e29b-41d4-a716-446655440000.exe'],
      ['non-UUID filename', 'photo.png'],
      ['empty string', ''],
      ['null', null as unknown as string],
    ])(
      'rejects invalid storage key (%s) before touching the filesystem',
      async (_, badKey) => {
        const outsidePath = path.join(tempDir, 'outside.png');
        const subService = new PostFileStorageService(path.join(tempDir, 'sub'));
        await writeFile(outsidePath, Buffer.from('keep-safe'));

        await expect(subService.remove(badKey)).rejects.toBeInstanceOf(
          BadRequestException,
        );
        expect(await readFile(outsidePath)).toEqual(Buffer.from('keep-safe'));
      },
    );

    it('propagates non-ENOENT filesystem errors unchanged', async () => {
      const dirAsKey = '550e8400-e29b-41d4-a716-446655440000.png';
      await mkdir(path.join(tempDir, dirAsKey));

      await expect(service.remove(dirAsKey)).rejects.toMatchObject({
        code: expect.stringMatching(/EISDIR|EPERM/),
      });
    });
  });

  describe('read', () => {
    it('reads and returns a Buffer matching saved bytes for an existing file key', async () => {
      const inputBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0xde, 0xad, 0xbe, 0xef]);
      const storageKey = await service.save(
        makeValidatedFile(inputBytes, 'image/png'),
      );

      const content = await service.read(storageKey);

      expect(Buffer.isBuffer(content)).toBe(true);
      expect(content).toEqual(inputBytes);
    });

    it.each([
      ['path traversal ../secret.txt', '../secret.txt'],
      [
        'nested traversal ../550e8400-e29b-41d4-a716-446655440000.png',
        '../550e8400-e29b-41d4-a716-446655440000.png',
      ],
      ['subdirectory path', 'sub/550e8400-e29b-41d4-a716-446655440000.png'],
      ['absolute path', '/550e8400-e29b-41d4-a716-446655440000.png'],
      ['disallowed extension .txt', '550e8400-e29b-41d4-a716-446655440000.txt'],
      ['non-UUID filename', 'secret.txt'],
      ['empty string', ''],
      ['null', null as unknown as string],
    ])(
      'rejects invalid storage key (%s) with 400 before touching the filesystem',
      async (_, badKey) => {
        const outsideSecretPath = path.join(tempDir, 'secret.txt');
        const subService = new PostFileStorageService(path.join(tempDir, 'sub'));
        await writeFile(outsideSecretPath, Buffer.from('top-secret'));

        await expect(subService.read(badKey)).rejects.toBeInstanceOf(
          BadRequestException,
        );
      },
    );

    it('throws 404 NotFoundException("File not found") for a valid key of a missing file', async () => {
      const missingKey = '550e8400-e29b-41d4-a716-446655440000.png';

      try {
        await service.read(missingKey);
        expect.fail('Should have thrown NotFoundException');
      } catch (err) {
        expect(err).toBeInstanceOf(NotFoundException);
        expect((err as NotFoundException).getStatus()).toBe(404);
        expect((err as NotFoundException).message).toBe('File not found');
      }
    });

    it('rethrows non-ENOENT filesystem errors unchanged', async () => {
      const dirAsKey = '550e8400-e29b-41d4-a716-446655440000.png';
      await mkdir(path.join(tempDir, dirAsKey));

      await expect(service.read(dirAsKey)).rejects.toMatchObject({
        code: 'EISDIR',
      });
    });
  });
});
