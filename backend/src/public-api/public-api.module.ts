import { Module } from '@nestjs/common';
import { ApiKeysModule } from '../api-keys/api-keys.module.js';
import { PostsModule } from '../posts/posts.module.js';
import { UsersModule } from '../users/users.module.js';
import { FriendsModule } from '../friends/friends.module.js';
import { PublicApiController } from './public-api.controller.js';

@Module({
  imports: [ApiKeysModule, PostsModule, UsersModule, FriendsModule],
  controllers: [PublicApiController],
})
export class PublicApiModule {}
