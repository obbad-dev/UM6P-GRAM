import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { LikesService } from './likes.service.js';
import { LikesGateway } from './likes.gateway.js'

@Module({
  imports: [PrismaModule],
  providers: [LikesService, LikesGateway],
})
export class LikesModule {}