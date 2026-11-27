import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { PasswordHasherService } from './password-hasher.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('AuthService - validateCredentials', () => {
  let authService: AuthService;
  let passwordHasher: PasswordHasherService;
  let fakePrisma: {
    user: {
      findUnique: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
    };
  };

  const mockUser = {
    id: 1,
    username: 'oualid_dev',
    email: 'user@example.com',
    createdAt: new Date('2026-11-20T00:00:00.000Z'),
    passwordHash: 'hashed_password_value',
  };

  beforeEach(async () => {
    passwordHasher = new PasswordHasherService();
    fakePrisma = {
      user: {
        findUnique: vi.fn(),
        create: vi.fn(),
      },
    };

    authService = new AuthService(
      passwordHasher,
      fakePrisma as unknown as PrismaService,
    );

    await authService.onModuleInit();
  });

  it('correct credentials return the four safe fields', async () => {
    fakePrisma.user.findUnique.mockResolvedValue(mockUser);
    vi.spyOn(passwordHasher, 'verify').mockResolvedValue(true);

    const result = await authService.validateCredentials({
      email: 'user@example.com',
      password: 'correct password',
    });

    expect(result).toEqual({
      id: mockUser.id,
      username: mockUser.username,
      email: mockUser.email,
      createdAt: mockUser.createdAt,
    });
  });

  it('the response excludes passwordHash', async () => {
    fakePrisma.user.findUnique.mockResolvedValue(mockUser);
    vi.spyOn(passwordHasher, 'verify').mockResolvedValue(true);

    const result = await authService.validateCredentials({
      email: 'user@example.com',
      password: 'correct password',
    });

    expect(result).not.toHaveProperty('passwordHash');
  });

  it('a wrong password produces 401', async () => {
    fakePrisma.user.findUnique.mockResolvedValue(mockUser);
    vi.spyOn(passwordHasher, 'verify').mockResolvedValue(false);

    try {
      await authService.validateCredentials({
        email: 'user@example.com',
        password: 'wrong password',
      });
      expect.fail('Should have thrown UnauthorizedException');
    } catch (err) {
      expect(err).toBeInstanceOf(UnauthorizedException);
      expect((err as UnauthorizedException).getStatus()).toBe(401);
      expect((err as UnauthorizedException).message).toBe('Invalid email or password');
    }
  });

  it('an unknown email produces the same 401 and message', async () => {
    fakePrisma.user.findUnique.mockResolvedValue(null);
    vi.spyOn(passwordHasher, 'verify').mockResolvedValue(false);

    try {
      await authService.validateCredentials({
        email: 'unknown@example.com',
        password: 'any password',
      });
      expect.fail('Should have thrown UnauthorizedException');
    } catch (err) {
      expect(err).toBeInstanceOf(UnauthorizedException);
      expect((err as UnauthorizedException).getStatus()).toBe(401);
      expect((err as UnauthorizedException).message).toBe('Invalid email or password');
    }
  });

  it('unknown emails still trigger password verification', async () => {
    fakePrisma.user.findUnique.mockResolvedValue(null);
    const verifySpy = vi.spyOn(passwordHasher, 'verify').mockResolvedValue(false);

    await expect(
      authService.validateCredentials({
        email: 'unknown@example.com',
        password: 'any password',
      }),
    ).rejects.toThrow(UnauthorizedException);

    expect(verifySpy).toHaveBeenCalledTimes(1);
    expect(verifySpy).toHaveBeenCalledWith(expect.any(String), 'any password');
  });
});

describe('AuthService - getCurrentUser', () => {
  let authService: AuthService;
  let fakePrisma: {
    user: {
      findUnique: ReturnType<typeof vi.fn>;
    };
  };

  const mockSafeUser = {
    id: 42,
    username: 'oualid_dev',
    email: 'user@example.com',
    createdAt: new Date('2026-11-20T00:00:00.000Z'),
  };

  beforeEach(() => {
    fakePrisma = {
      user: {
        findUnique: vi.fn(),
      },
    };

    authService = new AuthService(
      new PasswordHasherService(),
      fakePrisma as unknown as PrismaService,
    );
  });

  it('looks up the user by session user ID and selects only the four safe fields', async () => {
    fakePrisma.user.findUnique.mockResolvedValue(mockSafeUser);

    const result = await authService.getCurrentUser(42);

    expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(1);
    expect(fakePrisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 42 },
      select: {
        id: true,
        username: true,
        email: true,
        createdAt: true,
      },
    });
    expect(result).toEqual(mockSafeUser);
    expect(result).not.toHaveProperty('passwordHash');
  });

  it.each([
    ['undefined', undefined],
    ['null', null as unknown as number],
    ['string "42"', '42' as unknown as number],
    ['zero (0)', 0],
    ['negative integer (-1)', -1],
    ['fraction (42.5)', 42.5],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['-Infinity', Number.NEGATIVE_INFINITY],
    ['unsafe integer', Number.MAX_SAFE_INTEGER + 1],
  ])(
    'produces 401 without querying Prisma when userId is %s',
    async (_, invalidId) => {
      try {
        await authService.getCurrentUser(invalidId);
        expect.fail('Should have thrown UnauthorizedException');
      } catch (err) {
        expect(err).toBeInstanceOf(UnauthorizedException);
        expect((err as UnauthorizedException).getStatus()).toBe(401);
      }

      expect(fakePrisma.user.findUnique).not.toHaveBeenCalled();
    },
  );

  it('produces 401 when the user no longer exists', async () => {
    fakePrisma.user.findUnique.mockResolvedValue(null);

    try {
      await authService.getCurrentUser(42);
      expect.fail('Should have thrown UnauthorizedException');
    } catch (err) {
      expect(err).toBeInstanceOf(UnauthorizedException);
      expect((err as UnauthorizedException).getStatus()).toBe(401);
    }

    expect(fakePrisma.user.findUnique).toHaveBeenCalledTimes(1);
  });

  it('lets unexpected database errors propagate', async () => {
    const dbError = new Error('Connection terminated unexpectedly');
    fakePrisma.user.findUnique.mockRejectedValue(dbError);

    await expect(authService.getCurrentUser(42)).rejects.toThrow(dbError);
  });
});

