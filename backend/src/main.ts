import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import { buildSessionOptions } from './auth/session-options.js';
import { AppModule } from './apps/app.module.js';
import { PublicApiModule } from './public-api/public-api.module.js';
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

  const swaggerConfig = new DocumentBuilder()
    .setTitle('UM6P Gram Public API')
    .setVersion('1.0')
    .addServer('/api')
    .addApiKey({ type: 'apiKey', in: 'header', name: 'X-API-Key' }, 'publicApiKey')
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig, {
    include: [PublicApiModule],
  });
  SwaggerModule.setup('docs', app, swaggerDocument);

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
