import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { ChatModule } from '../chat/chat.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { UsersModule } from '../users/users.module.js';
import { FriendsModule } from '../friends/friends.module.js';
import { PostsModule } from '../posts/posts.module.js';
import { ApiKeysModule } from '../api-keys/api-keys.module.js';
import { PublicApiModule } from '../public-api/public-api.module.js';
import { LikesModule } from '../likes/likes.module.js';

@Module({
  imports: [
    PrismaModule, 
    ChatModule,
    AuthModule, 
    UsersModule, 
    FriendsModule,
    PostsModule,
    ApiKeysModule,
    PublicApiModule,
    LikesModule,
  ],
})
export class AppModule {}
