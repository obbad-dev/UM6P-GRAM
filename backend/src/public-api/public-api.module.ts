import { Module, UnauthorizedException } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { ApiKeysModule } from '../api-keys/api-keys.module.js';
import { PostsModule } from '../posts/posts.module.js';
import { PublicApiController } from './public-api.controller.js';

@Module({
  imports: [
    ApiKeysModule,
    PostsModule,
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 60 }],
      getTracker: (request) => {
        const apiKeyId = request.apiKey?.apiKeyId;
        if (apiKeyId === undefined) {
          throw new UnauthorizedException('Invalid API key');
        }
        return String(apiKeyId);
      },
      generateKey: (_context, tracker) => `public-api:${tracker}`,
    }),
  ],
  controllers: [PublicApiController],
})
export class PublicApiModule {}
