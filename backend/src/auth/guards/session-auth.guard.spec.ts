import { describe, it, expect, beforeEach } from 'vitest';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { SessionAuthGuard } from './session-auth.guard.js';

describe('SessionAuthGuard', () => {
  let guard: SessionAuthGuard;

  beforeEach(() => {
    guard = new SessionAuthGuard();
  });

  const createMockContext = (req: Partial<Request>): ExecutionContext =>
    ({
      switchToHttp: () => ({
        getRequest: () => req as Request,
      }),
    }) as unknown as ExecutionContext;

  it('allows access and returns true when session userId is 42', () => {
    const context = createMockContext({
      session: {
        userId: 42,
      } as unknown as Request['session'],
    });

    const result = guard.canActivate(context);

    expect(result).toBe(true);
  });

  it('throws UnauthorizedException (401) when session is missing', () => {
    const context = createMockContext({});

    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
    expect(() => guard.canActivate(context)).toThrow('Authentication required');

    try {
      guard.canActivate(context);
    } catch (error) {
      expect(error).toBeInstanceOf(UnauthorizedException);
      expect((error as UnauthorizedException).getStatus()).toBe(401);
    }
  });

  it('throws UnauthorizedException (401) when session userId is missing', () => {
    const context = createMockContext({
      session: {
        userId: undefined,
      } as unknown as Request['session'],
    });

    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
    expect(() => guard.canActivate(context)).toThrow('Authentication required');

    try {
      guard.canActivate(context);
    } catch (error) {
      expect(error).toBeInstanceOf(UnauthorizedException);
      expect((error as UnauthorizedException).getStatus()).toBe(401);
    }
  });

  it.each([
    ['string "42"', '42'],
    ['null', null],
    ['zero (0)', 0],
    ['negative integer (-1)', -1],
    ['negative integer (-42)', -42],
    ['fraction/decimal (42.5)', 42.5],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['-Infinity', Number.NEGATIVE_INFINITY],
  ])('throws UnauthorizedException (401) when userId is %s', (_, invalidId) => {
    const context = createMockContext({
      session: {
        userId: invalidId,
      } as unknown as Request['session'],
    });

    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
    expect(() => guard.canActivate(context)).toThrow('Authentication required');

    try {
      guard.canActivate(context);
    } catch (error) {
      expect(error).toBeInstanceOf(UnauthorizedException);
      expect((error as UnauthorizedException).getStatus()).toBe(401);
    }
  });

  it('does not grant access when userId is supplied in body, query, or headers without a valid session', () => {
    const context = createMockContext({
      body: { userId: 42 },
      query: { userId: '42' },
      headers: { 'x-user-id': '42', authorization: 'Bearer 42' },
      session: undefined,
    });

    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
    expect(() => guard.canActivate(context)).toThrow('Authentication required');

    try {
      guard.canActivate(context);
    } catch (error) {
      expect(error).toBeInstanceOf(UnauthorizedException);
      expect((error as UnauthorizedException).getStatus()).toBe(401);
    }
  });

  it('does not grant access when userId is supplied in body, query, or headers with an invalid session userId', () => {
    const context = createMockContext({
      body: { userId: 42 },
      query: { userId: '42' },
      headers: { 'x-user-id': '42' },
      session: {
        userId: undefined,
      } as unknown as Request['session'],
    });

    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
    expect(() => guard.canActivate(context)).toThrow('Authentication required');

    try {
      guard.canActivate(context);
    } catch (error) {
      expect(error).toBeInstanceOf(UnauthorizedException);
      expect((error as UnauthorizedException).getStatus()).toBe(401);
    }
  });
});
