import { describe, it, expect } from 'vitest';
import { type ArgumentMetadata, ValidationPipe } from '@nestjs/common';
import { ListPostsQueryDto } from './list-posts-query.dto.js';

const pipe = new ValidationPipe({
  transform: true,
  whitelist: true,
  forbidNonWhitelisted: true,
});

const META: ArgumentMetadata = {
  type: 'query',
  metatype: ListPostsQueryDto,
  data: '',
};

async function valid(query: unknown): Promise<ListPostsQueryDto> {
  return pipe.transform(query, META) as Promise<ListPostsQueryDto>;
}

async function invalid(query: unknown): Promise<void> {
  await expect(pipe.transform(query, META)).rejects.toMatchObject({
    status: 400,
  });
}

describe('ListPostsQueryDto', () => {
  it('keeps beforeId undefined when query is empty {}', async () => {
    const result = await valid({});

    expect(result).toBeInstanceOf(ListPostsQueryDto);
    expect(result.beforeId).toBeUndefined();
  });

  it('keeps beforeId undefined when beforeId is explicitly undefined', async () => {
    const result = await valid({ beforeId: undefined });

    expect(result.beforeId).toBeUndefined();
  });

  it.each([
    ['"1"', '1', 1],
    ['"42"', '42', 42],
    ['"2147483647"', '2147483647', 2_147_483_647],
    ['number 42', 42, 42],
  ])(
    'accepts valid cursor %s and converts it to number %i',
    async (_, rawBeforeId, expectedNumber) => {
      const result = await valid({ beforeId: rawBeforeId });

      expect(typeof result.beforeId).toBe('number');
      expect(result.beforeId).toBe(expectedNumber);
    },
  );

  it.each([
    ['empty string ""', ''],
    ['whitespace only "   "', '   '],
    ['leading space " 42"', ' 42'],
    ['trailing space "42 "', '42 '],
    ['decimal string "1.5"', '1.5'],
    ['decimal number 1.5', 1.5],
    ['zero string "0"', '0'],
    ['zero number 0', 0],
    ['negative string "-1"', '-1'],
    ['negative number -1', -1],
    ['plus sign "+1"', '+1'],
    ['above INT_MAX "2147483648"', '2147483648'],
    ['number above INT_MAX 2147483648', 2_147_483_648],
    ['scientific notation "1e2"', '1e2'],
    ['scientific notation "1E5"', '1E5'],
    ['hexadecimal "0x10"', '0x10'],
    ['alphabetic string "abc"', 'abc'],
    ['alphanumeric string "42abc"', '42abc'],
    ['single-item array ["42"]', ['42']],
    ['multi-item array ["42", "41"]', ['42', '41']],
    ['object { value: "42" }', { value: '42' }],
    ['empty object {}', {}],
    ['boolean true', true],
    ['null', null],
  ])('rejects invalid beforeId (%s) with 400', async (_, badBeforeId) => {
    await invalid({ beforeId: badBeforeId });
  });

  it.each([
    ['callerId alongside valid beforeId', { beforeId: '42', callerId: 1 }],
    ['callerId alone', { callerId: 1 }],
    ['limit alongside valid beforeId', { beforeId: '42', limit: 20 }],
    ['unexpected field alone', { limit: 20 }],
  ])('rejects unexpected query fields (%s) with 400', async (_, badQuery) => {
    await invalid(badQuery);
  });
});
