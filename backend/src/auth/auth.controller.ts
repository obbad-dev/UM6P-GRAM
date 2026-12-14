import {
  Controller,
  Get,
  Post,
  Body,
  HttpCode,
  Req,
  Res,
  UseGuards,
  Header,
} from '@nestjs/common';
import { type Request, type Response } from 'express';
import { AuthService } from './auth.service.js';
import { CreateAuthDto } from './dto/create-auth.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { SessionService } from './session.service.js';
import { SessionAuthGuard } from './guards/session-auth.guard.js';
import {
  SESSION_COOKIE_NAME,
  buildSessionCookieClearOptions,
} from './session-options.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly sessionService: SessionService,
  ) {}

  @Post('register')
  register(@Body() createAuthDto: CreateAuthDto) {
    return this.authService.register(createAuthDto);
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body() loginDto: LoginDto, @Req() req: Request) {
    const user = await this.authService.validateCredentials(loginDto);
    await this.sessionService.start(req, user.id);
    return user;
  }

  @Post('logout')
  @HttpCode(204)
  @Header('Cache-Control', 'no-store')
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.sessionService.end(req);
    const isProduction = process.env.NODE_ENV === 'production';
    res.clearCookie(
      SESSION_COOKIE_NAME,
      buildSessionCookieClearOptions(isProduction),
    );
  }

  @Get('me')
  @UseGuards(SessionAuthGuard)
  @Header('Cache-Control', 'no-store')
  me(@Req() req: Request) {
    return this.authService.getCurrentUser(req.session?.userId);
  }
}

