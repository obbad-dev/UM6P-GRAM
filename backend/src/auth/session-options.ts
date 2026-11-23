import { SessionOptions, Store } from 'express-session';

export function buildSessionOptions(
  secret: string | undefined | null,
  store: Store | undefined | null,
  isProduction: boolean,
): SessionOptions {
  if (!secret) {
    throw new Error('Session secret is required');
  }

  if (Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('Session secret must be at least 32 UTF-8 bytes long');
  }

  if (!store) {
    throw new Error('Session store is required');
  }

  return {
    secret,
    store,
    name: 'um6pgram.sid',
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction,
      path: '/',
      maxAge: 1800000,
    },
  };
}
