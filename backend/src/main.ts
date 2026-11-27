import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import { buildSessionOptions } from './auth/session-options.js';
import { AppModule } from './apps/app.module.js';
import { SessionIoAdapter } from './chat/session-io.adapter.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is missing in environment variables');
  }

  const PgStore = connectPgSimple(session);
  const store = new PgStore({
    conString: databaseUrl,
    schemaName: 'public',
    tableName: 'session',
    createTableIfMissing: false,
  });

  const isProduction = process.env.NODE_ENV === 'production';
  const sessionOptions = buildSessionOptions(
    process.env.SESSION_SECRET,
    store,
    isProduction,
  );
  const sessionMiddleware = session(sessionOptions);
  app.use(sessionMiddleware);
  app.useWebSocketAdapter(
	new	SessionIoAdapter(app, sessionMiddleware),
  );

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
