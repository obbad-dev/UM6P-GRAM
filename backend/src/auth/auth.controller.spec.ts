import 'reflect-metadata';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { UnauthorizedException } from '@nestjs/common';
import {
  GUARDS_METADATA,
  HEADERS_METADATA,
  HTTP_CODE_METADATA,
} from '@nestjs/common/constants.js';
import type { Request, Response } from 'express';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { SessionService } from './session.service.js';
import { LoginDto } from './dto/login.dto.js';
import { SessionAuthGuard } from './guards/session-auth.guard.js';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: {
    validateCredentials: ReturnType<typeof vi.fn>;
    register: ReturnType<typeof vi.fn>;
    getCurrentUser: ReturnType<typeof vi.fn>;
  };
  let sessionService: {
    start: ReturnType<typeof vi.fn>;
    end: ReturnType<typeof vi.fn>;
  };

  const mockUser = {
    id: 42,
    username: 'oualid_dev',
    email: 'user@example.com',
    createdAt: new Date('2026-11-20T00:00:00.000Z'),
  };

  const mockLoginDto: LoginDto = {
    email: 'user@example.com',
    password: 'correct horse battery staple',
  };

  const mockReq = {} as Request;

  const getHandlerMetadata = (
    metadataKey: string,
    methodName: keyof AuthController,
  ): unknown => {
    const descriptor = Object.getOwnPropertyDescriptor(
      AuthController.prototype,
      methodName,
    );
    if (!descriptor || typeof descriptor.value !== 'function') {
      throw new Error(`Expected handler method ${String(methodName)}`);
    }
    return Reflect.getMetadata(metadataKey, descriptor.value as object);
  };

  beforeEach(() => {
    authService = {
      validateCredentials: vi.fn(),
      register: vi.fn(),
      getCurrentUser: vi.fn(),
    };
    sessionService = {
      start: vi.fn(),
      end: vi.fn(),
    };

    controller = new AuthController(
      authService as unknown as AuthService,
      sessionService as unknown as SessionService,
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // 1. Success starts the session with the correct request and verified user ID
  it('success starts the session with the correct request and verified user ID', async () => {
    authService.validateCredentials.mockResolvedValue(mockUser);
    sessionService.start.mockResolvedValue(undefined);

    const result = await controller.login(mockLoginDto, mockReq);

    expect(authService.validateCredentials).toHaveBeenCalledWith(mockLoginDto);
    expect(sessionService.start).toHaveBeenCalledWith(mockReq, mockUser.id);
    expect(result).toEqual(mockUser);
  });

  // 2. Invalid credentials reject without starting a session
  it('invalid credentials reject without starting a session', async () => {
    const error = new UnauthorizedException('Invalid email or password');
    authService.validateCredentials.mockRejectedValue(error);

    await expect(controller.login(mockLoginDto, mockReq)).rejects.toThrow(error);

    expect(sessionService.start).not.toHaveBeenCalled();
  });

  // 3. Login stays pending until session saving finishes
  it('login stays pending until session saving finishes', async () => {
    authService.validateCredentials.mockResolvedValue(mockUser);

    let resolveSessionStart!: () => void;
    const delayedSessionPromise = new Promise<void>((resolve) => {
      resolveSessionStart = resolve;
    });
    sessionService.start.mockReturnValue(delayedSessionPromise);

    let loginFinished = false;
    const loginPromise = controller.login(mockLoginDto, mockReq).then((res) => {
      loginFinished = true;
      return res;
    });

    // Small tick to ensure validateCredentials has completed but start is still pending
    await new Promise((r) => setTimeout(r, 10));
    expect(loginFinished).toBe(false);

    // Now finish session saving
    resolveSessionStart();
    const result = await loginPromise;

    expect(loginFinished).toBe(true);
    expect(result).toEqual(mockUser);
  });

  // 4. A session error rejects login instead of returning success
  it('a session error rejects login instead of returning success', async () => {
    const sessionError = new Error('Database error during session save');
    authService.validateCredentials.mockResolvedValue(mockUser);
    sessionService.start.mockRejectedValue(sessionError);

    await expect(controller.login(mockLoginDto, mockReq)).rejects.toThrow(sessionError);
  });

  describe('me', () => {
    it('forwards the session user ID and returns the service result', async () => {
      authService.getCurrentUser.mockResolvedValue(mockUser);
      const req = { session: { userId: 42 } } as unknown as Request;

      const result = await controller.me(req);

      expect(authService.getCurrentUser).toHaveBeenCalledTimes(1);
      expect(authService.getCurrentUser).toHaveBeenCalledWith(42);
      expect(result).toEqual(mockUser);
    });

    it('forwards undefined when session or userId is missing', async () => {
      const error = new UnauthorizedException('Authentication required');
      authService.getCurrentUser.mockRejectedValue(error);
      const req = { session: {} } as unknown as Request;

      await expect(controller.me(req)).rejects.toThrow(error);
      expect(authService.getCurrentUser).toHaveBeenCalledWith(undefined);
    });

    it('binds SessionAuthGuard only to me while register, login, and logout remain public', () => {
      const controllerGuards: unknown = Reflect.getMetadata(
        GUARDS_METADATA,
        AuthController,
      );
      const registerGuards = getHandlerMetadata(GUARDS_METADATA, 'register');
      const loginGuards = getHandlerMetadata(GUARDS_METADATA, 'login');
      const logoutGuards = getHandlerMetadata(GUARDS_METADATA, 'logout');
      const meGuards = getHandlerMetadata(GUARDS_METADATA, 'me');

      expect(controllerGuards).toBeUndefined();
      expect(registerGuards).toBeUndefined();
      expect(loginGuards).toBeUndefined();
      expect(logoutGuards).toBeUndefined();
      expect(meGuards).toEqual([SessionAuthGuard]);
    });

    it('sets Cache-Control header to no-store on me', () => {
      const meHeaders = getHandlerMetadata(HEADERS_METADATA, 'me');

      expect(meHeaders).toEqual([{ name: 'Cache-Control', value: 'no-store' }]);
    });
  });

  describe('logout', () => {
    it('calls end() with the request, then clears um6pgram.sid with no return data', async () => {
      vi.stubEnv('NODE_ENV', 'development');
      sessionService.end.mockResolvedValue(undefined);
      const clearCookie = vi.fn();
      const res = { clearCookie } as unknown as Response;

      const result = await controller.logout(mockReq, res);

      expect(sessionService.end).toHaveBeenCalledTimes(1);
      expect(sessionService.end).toHaveBeenCalledWith(mockReq);
      expect(clearCookie).toHaveBeenCalledTimes(1);
      expect(clearCookie).toHaveBeenCalledWith('um6pgram.sid', {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: false,
      });
      expect(sessionService.end.mock.invocationCallOrder[0]).toBeLessThan(
        clearCookie.mock.invocationCallOrder[0],
      );
      expect(result).toBeUndefined();
    });

    it('keeps the cookie uncleared and stays pending while end() is pending', async () => {
      let resolveSessionEnd!: () => void;
      const delayedEndPromise = new Promise<void>((resolve) => {
        resolveSessionEnd = resolve;
      });
      sessionService.end.mockReturnValue(delayedEndPromise);

      const clearCookie = vi.fn();
      const res = { clearCookie } as unknown as Response;

      let logoutFinished = false;
      const logoutPromise = controller.logout(mockReq, res).then((value) => {
        logoutFinished = true;
        return value;
      });

      await new Promise((r) => setTimeout(r, 15));
      expect(logoutFinished).toBe(false);
      expect(clearCookie).not.toHaveBeenCalled();

      resolveSessionEnd();
      const result = await logoutPromise;

      expect(logoutFinished).toBe(true);
      expect(clearCookie).toHaveBeenCalledTimes(1);
      expect(result).toBeUndefined();
    });

    it('propagates an end() error and does not clear the cookie', async () => {
      const endError = new Error('Database error during session destroy');
      sessionService.end.mockRejectedValue(endError);
      const clearCookie = vi.fn();
      const res = { clearCookie } as unknown as Response;

      await expect(controller.logout(mockReq, res)).rejects.toThrow(endError);
      expect(clearCookie).not.toHaveBeenCalled();
    });

    it('uses secure: false in development and secure: true in production without maxAge or expires', async () => {
      sessionService.end.mockResolvedValue(undefined);

      vi.stubEnv('NODE_ENV', 'development');
      const devClearCookie = vi.fn();
      await controller.logout(mockReq, {
        clearCookie: devClearCookie,
      } as unknown as Response);

      expect(devClearCookie).toHaveBeenCalledWith('um6pgram.sid', {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: false,
      });
      const devOptions = devClearCookie.mock.calls[0]?.[1] as Record<
        string,
        unknown
      >;
      expect(devOptions).not.toHaveProperty('maxAge');
      expect(devOptions).not.toHaveProperty('expires');

      vi.stubEnv('NODE_ENV', 'production');
      const prodClearCookie = vi.fn();
      await controller.logout(mockReq, {
        clearCookie: prodClearCookie,
      } as unknown as Response);

      expect(prodClearCookie).toHaveBeenCalledWith('um6pgram.sid', {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: true,
      });
      const prodOptions = prodClearCookie.mock.calls[0]?.[1] as Record<
        string,
        unknown
      >;
      expect(prodOptions).not.toHaveProperty('maxAge');
      expect(prodOptions).not.toHaveProperty('expires');
    });

    it('sets status 204 and Cache-Control: no-store on logout', () => {
      const logoutStatus = getHandlerMetadata(HTTP_CODE_METADATA, 'logout');
      const logoutHeaders = getHandlerMetadata(HEADERS_METADATA, 'logout');

      expect(logoutStatus).toBe(204);
      expect(logoutHeaders).toEqual([
        { name: 'Cache-Control', value: 'no-store' },
      ]);
    });
  });
});

