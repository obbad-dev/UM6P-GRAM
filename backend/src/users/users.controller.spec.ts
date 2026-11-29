import 'reflect-metadata';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ParseIntPipe, RequestMethod } from '@nestjs/common';
import {
  GUARDS_METADATA,
  HEADERS_METADATA,
  HTTP_CODE_METADATA,
  METHOD_METADATA,
  PATH_METADATA,
  ROUTE_ARGS_METADATA,
} from '@nestjs/common/constants.js';
import type { Request } from 'express';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { SessionAuthGuard } from '../auth/guards/session-auth.guard.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

describe('UsersController', () => {
  let controller: UsersController;
  let usersService: {
    getProfile: ReturnType<typeof vi.fn>;
    updateProfile: ReturnType<typeof vi.fn>;
  };

  const mockProfile = {
    id: 42,
    username: 'oualid_dev',
    createdAt: new Date('2026-11-20T00:00:00.000Z'),
  };

  const getHandlerMetadata = (
    methodName: string,
    metadataKey: string,
  ): unknown => {
    const descriptor = Object.getOwnPropertyDescriptor(
      UsersController.prototype,
      methodName,
    );
    if (!descriptor || typeof descriptor.value !== 'function') {
      throw new Error(`Expected ${methodName} method on UsersController`);
    }
    return Reflect.getMetadata(metadataKey, descriptor.value as object);
  };

  beforeEach(() => {
    usersService = {
      getProfile: vi.fn(),
      updateProfile: vi.fn(),
    };

    controller = new UsersController(usersService as unknown as UsersService);
  });

  it('forwards the parsed ID to UsersService.getProfile and returns the profile', async () => {
    usersService.getProfile.mockResolvedValue(mockProfile);

    const result = await controller.getProfile(42);

    expect(usersService.getProfile).toHaveBeenCalledTimes(1);
    expect(usersService.getProfile).toHaveBeenCalledWith(42);
    expect(result).toEqual(mockProfile);
  });

  it('configures route prefix users/:id, SessionAuthGuard, ParseIntPipe, and Cache-Control: no-store', () => {
    const controllerPath: unknown = Reflect.getMetadata(
      PATH_METADATA,
      UsersController,
    );
    const handlerPath = getHandlerMetadata('getProfile', PATH_METADATA);
    const guards = getHandlerMetadata('getProfile', GUARDS_METADATA);
    const headers = getHandlerMetadata('getProfile', HEADERS_METADATA);
    const routeArgs = Reflect.getMetadata(
      ROUTE_ARGS_METADATA,
      UsersController,
      'getProfile',
    ) as Record<string, { data?: unknown; pipes?: unknown[] }>;

    expect(controllerPath).toBe('users');
    expect(handlerPath).toBe(':id');
    expect(guards).toEqual([SessionAuthGuard]);
    expect(headers).toEqual([{ name: 'Cache-Control', value: 'no-store' }]);

    const idArg = Object.values(routeArgs).find((arg) => arg.data === 'id');
    expect(idArg?.pipes).toEqual([ParseIntPipe]);
  });

  it('forwards the session ID and DTO and returns the service result', async () => {
    usersService.updateProfile.mockResolvedValue(mockProfile);
    const request = { session: { userId: 73 } } as Request;
    const dto = Object.assign(new UpdateProfileDto(), {
      username: 'new_username',
    });

    const result = await controller.updateProfile(request, dto);

    expect(usersService.updateProfile).toHaveBeenCalledTimes(1);
    expect(usersService.updateProfile).toHaveBeenCalledWith(73, dto);
    expect(result).toEqual(mockProfile);
  });

  it('configures PATCH users/me with guard, status, no-store, request, and runtime DTO metadata', () => {
    const descriptor = Object.getOwnPropertyDescriptor(
      UsersController.prototype,
      'updateProfile',
    );
    expect(descriptor).toBeDefined();
    const handler = descriptor?.value as object;

    expect(Reflect.getMetadata(PATH_METADATA, handler)).toBe('me');
    expect(Reflect.getMetadata(METHOD_METADATA, handler)).toBe(
      RequestMethod.PATCH,
    );
    expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toEqual([
      SessionAuthGuard,
    ]);
    expect(Reflect.getMetadata(HTTP_CODE_METADATA, handler)).toBe(200);
    expect(Reflect.getMetadata(HEADERS_METADATA, handler)).toEqual([
      { name: 'Cache-Control', value: 'no-store' },
    ]);
    expect(
      Reflect.getMetadata(
        'design:paramtypes',
        UsersController.prototype,
        'updateProfile',
      ),
    ).toEqual([Object, UpdateProfileDto]);

    const routeArgs = Reflect.getMetadata(
      ROUTE_ARGS_METADATA,
      UsersController,
      'updateProfile',
    ) as Record<string, { data?: unknown }>;
    expect(Object.keys(routeArgs)).toHaveLength(2);
  });
});
