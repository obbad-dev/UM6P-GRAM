import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { ApiKeysController } from './api-keys.controller.js';
import { ApiKeysService } from './api-keys.service.js';
import { ApiKeyTokenService } from './api-key-token.service.js';
import { ApiKeyGuard } from './guards/api-key.guard.js';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [ApiKeysController],
  providers: [ApiKeysService, ApiKeyTokenService, ApiKeyGuard],
  exports: [ApiKeyGuard, ApiKeysService],
})
export class ApiKeysModule {}
