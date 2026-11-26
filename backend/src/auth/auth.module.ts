import { Module } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { PasswordHasherService } from './password-hasher.service.js';
import { SessionService } from './session.service.js';
import { AuthController } from './auth.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { SessionAuthGuard } from './guards/session-auth.guard.js';

@Module({
  imports: [PrismaModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordHasherService,
    SessionService,
    SessionAuthGuard,
  ],
  exports: [SessionAuthGuard],
})
export class AuthModule {}

