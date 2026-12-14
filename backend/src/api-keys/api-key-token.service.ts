import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';

export const API_KEY_PREFIX = 'um6pgram_';
export const API_KEY_BYTE_LENGTH = 32;

export interface GeneratedApiKey {
  key: string;
  keyHash: string;
}

@Injectable()
export class ApiKeyTokenService {
  generate(): GeneratedApiKey {
    const token = randomBytes(API_KEY_BYTE_LENGTH).toString('base64url');
    const key = `${API_KEY_PREFIX}${token}`;
    return {
      key,
      keyHash: this.hash(key),
    };
  }

  hash(key: string): string {
    return createHash('sha256').update(key).digest('hex');
  }
}
