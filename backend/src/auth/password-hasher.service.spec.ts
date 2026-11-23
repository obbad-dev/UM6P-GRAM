import { describe, it, expect, beforeEach } from 'vitest';
import { PasswordHasherService } from './password-hasher.service.js';

describe('PasswordHasherService', () => {
  let passwordHasher: PasswordHasherService;

  beforeEach(() => {
    passwordHasher = new PasswordHasherService();
  });

  it('hashing the same password twice gives different hashes', async () => {
    const password = 'correct horse battery staple';
    const hash1 = await passwordHasher.hash(password);
    const hash2 = await passwordHasher.hash(password);

    expect(hash1).not.toBe(hash2);
  });

  it('the correct password returns true', async () => {
    const password = 'correct horse battery staple';
    const hash = await passwordHasher.hash(password);

    const isValid = await passwordHasher.verify(hash, password);
    expect(isValid).toBe(true);
  });

  it('a wrong password returns false', async () => {
    const password = 'correct horse battery staple';
    const hash = await passwordHasher.hash(password);

    const isValid = await passwordHasher.verify(hash, 'wrong password');
    expect(isValid).toBe(false);
  });

  it('surrounding spaces are preserved: trimming a password makes verification fail', async () => {
    const password = '   correct horse battery staple   ';
    const hash = await passwordHasher.hash(password);

    const exactMatch = await passwordHasher.verify(hash, password);
    expect(exactMatch).toBe(true);

    const trimmedMatch = await passwordHasher.verify(hash, password.trim());
    expect(trimmedMatch).toBe(false);
  });
});
