import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { mkdir, open, readFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import type { PostUploadedFile } from '../pipes/post-file-validation.pipe.js';

const MIME_TO_EXTENSION = new Map<string, string>([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['application/pdf', '.pdf'],
]);

const STORAGE_KEY_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|pdf)$/;

function isMissingFileError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'ENOENT'
  );
}

@Injectable()
export class PostFileStorageService {
  private readonly storageDir: string;

  constructor(storageDir: string) {
    if (!storageDir || !path.isAbsolute(storageDir)) {
      throw new Error('Storage directory must be an absolute path');
    }
    this.storageDir = path.resolve(storageDir);
  }

  async save(file: PostUploadedFile): Promise<string> {
    const extension = MIME_TO_EXTENSION.get(file.mimetype);
    if (!extension) {
      throw new BadRequestException(`Unsupported MIME type: ${file.mimetype}`);
    }

    await mkdir(this.storageDir, { recursive: true });

    const storageKey = `${crypto.randomUUID()}${extension}`;
    const targetPath = path.join(this.storageDir, storageKey);

    const handle = await open(targetPath, 'wx', 0o644);
    
    let isClosed: boolean = false;
    try {                                                                                                                                                                 
      await handle.writeFile(file.buffer);
      isClosed = true;
      await handle.close();                                                                                                                         
    } catch (error) {   
      if (!isClosed) {
        await handle.close().catch(() => undefined);                                                                                                                        
      }                                                                                                                                                                   
      await unlink(targetPath).catch(() => undefined);                                                                                                                    
      throw error; 
    }
    return storageKey;
  }

  async read(storageKey: string): Promise<Buffer> {
    const targetPath = this.resolveSafeTargetPath(storageKey);
    try {
      return await readFile(targetPath);
    } catch (error) {
      if (isMissingFileError(error)) {
        throw new NotFoundException('File not found');
      }
      throw error;
    }
  }

  async remove(storageKey: string) {
    const targetPath = this.resolveSafeTargetPath(storageKey);
    try {
      await unlink(targetPath);
    } catch (error) {
      if (isMissingFileError(error)) {
        return;
      }
      throw error;
    }
  }

  private resolveSafeTargetPath(storageKey: string): string {
    if (typeof storageKey !== 'string' || !STORAGE_KEY_REGEX.test(storageKey)) {
      throw new BadRequestException('Invalid storage key');
    }
    return path.join(this.storageDir, storageKey);
  }
}
