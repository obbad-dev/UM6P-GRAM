import { Module } from '@nestjs/common';
import { ApiKeysModule } from '../api-keys/api-keys.module.js';
import { PostsModule } from '../posts/posts.module.js';
import { PublicApiController } from './public-api.controller.js';

@Module({
  imports: [ApiKeysModule, PostsModule],
  controllers: [PublicApiController],
})
export class PublicApiModule {}
