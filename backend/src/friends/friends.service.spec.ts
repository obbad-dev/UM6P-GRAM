import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  BadRequestException,
  HttpException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { FriendsService } from './friends.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

type HttpExceptionConstructor<T extends HttpException> = new (
  ...args: any[]
) => T;

async function expectHttpError<T extends HttpException>(
  promise: Promise<unknown>,
  ExceptionClass: HttpExceptionConstructor<T>,
  status: number,
  message?: string,
): Promise<void> {
  try {
    await promise;
    expect.fail(`Should have thrown ${ExceptionClass.name}`);
  } catch (err) {
    expect(err).toBeInstanceOf(ExceptionClass);
    expect((err as T).getStatus()).toBe(status);
    if (message !== undefined) {
      expect((err as T).message).toBe(message);
    }
  }
}

describe('FriendsService', () => {
  let friendsService: FriendsService;
  let fakePrisma: {
    user: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    friend: {
      createMany: ReturnType<typeof vi.fn>;
      deleteMany: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(() => {
    fakePrisma = {
      user: {
        findUnique: vi.fn(),
      },
      friend: {
        createMany: vi.fn(),
        deleteMany: vi.fn(),
        findMany: vi.fn(),
      },
    };

    friendsService = new FriendsService(fakePrisma as unknown as PrismaService);
  });

  const invalidIdCases: Array<[string, unknown]> = [
    ['zero (0)', 0],
    ['negative integer (-1)', -1],
    ['negative min int (-2147483648)', -2_147_483_648],
    ['above 32-bit int max (2147483648)', 2_147_483_648],
    ['Number.MAX_SAFE_INTEGER', Number.MAX_SAFE_INTEGER],
    ['fraction (42.5)', 42.5],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['-Infinity', Number.NEGATIVE_INFINITY],
    ['string "42"', '42'],
    ['null', null],
    ['undefined', undefined],
  ];

  describe('addFriend', () => {
    it('adds A -> B with skipDuplicates: true and resolves with no data', async () => {
      fakePrisma.user.findUnique
        .mockResolvedValueOnce({ id: 1 })
        .mockResolvedValueOnce({ id: 2 });
      fakePrisma.friend.createMany.mockResolvedValue({ count: 1 });

      const result = await friendsService.addFriend(1, 2);

      expect(result).toBeUndefined();
      expect(fakePrisma.user.findUnique).toHaveBeenNthCalledWith(1, {
        where: { id: 1 },
        select: { id: true },
      });
      expect(fakePrisma.user.findUnique).toHaveBeenNthCalledWith(2, {
        where: { id: 2 },
        select: { id: true },
      });
      expect(fakePrisma.friend.createMany).toHaveBeenCalledTimes(1);
      expect(fakePrisma.friend.createMany).toHaveBeenCalledWith({
        data: [{ userId: 1, friendId: 2 }],
        skipDuplicates: true,
      });
    });

    it('accepts boundary valid integer IDs (1 and 2147483647)', async () => {
      fakePrisma.user.findUnique
        .mockResolvedValueOnce({ id: 1 })
        .mockResolvedValueOnce({ id: 2_147_483_647 });
      fakePrisma.friend.createMany.mockResolvedValue({ count: 1 });

      await expect(
        friendsService.addFriend(1, 2_147_483_647),
      ).resolves.toBeUndefined();

      expect(fakePrisma.friend.createMany).toHaveBeenCalledWith({
        data: [{ userId: 1, friendId: 2_147_483_647 }],
        skipDuplicates: true,
      });
    });

    it('succeeds without returning data when entry already exists (count: 0)', async () => {
      fakePrisma.user.findUnique
        .mockResolvedValueOnce({ id: 10 })
        .mockResolvedValueOnce({ id: 20 });
      fakePrisma.friend.createMany.mockResolvedValue({ count: 0 });

      const result = await friendsService.addFriend(10, 20);

      expect(result).toBeUndefined();
      expect(fakePrisma.friend.createMany).toHaveBeenCalledTimes(1);
    });

    it.each(invalidIdCases)(
      'rejects invalid caller ID (%s) with 401 before any database call',
      async (_, invalidCallerId) => {
        await expectHttpError(
          friendsService.addFriend(invalidCallerId as number | undefined, 2),
          UnauthorizedException,
          401,
          'Authentication required',
        );

        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.friend.createMany).not.toHaveBeenCalled();
      },
    );

    it.each(invalidIdCases)(
      'rejects invalid target ID (%s) with 400 before any database call',
      async (_, invalidFriendId) => {
        await expectHttpError(
          friendsService.addFriend(1, invalidFriendId as number),
          BadRequestException,
          400,
        );

        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.friend.createMany).not.toHaveBeenCalled();
      },
    );

    it('prioritizes 401 over 400 when caller ID is invalid and matches target ID', async () => {
      await expectHttpError(
        friendsService.addFriend(0, 0),
        UnauthorizedException,
        401,
        'Authentication required',
      );

      expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
      expect(fakePrisma.friend.createMany).not.toHaveBeenCalled();
    });

    it('rejects adding yourself with 400 before any database call', async () => {
      await expectHttpError(
        friendsService.addFriend(42, 42),
        BadRequestException,
        400,
      );

      expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
      expect(fakePrisma.friend.createMany).not.toHaveBeenCalled();
    });

    it('throws 401 without inserting when caller does not exist in database', async () => {
      fakePrisma.user.findUnique.mockResolvedValueOnce(null);

      await expectHttpError(
        friendsService.addFriend(1, 2),
        UnauthorizedException,
        401,
        'Authentication required',
      );

      expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(1);
      expect(fakePrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        select: { id: true },
      });
      expect(fakePrisma.friend.createMany).not.toHaveBeenCalled();
    });

    it('throws 404 without inserting when target user does not exist in database', async () => {
      fakePrisma.user.findUnique
        .mockResolvedValueOnce({ id: 1 })
        .mockResolvedValueOnce(null);

      await expectHttpError(
        friendsService.addFriend(1, 999),
        NotFoundException,
        404,
        'User not found',
      );

      expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(2);
      expect(fakePrisma.friend.createMany).not.toHaveBeenCalled();
    });

    it('throws 401 when insertion fails with P2003 and caller disappeared on recheck', async () => {
      fakePrisma.user.findUnique
        .mockResolvedValueOnce({ id: 1 })
        .mockResolvedValueOnce({ id: 2 })
        .mockResolvedValueOnce(null);
      fakePrisma.friend.createMany.mockRejectedValue({ code: 'P2003' });

      await expectHttpError(
        friendsService.addFriend(1, 2),
        UnauthorizedException,
        401,
        'Authentication required',
      );

      expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(3);
      expect(fakePrisma.user.findUnique).toHaveBeenNthCalledWith(3, {
        where: { id: 1 },
        select: { id: true },
      });
    });

    it('throws 404 when insertion fails with P2003 and caller still exists', async () => {
      fakePrisma.user.findUnique
        .mockResolvedValueOnce({ id: 1 })
        .mockResolvedValueOnce({ id: 2 })
        .mockResolvedValueOnce({ id: 1 });
      fakePrisma.friend.createMany.mockRejectedValue({ code: 'P2003' });

      await expectHttpError(
        friendsService.addFriend(1, 2),
        NotFoundException,
        404,
        'User not found',
      );

      expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(3);
      expect(fakePrisma.user.findUnique).toHaveBeenNthCalledWith(3, {
        where: { id: 1 },
        select: { id: true },
      });
    });

    it('propagates unexpected errors from user lookup unchanged', async () => {
      const dbError = new Error('Connection terminated unexpectedly');
      fakePrisma.user.findUnique.mockRejectedValueOnce(dbError);

      await expect(friendsService.addFriend(1, 2)).rejects.toBe(dbError);
      expect(fakePrisma.friend.createMany).not.toHaveBeenCalled();
    });

    it('propagates unexpected non-P2003 errors from insertion unchanged', async () => {
      const dbError = new Error('Deadlock detected');
      fakePrisma.user.findUnique
        .mockResolvedValueOnce({ id: 1 })
        .mockResolvedValueOnce({ id: 2 });
      fakePrisma.friend.createMany.mockRejectedValue(dbError);

      await expect(friendsService.addFriend(1, 2)).rejects.toBe(dbError);
      expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(2);
    });

    it('propagates other Prisma error codes from insertion unchanged', async () => {
      const prismaError = { code: 'P2025' };
      fakePrisma.user.findUnique
        .mockResolvedValueOnce({ id: 1 })
        .mockResolvedValueOnce({ id: 2 });
      fakePrisma.friend.createMany.mockRejectedValue(prismaError);

      await expect(friendsService.addFriend(1, 2)).rejects.toBe(prismaError);
      expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(2);
    });

    it('propagates unexpected errors during P2003 caller recheck unchanged', async () => {
      const recheckError = new Error('Socket closed during recheck');
      fakePrisma.user.findUnique
        .mockResolvedValueOnce({ id: 1 })
        .mockResolvedValueOnce({ id: 2 })
        .mockRejectedValueOnce(recheckError);
      fakePrisma.friend.createMany.mockRejectedValue({ code: 'P2003' });

      await expect(friendsService.addFriend(1, 2)).rejects.toBe(recheckError);
    });
  });

  describe('removeFriend', () => {
    it.each([1, 0])(
      'deletes using exact caller/friend filter and resolves to undefined for count %i',
      async (count) => {
        fakePrisma.user.findUnique.mockResolvedValueOnce({ id: 1 });
        fakePrisma.friend.deleteMany.mockResolvedValue({ count });

        const result = await friendsService.removeFriend(1, 2);

        expect(result).toBeUndefined();
        expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(1);
        expect(fakePrisma.user.findUnique).toHaveBeenCalledWith({
          where: { id: 1 },
          select: { id: true },
        });
        expect(fakePrisma.friend.deleteMany).toHaveBeenCalledTimes(1);
        expect(fakePrisma.friend.deleteMany).toHaveBeenCalledWith({
          where: { userId: 1, friendId: 2 },
        });
      },
    );

    it('accepts boundary valid integer IDs (1 and 2147483647)', async () => {
      fakePrisma.user.findUnique.mockResolvedValueOnce({ id: 1 });
      fakePrisma.friend.deleteMany.mockResolvedValue({ count: 1 });

      await expect(
        friendsService.removeFriend(1, 2_147_483_647),
      ).resolves.toBeUndefined();

      expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(1);
      expect(fakePrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        select: { id: true },
      });
      expect(fakePrisma.friend.deleteMany).toHaveBeenCalledWith({
        where: { userId: 1, friendId: 2_147_483_647 },
      });
    });

    it.each(invalidIdCases)(
      'rejects invalid caller ID (%s) with 401 before any database call',
      async (_, invalidCallerId) => {
        await expectHttpError(
          friendsService.removeFriend(
            invalidCallerId as number | undefined,
            2,
          ),
          UnauthorizedException,
          401,
          'Authentication required',
        );

        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.friend.deleteMany).not.toHaveBeenCalled();
      },
    );

    it.each(invalidIdCases)(
      'rejects invalid target ID (%s) with 400 before any database call',
      async (_, invalidFriendId) => {
        await expectHttpError(
          friendsService.removeFriend(1, invalidFriendId as number),
          BadRequestException,
          400,
        );

        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.friend.deleteMany).not.toHaveBeenCalled();
      },
    );

    it('prioritizes 401 over 400 when caller ID is invalid and matches target ID', async () => {
      await expectHttpError(
        friendsService.removeFriend(0, 0),
        UnauthorizedException,
        401,
        'Authentication required',
      );

      expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
      expect(fakePrisma.friend.deleteMany).not.toHaveBeenCalled();
    });

    it('rejects removing yourself with 400 before any database call', async () => {
      await expectHttpError(
        friendsService.removeFriend(42, 42),
        BadRequestException,
        400,
      );

      expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
      expect(fakePrisma.friend.deleteMany).not.toHaveBeenCalled();
    });

    it('throws 401 without deleting when caller does not exist in database', async () => {
      fakePrisma.user.findUnique.mockResolvedValueOnce(null);

      await expectHttpError(
        friendsService.removeFriend(1, 2),
        UnauthorizedException,
        401,
        'Authentication required',
      );

      expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(1);
      expect(fakePrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        select: { id: true },
      });
      expect(fakePrisma.friend.deleteMany).not.toHaveBeenCalled();
    });

    it('resolves to undefined with count 0 without checking target user existence', async () => {
      fakePrisma.user.findUnique.mockResolvedValueOnce({ id: 1 });
      fakePrisma.friend.deleteMany.mockResolvedValue({ count: 0 });

      await expect(friendsService.removeFriend(1, 999)).resolves.toBeUndefined();

      expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(1);
      expect(fakePrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        select: { id: true },
      });
      expect(fakePrisma.friend.deleteMany).toHaveBeenCalledTimes(1);
      expect(fakePrisma.friend.deleteMany).toHaveBeenCalledWith({
        where: { userId: 1, friendId: 999 },
      });
    });

    it('preserves unexpected database errors from caller lookup unchanged', async () => {
      const dbError = new Error('Connection terminated unexpectedly');
      fakePrisma.user.findUnique.mockRejectedValueOnce(dbError);

      await expect(friendsService.removeFriend(1, 2)).rejects.toBe(dbError);
      expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(1);
      expect(fakePrisma.friend.deleteMany).not.toHaveBeenCalled();
    });

    it('preserves unexpected database errors from deleteMany unchanged', async () => {
      const dbError = new Error('Deadlock detected');
      fakePrisma.user.findUnique.mockResolvedValueOnce({ id: 1 });
      fakePrisma.friend.deleteMany.mockRejectedValue(dbError);

      await expect(friendsService.removeFriend(1, 2)).rejects.toBe(dbError);
      expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(1);
    });

    it('preserves Prisma error objects from deleteMany unchanged', async () => {
      const prismaError = { code: 'P1001' };
      fakePrisma.user.findUnique.mockResolvedValueOnce({ id: 1 });
      fakePrisma.friend.deleteMany.mockRejectedValue(prismaError);

      await expect(friendsService.removeFriend(1, 2)).rejects.toBe(prismaError);
      expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(1);
    });
  });

  describe('listFriends', () => {
    const makeFriendRows = (count: number, startFriendRowId = 101) =>
      Array.from({ length: count }, (_, idx) => {
        const friendRowId = startFriendRowId + idx;
        const userId = 1000 + idx;
        return {
          id: friendRowId,
          friend: {
            id: userId,
            username: `user_${userId}`,
            createdAt: new Date(
              Date.UTC(2026, 10, 1, 0, idx, 0),
            ),
          },
        };
      });

    const invalidAfterIdCases = invalidIdCases.filter(
      ([label]) => label !== 'undefined',
    );

    it.each(invalidIdCases)(
      'rejects invalid caller ID (%s) with 401 before any database call',
      async (_, invalidCallerId) => {
        await expectHttpError(
          friendsService.listFriends(invalidCallerId as number | undefined),
          UnauthorizedException,
          401,
          'Authentication required',
        );

        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.friend.findMany).not.toHaveBeenCalled();
      },
    );

    it.each(invalidAfterIdCases)(
      'rejects invalid afterId (%s) with 400 before any database call',
      async (_, invalidAfterId) => {
        await expectHttpError(
          friendsService.listFriends(1, invalidAfterId as number),
          BadRequestException,
          400,
        );

        expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
        expect(fakePrisma.friend.findMany).not.toHaveBeenCalled();
      },
    );

    it('prioritizes 401 over 400 when caller ID and afterId are both invalid', async () => {
      await expectHttpError(
        friendsService.listFriends(0, 0),
        UnauthorizedException,
        401,
        'Authentication required',
      );

      expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
      expect(fakePrisma.friend.findMany).not.toHaveBeenCalled();
    });

    it('throws 401 without querying friends when caller does not exist in database', async () => {
      fakePrisma.user.findUnique.mockResolvedValueOnce(null);

      await expectHttpError(
        friendsService.listFriends(1),
        UnauthorizedException,
        401,
        'Authentication required',
      );

      expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(1);
      expect(fakePrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        select: { id: true },
      });
      expect(fakePrisma.friend.findMany).not.toHaveBeenCalled();
    });

    it('returns empty items and null nextCursor when caller has no friends', async () => {
      fakePrisma.user.findUnique.mockResolvedValueOnce({ id: 1 });
      fakePrisma.friend.findMany.mockResolvedValue([]);

      const result = await friendsService.listFriends(1);

      expect(result).toEqual({ items: [], nextCursor: null });
    });

    it('queries with exact owner filter, ascending Friend ID order, take 21, and safe user profile selection', async () => {
      const rows = makeFriendRows(2, 15);
      fakePrisma.user.findUnique.mockResolvedValueOnce({ id: 42 });
      fakePrisma.friend.findMany.mockResolvedValue(rows);

      const result = await friendsService.listFriends(42);

      expect(fakePrisma.friend.findMany).toHaveBeenCalledTimes(1);
      expect(fakePrisma.friend.findMany).toHaveBeenCalledWith({
        where: { userId: 42 },
        orderBy: { id: 'asc' },
        take: 21,
        select: {
          id: true,
          friend: {
            select: {
              id: true,
              username: true,
              createdAt: true,
            },
          },
        },
      });
      expect(result).toEqual({
        items: rows.map((row) => row.friend),
        nextCursor: null,
      });
      expect(Object.keys(result.items[0]).sort()).toEqual([
        'createdAt',
        'id',
        'username',
      ]);
    });

    it.each([1, 50, 2_147_483_647])(
      'applies id > afterId filter when valid afterId (%i) is provided',
      async (afterId) => {
        const rows = makeFriendRows(1, afterId + 1);
        fakePrisma.user.findUnique.mockResolvedValueOnce({ id: 7 });
        fakePrisma.friend.findMany.mockResolvedValue(rows);

        const result = await friendsService.listFriends(7, afterId);

        expect(fakePrisma.friend.findMany).toHaveBeenCalledWith({
          where: { userId: 7, id: { gt: afterId } },
          orderBy: { id: 'asc' },
          take: 21,
          select: {
            id: true,
            friend: {
              select: {
                id: true,
                username: true,
                createdAt: true,
              },
            },
          },
        });
        expect(result).toEqual({
          items: [rows[0].friend],
          nextCursor: null,
        });
      },
    );

    it('returns all 20 items and null nextCursor when exactly 20 rows are fetched', async () => {
      const rows = makeFriendRows(20, 101);
      fakePrisma.user.findUnique.mockResolvedValueOnce({ id: 1 });
      fakePrisma.friend.findMany.mockResolvedValue(rows);

      const result = await friendsService.listFriends(1);

      expect(result.items).toHaveLength(20);
      expect(result.items).toEqual(rows.map((row) => row.friend));
      expect(result.nextCursor).toBeNull();
    });

    it('returns first 20 items and last returned Friend row ID as nextCursor when 21 rows are fetched', async () => {
      const rows = makeFriendRows(21, 101);
      fakePrisma.user.findUnique.mockResolvedValueOnce({ id: 1 });
      fakePrisma.friend.findMany.mockResolvedValue(rows);

      const result = await friendsService.listFriends(1, 50);

      expect(result.items).toHaveLength(20);
      expect(result.items).toEqual(rows.slice(0, 20).map((row) => row.friend));
      // Friend row IDs are 101..121; 20th returned entry has Friend row ID 120 (distinct from user.id 1019).
      expect(result.nextCursor).toBe(120);
    });

    it('preserves unexpected database errors from caller lookup unchanged', async () => {
      const dbError = new Error('Connection terminated unexpectedly');
      fakePrisma.user.findUnique.mockRejectedValueOnce(dbError);

      await expect(friendsService.listFriends(1)).rejects.toBe(dbError);
      expect(fakePrisma.friend.findMany).not.toHaveBeenCalled();
    });

    it('preserves unexpected database errors from findMany unchanged', async () => {
      const dbError = new Error('Query timeout');
      fakePrisma.user.findUnique.mockResolvedValueOnce({ id: 1 });
      fakePrisma.friend.findMany.mockRejectedValue(dbError);

      await expect(friendsService.listFriends(1)).rejects.toBe(dbError);
    });

    it('preserves Prisma error objects from findMany unchanged', async () => {
      const prismaError = { code: 'P1001' };
      fakePrisma.user.findUnique.mockResolvedValueOnce({ id: 1 });
      fakePrisma.friend.findMany.mockRejectedValue(prismaError);

      await expect(friendsService.listFriends(1, 5)).rejects.toBe(prismaError);
    });
  });
});
