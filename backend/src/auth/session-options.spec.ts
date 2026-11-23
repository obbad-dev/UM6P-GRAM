import { describe, it, expect } from 'vitest';
import session, { Store } from 'express-session';
import { buildSessionOptions } from './session-options.js';

describe('buildSessionOptions', () => {
  const validSecret = 'a-very-long-secret-key-that-is-at-least-32-bytes-long';
  const fakeStore = new session.MemoryStore();

  it('returns valid session options with expected settings', () => {
    const options = buildSessionOptions(validSecret, fakeStore, false);

    expect(options.secret).toBe(validSecret);
    expect(options.store).toBe(fakeStore);
    expect(options.name).toBe('um6pgram.sid');
    expect(options.resave).toBe(false);
    expect(options.saveUninitialized).toBe(false);
    expect(options.rolling).toBe(true);
    expect(options.cookie).toEqual({
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      path: '/',
      maxAge: 1800000,
    });
  });

  it('enables secure cookies in production', () => {
    const prodOptions = buildSessionOptions(validSecret, fakeStore, true);
    expect(prodOptions.cookie?.secure).toBe(true);

    const devOptions = buildSessionOptions(validSecret, fakeStore, false);
    expect(devOptions.cookie?.secure).toBe(false);
  });

  it('throws an error if secret is missing or empty', () => {
    expect(() => buildSessionOptions(undefined, fakeStore, false)).toThrow(
      'Session secret is required',
    );
    expect(() => buildSessionOptions(null, fakeStore, false)).toThrow(
      'Session secret is required',
    );
    expect(() => buildSessionOptions('', fakeStore, false)).toThrow(
      'Session secret is required',
    );
  });

  it('throws an error if secret is shorter than 32 UTF-8 bytes', () => {
    // 31 characters ASCII = 31 bytes
    const shortSecret = 'a'.repeat(31);
    expect(() => buildSessionOptions(shortSecret, fakeStore, false)).toThrow(
      'Session secret must be at least 32 UTF-8 bytes long',
    );
  });

  it('correctly validates UTF-8 byte length for multi-byte secrets', () => {
    // 8 emojis * 4 bytes each = 32 bytes (valid)
    const emojiSecret = '🔒'.repeat(8);
    expect(() => buildSessionOptions(emojiSecret, fakeStore, false)).not.toThrow();

    // 7 emojis * 4 bytes each = 28 bytes (invalid)
    const shortEmojiSecret = '🔒'.repeat(7);
    expect(() => buildSessionOptions(shortEmojiSecret, fakeStore, false)).toThrow(
      'Session secret must be at least 32 UTF-8 bytes long',
    );
  });

  it('throws an error if store is missing', () => {
    expect(() => buildSessionOptions(validSecret, undefined as unknown as Store, false)).toThrow(
      'Session store is required',
    );
    expect(() => buildSessionOptions(validSecret, null as unknown as Store, false)).toThrow(
      'Session store is required',
    );
  });
});
