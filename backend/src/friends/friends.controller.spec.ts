import 'reflect-metadata';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  BadRequestException,
  NotFoundException,
  ParseIntPipe,
  RequestMethod,
} from '@nestjs/common';
import {
  GUARDS_METADATA,
  HEADERS_METADATA,
  HTTP_CODE_METADATA,
  METHOD_METADATA,
  PATH_METADATA,
  ROUTE_ARGS_METADATA,
} from '@nestjs/common/constants.js';
import type { Request } from 'express';
import { FriendsController } from './friends.controller.js';
import { FriendsService } from './friends.service.js';
import { SessionAuthGuard } from '../auth/guards/session-auth.guard.js';

type FriendHandlerName = 'addFriend' | 'removeFriend';

const ENDPOINTS: Array<{
  methodName: FriendHandlerName;
  httpMethod: RequestMethod;
  httpLabel: string;
}> = [
  { methodName: 'addFriend', httpMethod: RequestMethod.PUT, httpLabel: 'PUT' },
  {
    methodName: 'removeFriend',
    httpMethod: RequestMethod.DELETE,
    httpLabel: 'DELETE',
  },
];

describe('FriendsController', () => {
  let controller: FriendsController;
  let friendsService: Record<FriendHandlerName, ReturnType<typeof vi.fn>>;

  beforeEach(() => {
    friendsService = {
      addFriend: vi.fn(),
      removeFriend: vi.fn(),
    };

    controller = new FriendsController(
      friendsService as unknown as FriendsService,
    );
  });

  describe.each(ENDPOINTS)(
    '$httpLabel /friends/:friendId ($methodName)',
    ({ methodName, httpMethod }) => {
      it('forwards the session caller ID and target ID to the service and returns no data', async () => {
        friendsService[methodName].mockResolvedValue(undefined);
        const request = { session: { userId: 73 } } as Request;

        const result = await controller[methodName](request, 42);

        expect(friendsService[methodName]).toHaveBeenCalledTimes(1);
        expect(friendsService[methodName]).toHaveBeenCalledWith(73, 42);
        expect(result).toBeUndefined();
      });

      it.each([
        ['missing session', {} as Request],
        ['missing userId in session', { session: {} } as Request],
      ])(
        'forwards undefined caller ID when request has %s',
        async (_, request) => {
          friendsService[methodName].mockResolvedValue(undefined);

          const result = await controller[methodName](request, 42);

          expect(friendsService[methodName]).toHaveBeenCalledTimes(1);
          expect(friendsService[methodName]).toHaveBeenCalledWith(
            undefined,
            42,
          );
          expect(result).toBeUndefined();
        },
      );

      it('stays pending while the service promise is still pending', async () => {
        let resolveService!: () => void;
        const pendingService = new Promise<void>((resolve) => {
          resolveService = resolve;
        });
        friendsService[methodName].mockReturnValue(pendingService);

        const request = { session: { userId: 7 } } as Request;
        const handlerPromise = controller[methodName](request, 12);
        let settled = false;
        const trackedPromise = handlerPromise.then(() => {
          settled = true;
        });

        await Promise.resolve();
        await Promise.resolve();
        expect(settled).toBe(false);

        resolveService();
        await expect(handlerPromise).resolves.toBeUndefined();
        await trackedPromise;
        expect(settled).toBe(true);
      });

      it.each([
        ['BadRequestException', new BadRequestException('Invalid user ID')],
        ['NotFoundException', new NotFoundException('User not found')],
        ['unexpected error', new Error('Database unavailable')],
      ])(
        'rejects unchanged when the service rejects with a %s',
        async (_, serviceError) => {
          friendsService[methodName].mockRejectedValue(serviceError);
          const request = { session: { userId: 1 } } as Request;

          await expect(controller[methodName](request, 999)).rejects.toBe(
            serviceError,
          );
        },
      );

      it('configures route path, HTTP method, SessionAuthGuard, Cache-Control: no-store, ParseIntPipe, and 204 status', () => {
        const controllerPath: unknown = Reflect.getMetadata(
          PATH_METADATA,
          FriendsController,
        );
        const descriptor = Object.getOwnPropertyDescriptor(
          FriendsController.prototype,
          methodName,
        );
        if (!descriptor || typeof descriptor.value !== 'function') {
          throw new Error(`Expected ${methodName} method on FriendsController`);
        }
        const handler = descriptor.value as object;

        const routeArgs = Reflect.getMetadata(
          ROUTE_ARGS_METADATA,
          FriendsController,
          methodName,
        ) as Record<string, { data?: unknown; pipes?: unknown[] }>;
        const friendIdArg = Object.values(routeArgs).find(
          (arg) => arg.data === 'friendId',
        );

        expect(controllerPath).toBe('friends');
        expect(Reflect.getMetadata(PATH_METADATA, handler)).toBe('/:friendId');
        expect(Reflect.getMetadata(METHOD_METADATA, handler)).toBe(httpMethod);
        expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toEqual([
          SessionAuthGuard,
        ]);
        expect(Reflect.getMetadata(HEADERS_METADATA, handler)).toEqual([
          { name: 'Cache-Control', value: 'no-store' },
        ]);
        expect(Reflect.getMetadata(HTTP_CODE_METADATA, handler)).toBe(204);
        expect(Object.keys(routeArgs)).toHaveLength(2);
        expect(friendIdArg?.pipes).toEqual([ParseIntPipe]);
      });
    },
  );
});
