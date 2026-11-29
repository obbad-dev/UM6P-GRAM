import {
  Controller,
  Body,
  Get,
  Header,
  HttpCode,
  Patch,
  Param,
  ParseIntPipe,
  Req,
  UseGuards,
} from '@nestjs/common';
import { type Request } from 'express';
import { UsersService } from './users.service.js';
import { SessionAuthGuard } from '../auth/guards/session-auth.guard.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get(':id')
  @UseGuards(SessionAuthGuard)
  @Header('Cache-Control', 'no-store')
  getProfile(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.getProfile(id);
  }

  @Patch('me')
  @UseGuards(SessionAuthGuard)
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  updateProfile(@Req() request: Request, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(request.session?.userId, dto);
  }
}
