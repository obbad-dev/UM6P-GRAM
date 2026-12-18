import { SessionOptions, Store } from 'express-session';

export const SESSION_COOKIE_NAME = 'um6pgram.sid';

export function buildSessionCookieClearOptions(isProduction: boolean) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isProduction,
    path: '/',
  };
}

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
    name: SESSION_COOKIE_NAME,
    resave: false,
    saveUninitialized: false,
    rolling: false,
    cookie: {
      ...buildSessionCookieClearOptions(isProduction),
      maxAge: 1000 * 60 * 60 * 24 * 7,
    },
  };
}
