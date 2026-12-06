import 'reflect-metadata';
import { describe, it, expect } from 'vitest';
import { type ArgumentMetadata, ValidationPipe } from '@nestjs/common';
import { MAX_POST_CONTENT_LENGTH } from './create-post.dto.js';
import { UpdatePostDto } from './update-post.dto.js';

const pipe = new ValidationPipe({
  transform: true,
  whitelist: true,
  forbidNonWhitelisted: true,
});

const META: ArgumentMetadata = {
  type: 'body',
  metatype: UpdatePostDto,
  data: '',
};

async function valid(body: unknown): Promise<UpdatePostDto> {
  return pipe.transform(body, META) as Promise<UpdatePostDto>;
}

async function invalid(body: unknown): Promise<void> {
  await expect(pipe.transform(body, META)).rejects.toMatchObject({
    status: 400,
  });
}

describe('UpdatePostDto', () => {
  describe('required content and null handling', () => {
    it('rejects empty body {} with 400 because content is required', async () => {
      await invalid({});
    });

    it('rejects explicit undefined content with 400', async () => {
      await invalid({ content: undefined });
    });

    it('accepts { content: null }', async () => {
      const result = await valid({ content: null });

      expect(result).toBeInstanceOf(UpdatePostDto);
      expect(result.content).toBeNull();
    });
  });

  describe('string normalization', () => {
    it('trims leading and trailing whitespace', async () => {
      const result = await valid({ content: '  Hello  ' });

      expect(result.content).toBe('Hello');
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
      ['file', { content: 'Valid caption', file: 'photo.png' }],
      ['storageKey', { content: 'Valid caption', storageKey: 'secret.jpg' }],
      ['authorId without content', { authorId: 1 }],
    ])('rejects unexpected field %s with 400', async (_, badBody) => {
      await invalid(badBody);
    });
  });
});
