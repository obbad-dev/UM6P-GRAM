import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request } from 'express';
import { SessionService } from './session.service.js';

describe('SessionService', () => {
  let sessionService: SessionService;

  beforeEach(() => {
    sessionService = new SessionService();
  });

  it('a missing session produces an error', async () => {
    const req = {} as Request;

    await expect(sessionService.start(req, 1)).rejects.toThrow(
      'Session is not configured on this request',
    );
  });

  it('the new session receives the verified user ID and replaces the old session', async () => {
    const oldSession = {
      userId: undefined as number | undefined,
      regenerate: vi.fn(),
      save: vi.fn(),
      destroy: vi.fn(),
    };

    const newSession = {
      userId: undefined as number | undefined,
      regenerate: vi.fn(),
      save: vi.fn((cb: (err?: any) => void) => cb()),
      destroy: vi.fn(),
    };

    oldSession.regenerate.mockImplementation((cb: (err?: any) => void) => {
      // Replaces request.session with the new session object, just like real express-session
      (req as any).session = newSession;
      cb();
    });

    const req = { session: oldSession } as unknown as Request;

    await sessionService.start(req, 42);

    // Verified that old session was not touched and new session received the user ID
    expect(oldSession.userId).toBeUndefined();
    expect(newSession.userId).toBe(42);
    expect(newSession.save).toHaveBeenCalledTimes(1);
  });

  it('the method waits until saving finishes', async () => {
    let saveCompleted = false;

    const newSession = {
      userId: undefined as number | undefined,
      regenerate: vi.fn(),
      save: vi.fn((cb: (err?: any) => void) => {
        setTimeout(() => {
          saveCompleted = true;
          cb();
        }, 20);
      }),
      destroy: vi.fn(),
    };

    const oldSession = {
      regenerate: vi.fn((cb: (err?: any) => void) => {
        (req as any).session = newSession;
        cb();
      }),
      save: vi.fn(),
      destroy: vi.fn(),
    };

    const req = { session: oldSession } as unknown as Request;

    await sessionService.start(req, 100);

    expect(saveCompleted).toBe(true);
  });

  it('regeneration failure prevents saving', async () => {
    const regenError = new Error('Regeneration failed');

    const oldSession = {
      userId: undefined as number | undefined,
      regenerate: vi.fn((cb: (err?: any) => void) => cb(regenError)),
      save: vi.fn(),
      destroy: vi.fn(),
    };

    const req = { session: oldSession } as unknown as Request;

    await expect(sessionService.start(req, 42)).rejects.toThrow('Regeneration failed');

    // Make sure user ID was not assigned and save was not called
    expect(oldSession.userId).toBeUndefined();
    expect(oldSession.save).not.toHaveBeenCalled();
  });

  it('save failure triggers cleanup and rejects', async () => {
    const saveError = new Error('Database write failed');

    const newSession = {
      userId: undefined as number | undefined,
      regenerate: vi.fn(),
      save: vi.fn((cb: (err?: any) => void) => cb(saveError)),
      destroy: vi.fn((cb: (err?: any) => void) => cb()),
    };

    const oldSession = {
      regenerate: vi.fn((cb: (err?: any) => void) => {
        (req as any).session = newSession;
        cb();
      }),
      save: vi.fn(),
      destroy: vi.fn(),
    };

    const req = { session: oldSession } as unknown as Request;

    await expect(sessionService.start(req, 42)).rejects.toThrow('Database write failed');

    // Verify cleanup was triggered by calling destroy on the new session
    expect(newSession.destroy).toHaveBeenCalledTimes(1);
  });

  describe('end', () => {
    it('an existing session is destroyed exactly once', async () => {
      const session = {
        userId: 42,
        destroy: vi.fn((cb: (err?: unknown) => void) => {
          delete (req as { session?: unknown }).session;
          cb();
        }),
      };

      const req = { session } as unknown as Request;

      const result = await sessionService.end(req);

      expect(result).toBeUndefined();
      expect(session.destroy).toHaveBeenCalledTimes(1);
      expect(req.session).toBeUndefined();
    });

    it('the method stays pending until the destruction callback finishes', async () => {
      let resolveDestroy!: () => void;
      const session = {
        destroy: vi.fn((cb: (err?: unknown) => void) => {
          delete (req as { session?: unknown }).session;
          resolveDestroy = () => cb();
        }),
      };

      const req = { session } as unknown as Request;

      let settled = false;
      const endPromise = sessionService.end(req).then((res) => {
        settled = true;
        return res;
      });

      await new Promise((r) => setTimeout(r, 15));
      expect(settled).toBe(false);

      resolveDestroy();
      await endPromise;

      expect(settled).toBe(true);
    });

    it('a destruction error rejects with the same error object', async () => {
      const destroyError = new Error('Store delete failed');
      const session = {
        destroy: vi.fn((cb: (err?: unknown) => void) => {
          delete (req as { session?: unknown }).session;
          cb(destroyError);
        }),
      };

      const req = { session } as unknown as Request;

      try {
        await sessionService.end(req);
        expect.fail('Should have rejected with destroyError');
      } catch (err) {
        expect(err).toBe(destroyError);
      }
    });

    it('a request without a session resolves successfully', async () => {
      const req = {} as Request;

      await expect(sessionService.end(req)).resolves.toBeUndefined();
    });
  });
});

