import { describe, it, expect } from 'vitest';
import { type ArgumentMetadata, ValidationPipe } from '@nestjs/common';
import { ListFriendsQueryDto } from './list-friends-query.dto.js';

const pipe = new ValidationPipe({
  transform: true,
  whitelist: true,
  forbidNonWhitelisted: true,
});

const META: ArgumentMetadata = {
  type: 'query',
  metatype: ListFriendsQueryDto,
  data: '',
};

async function valid(query: unknown): Promise<ListFriendsQueryDto> {
  return pipe.transform(query, META) as Promise<ListFriendsQueryDto>;
}

async function invalid(query: unknown): Promise<void> {
  await expect(pipe.transform(query, META)).rejects.toMatchObject({
    status: 400,
  });
}

describe('ListFriendsQueryDto', () => {
  it('keeps afterId undefined when query is empty {}', async () => {
    const result = await valid({});

    expect(result).toBeInstanceOf(ListFriendsQueryDto);
    expect(result.afterId).toBeUndefined();
  });

  it('keeps afterId undefined when afterId is explicitly undefined', async () => {
    const result = await valid({ afterId: undefined });

    expect(result.afterId).toBeUndefined();
  });

  it.each([
    ['"1"', '1', 1],
    ['"120"', '120', 120],
    ['"2147483647"', '2147483647', 2_147_483_647],
    ['number 42', 42, 42],
  ])(
    'accepts valid cursor %s and converts it to number %i',
    async (_, rawAfterId, expectedNumber) => {
      const result = await valid({ afterId: rawAfterId });

      expect(typeof result.afterId).toBe('number');
      expect(result.afterId).toBe(expectedNumber);
    },
  );

  it.each([
    ['empty string ""', ''],
    ['whitespace only "   "', '   '],
    ['leading space " 12"', ' 12'],
    ['trailing space "12 "', '12 '],
    ['decimal string "12.5"', '12.5'],
    ['decimal number 12.5', 12.5],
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
    ['alphanumeric string "12abc"', '12abc'],
    ['single-item array ["1"]', ['1']],
    ['multi-item array ["1", "2"]', ['1', '2']],
    ['object { value: "1" }', { value: '1' }],
    ['empty object {}', {}],
    ['boolean true', true],
    ['null', null],
  ])('rejects invalid afterId (%s) with 400', async (_, badAfterId) => {
    await invalid({ afterId: badAfterId });
  });

  it.each([
    ['callerId alongside valid afterId', { afterId: '10', callerId: 1 }],
    ['limit alongside valid afterId', { afterId: '10', limit: 20 }],
    ['unexpected field alone', { limit: 20 }],
  ])('rejects unexpected query fields (%s) with 400', async (_, badQuery) => {
    await invalid(badQuery);
  });
});
