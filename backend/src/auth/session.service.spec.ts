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
});
