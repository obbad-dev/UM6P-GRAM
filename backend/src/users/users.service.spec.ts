import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

describe('UsersService', () => {
  let usersService: UsersService;
  let fakePrisma: {
    user: {
      findUnique: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
  };

  const mockProfile = {
    id: 42,
    username: 'oualid_dev',
    createdAt: new Date('2026-11-20T00:00:00.000Z'),
  };

  beforeEach(() => {
    fakePrisma = {
      user: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
    };

    usersService = new UsersService(fakePrisma as unknown as PrismaService);
  });

  it('returns the public profile with only id, username, and createdAt for an existing user', async () => {
    fakePrisma.user.findUnique.mockResolvedValue(mockProfile);

    const result = await usersService.getProfile(42);

    expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(1);
    expect(fakePrisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 42 },
      select: {
        id: true,
        username: true,
        createdAt: true,
      },
    });
    expect(result).toEqual(mockProfile);
    expect(Object.keys(result).sort()).toEqual(['createdAt', 'id', 'username']);
    expect(result).not.toHaveProperty('email');
    expect(result).not.toHaveProperty('passwordHash');
  });

  it.each([1, 2_147_483_647])(
    'accepts boundary valid integer ID %i',
    async (validId) => {
      const boundaryProfile = { ...mockProfile, id: validId };
      fakePrisma.user.findUnique.mockResolvedValue(boundaryProfile);

      const result = await usersService.getProfile(validId);

      expect(fakePrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: validId },
        select: {
          id: true,
          username: true,
          createdAt: true,
        },
      });
      expect(result).toEqual(boundaryProfile);
    },
  );

  it('throws 404 NotFoundException when the user does not exist', async () => {
    fakePrisma.user.findUnique.mockResolvedValue(null);

    try {
      await usersService.getProfile(42);
      expect.fail('Should have thrown NotFoundException');
    } catch (err) {
      expect(err).toBeInstanceOf(NotFoundException);
      expect((err as NotFoundException).getStatus()).toBe(404);
      expect((err as NotFoundException).message).toBe('User not found');
    }

    expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['zero (0)', 0],
    ['negative integer (-1)', -1],
    ['negative min int (-2147483648)', -2_147_483_648],
    ['above 32-bit int max (2147483648)', 2_147_483_648],
    ['Number.MAX_SAFE_INTEGER', Number.MAX_SAFE_INTEGER],
    ['fraction (42.5)', 42.5],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['-Infinity', Number.NEGATIVE_INFINITY],
    ['string "42"', '42' as unknown as number],
    ['null', null as unknown as number],
    ['undefined', undefined as unknown as number],
  ])(
    'throws 400 BadRequestException without querying Prisma when ID is %s',
    async (_, invalidId) => {
      try {
        await usersService.getProfile(invalidId);
        expect.fail('Should have thrown BadRequestException');
      } catch (err) {
        expect(err).toBeInstanceOf(BadRequestException);
        expect((err as BadRequestException).getStatus()).toBe(400);
      }

      expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
    },
  );

  it('lets unexpected database errors propagate unchanged', async () => {
    const dbError = new Error('Connection terminated unexpectedly');
    fakePrisma.user.findUnique.mockRejectedValue(dbError);

    await expect(usersService.getProfile(42)).rejects.toBe(dbError);
  });

  it('updates only the username for the supplied caller ID and returns the selected profile', async () => {
    fakePrisma.user.update.mockResolvedValue(mockProfile);
    const dto = Object.assign(new UpdateProfileDto(), {
      username: 'new_username',
      id: 99,
      email: 'attacker@example.com',
      passwordHash: 'untrusted',
    });

    const result = await usersService.updateProfile(42, dto);

    expect(fakePrisma.user.update).toHaveBeenCalledTimes(1);
    expect(fakePrisma.user.update).toHaveBeenCalledWith({
      where: { id: 42 },
      data: { username: 'new_username' },
      select: {
        id: true,
        username: true,
        createdAt: true,
      },
    });
    expect(result).toEqual(mockProfile);
  });

  it.each([
    ['missing', undefined],
    ['zero', 0],
    ['negative', -1],
    ['above signed 32-bit max', 2_147_483_648],
    ['fractional', 42.5],
    ['NaN', Number.NaN],
    ['infinity', Number.POSITIVE_INFINITY],
    ['string', '42' as unknown as number],
    ['null', null as unknown as number],
  ])(
    'rejects %s caller identity with 401 before querying Prisma',
    async (_, invalidId) => {
      await expect(
        usersService.updateProfile(
          invalidId,
          Object.assign(new UpdateProfileDto(), { username: 'valid_name' }),
        ),
      ).rejects.toMatchObject({
        status: 401,
        message: 'Authentication required',
      });

      expect(fakePrisma.user.update).not.toHaveBeenCalled();
      expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
    },
  );

  it('maps duplicate username errors to 409', async () => {
    fakePrisma.user.update.mockRejectedValue({ code: 'P2002' });

    await expect(
      usersService.updateProfile(
        42,
        Object.assign(new UpdateProfileDto(), { username: 'taken_name' }),
      ),
    ).rejects.toMatchObject({
      status: 409,
      message: 'Username is already in use',
    });
  });

  it('maps missing account errors to 401', async () => {
    fakePrisma.user.update.mockRejectedValue({ code: 'P2025' });

    await expect(
      usersService.updateProfile(
        42,
        Object.assign(new UpdateProfileDto(), { username: 'valid_name' }),
      ),
    ).rejects.toMatchObject({
      status: 401,
      message: 'Authentication required',
    });
  });

  it('rethrows other update errors unchanged', async () => {
    const dbError = new Error('Connection terminated unexpectedly');
    fakePrisma.user.update.mockRejectedValue(dbError);

    await expect(
      usersService.updateProfile(
        42,
        Object.assign(new UpdateProfileDto(), { username: 'valid_name' }),
      ),
    ).rejects.toBe(dbError);
  });
});
