import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { LikesService } from './likes.service.js';

@Module({
  imports: [PrismaModule],
  providers: [LikesService],
})
export class LikesModule {}