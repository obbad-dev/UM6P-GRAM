import { describe, it, expect } from 'vitest';
import { type ArgumentMetadata, ValidationPipe } from '@nestjs/common';
import {
  CreatePostDto,
  MAX_POST_CONTENT_LENGTH,
} from './create-post.dto.js';

const pipe = new ValidationPipe({
  transform: true,
  whitelist: true,
  forbidNonWhitelisted: true,
});

const META: ArgumentMetadata = {
  type: 'body',
  metatype: CreatePostDto,
  data: '',
};

async function valid(body: unknown): Promise<CreatePostDto> {
  return pipe.transform(body, META) as Promise<CreatePostDto>;
}

async function invalid(body: unknown): Promise<void> {
  await expect(pipe.transform(body, META)).rejects.toMatchObject({
    status: 400,
  });
}

describe('CreatePostDto', () => {
  describe('omitted and null content', () => {
    it('keeps content undefined when body is {}', async () => {
      const result = await valid({});

      expect(result).toBeInstanceOf(CreatePostDto);
      expect(result.content).toBeUndefined();
    });

    it('keeps content undefined when content is explicitly undefined', async () => {
      const result = await valid({ content: undefined });

      expect(result.content).toBeUndefined();
    });

    it('keeps content null when content is null', async () => {
      const result = await valid({ content: null });

      expect(result.content).toBeNull();
    });
  });

  describe('string normalization', () => {
    it('trims leading and trailing whitespace', async () => {
      const result = await valid({ content: '  Hello UM6P!  ' });

      expect(result.content).toBe('Hello UM6P!');
    });

    it('trims surrounding newlines and tabs while keeping inner text', async () => {
      const result = await valid({ content: '\n\t  Campus life \r\n ' });

      expect(result.content).toBe('Campus life');
    });

    it.each([
      ['empty string ""', ''],
      ['spaces only "   "', '   '],
      ['tabs and newlines "\\t\\n  "', '\t\n  '],
    ])('converts %s to null', async (_, rawContent) => {
      const result = await valid({ content: rawContent });

      expect(result.content).toBeNull();
    });
  });

  describe('length boundaries', () => {
    it('accepts exactly 2,000 characters', async () => {
      const text = 'a'.repeat(MAX_POST_CONTENT_LENGTH);
      const result = await valid({ content: text });

      expect(result.content).toBe(text);
    });

    it('accepts 2,000 characters after trimming surrounding whitespace', async () => {
      const text = 'a'.repeat(MAX_POST_CONTENT_LENGTH);
      const result = await valid({ content: `  ${text}  ` });

      expect(result.content).toBe(text);
    });

    it('rejects 2,001 characters with 400', async () => {
      await invalid({ content: 'a'.repeat(MAX_POST_CONTENT_LENGTH + 1) });
    });

    it('rejects 2,001 characters after trimming with 400', async () => {
      await invalid({
        content: `  ${'a'.repeat(MAX_POST_CONTENT_LENGTH + 1)}  `,
      });
    });
  });

  describe('invalid types', () => {
    it.each([
      ['positive number 42', 42],
      ['zero 0', 0],
      ['boolean true', true],
      ['boolean false', false],
      ['empty array []', []],
      ['string array ["hello"]', ['hello']],
      ['empty object {}', {}],
      ['object { text: "hello" }', { text: 'hello' }],
    ])('rejects %s with 400', async (_, badContent) => {
      await invalid({ content: badContent });
    });
  });

  describe('forbidden extra fields', () => {
    it.each([
      ['authorId', { content: 'Valid caption', authorId: 1 }],
      ['userId', { content: 'Valid caption', userId: 1 }],
      ['storageKey', { content: 'Valid caption', storageKey: 'secret.jpg' }],
      ['authorId without content', { authorId: 1 }],
    ])('rejects unexpected field %s with 400', async (_, badBody) => {
      await invalid(badBody);
    });
  });
});
