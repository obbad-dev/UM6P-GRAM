import { Module } from '@nestjs/common';
import { PostsService } from './posts.service.js';
import { PostsController } from './posts.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { PostFileValidationPipe } from './pipes/post-file-validation.pipe.js';
import { PostFileStorageService } from './storage/post-file-storage.service.js';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [PostsController],
  providers: [
    PostsService,
    PostFileValidationPipe,
    {
      provide: PostFileStorageService,
      useFactory: () => {
        const uploadsDir = process.env.UPLOADS_DIR;
        if (!uploadsDir || uploadsDir.trim() === '') {
          throw new Error('UPLOADS_DIR is missing in environment variables');
        }
        return new PostFileStorageService(uploadsDir);
      },
    },
  ],
  exports: [PostsService, PostFileStorageService],
})
export class PostsModule {}
