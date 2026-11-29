import { describe, it, expect } from 'vitest';
import { ValidationPipe } from '@nestjs/common';
import { ArgumentMetadata } from '@nestjs/common';
import { UpdateProfileDto } from './update-profile.dto.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Production-matching ValidationPipe settings */
const pipe = new ValidationPipe({
  transform: true,
  whitelist: true,
  forbidNonWhitelisted: true,
});

/** Metadata used in every pipe.transform() call */
const META: ArgumentMetadata = {
  type: 'body',
  metatype: UpdateProfileDto,
  data: '',
};

/** Resolves with the transformed DTO value */
async function valid(body: unknown): Promise<UpdateProfileDto> {
  return pipe.transform(body, META) as Promise<UpdateProfileDto>;
}

/** Rejects with a 400 BadRequestException */
async function invalid(body: unknown): Promise<void> {
  await expect(pipe.transform(body, META)).rejects.toMatchObject({
    status: 400,
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('UpdateProfileDto', () => {
  // -------------------------------------------------------------------------
  // Transformation
  // -------------------------------------------------------------------------

  describe('username normalization', () => {
    it('trims and lowercases "  OUALID_DEV  " → "oualid_dev"', async () => {
      const result = await valid({ username: '  OUALID_DEV  ' });
      expect(result.username).toBe('oualid_dev');
    });

    it('trims leading/trailing whitespace', async () => {
      const result = await valid({ username: '  hello_42  ' });
      expect(result.username).toBe('hello_42');
    });

    it('converts uppercase letters to lowercase', async () => {
      const result = await valid({ username: 'AaAaAaAaA' });
      expect(result.username).toBe('aaaaaaaaa');
    });
  });

  // -------------------------------------------------------------------------
  // Valid usernames
  // -------------------------------------------------------------------------

  describe('valid usernames', () => {
    it('accepts exactly 3 characters', async () => {
      const result = await valid({ username: 'abc' });
      expect(result.username).toBe('abc');
    });

    it('accepts exactly 20 characters', async () => {
      const result = await valid({ username: 'a'.repeat(20) });
      expect(result.username).toBe('a'.repeat(20));
    });

    it('accepts letters, numbers, and underscores', async () => {
      const result = await valid({ username: 'user_42' });
      expect(result.username).toBe('user_42');
    });
  });

  // -------------------------------------------------------------------------
  // Missing / empty / whitespace-only username
  // -------------------------------------------------------------------------

  describe('missing or empty username', () => {
    it('rejects an empty body {}', async () => {
      await invalid({});
    });

    it('rejects empty string ""', async () => {
      await invalid({ username: '' });
    });

    it('rejects whitespace-only "   "', async () => {
      await invalid({ username: '   ' });
    });

    it('rejects null', async () => {
      await invalid({ username: null });
    });

    it('rejects undefined username', async () => {
      await invalid({ username: undefined });
    });
  });

  // -------------------------------------------------------------------------
  // Length violations
  // -------------------------------------------------------------------------

  describe('length validation', () => {
    it('rejects 2 characters (too short)', async () => {
      await invalid({ username: 'ab' });
    });

    it('rejects 21 characters (too long)', async () => {
      await invalid({ username: 'a'.repeat(21) });
    });
  });

  // -------------------------------------------------------------------------
  // Pattern violations
  // -------------------------------------------------------------------------

  describe('invalid characters', () => {
    it('rejects a space inside the username "hello world"', async () => {
      await invalid({ username: 'hello world' });
    });

    it('rejects punctuation "hello-world"', async () => {
      await invalid({ username: 'hello-world' });
    });

    it('rejects punctuation "hello.world"', async () => {
      await invalid({ username: 'hello.world' });
    });

    it('rejects punctuation "hello@world"', async () => {
      await invalid({ username: 'hello@world' });
    });
  });

  // -------------------------------------------------------------------------
  // Invalid types
  // -------------------------------------------------------------------------

  describe('invalid types', () => {
    it('rejects a number', async () => {
      await invalid({ username: 42 });
    });

    it('rejects a boolean', async () => {
      await invalid({ username: true });
    });

    it('rejects an array', async () => {
      await invalid({ username: ['oualid'] });
    });

    it('rejects an object', async () => {
      await invalid({ username: { value: 'oualid' } });
    });
  });

  // -------------------------------------------------------------------------
  // Unexpected / forbidden fields
  // -------------------------------------------------------------------------

  describe('forbidden extra fields', () => {
    it('rejects valid username + extra field "id"', async () => {
      await invalid({ username: 'oualid', id: 1 });
    });

    it('rejects valid username + extra field "email"', async () => {
      await invalid({ username: 'oualid', email: 'x@x.com' });
    });

    it('rejects valid username + extra field "password"', async () => {
      await invalid({ username: 'oualid', password: 'Secret123' });
    });

    it('rejects valid username + extra field "passwordHash"', async () => {
      await invalid({ username: 'oualid', passwordHash: 'hash' });
    });

    it('rejects valid username + extra field "userId"', async () => {
      await invalid({ username: 'oualid', userId: 5 });
    });

    it('rejects valid username + extra field "role"', async () => {
      await invalid({ username: 'oualid', role: 'admin' });
    });
  });
});
