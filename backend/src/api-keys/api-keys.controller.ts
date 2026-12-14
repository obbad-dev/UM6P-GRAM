import {
  Body,
  Controller,
  Header,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { SessionAuthGuard } from '../auth/guards/session-auth.guard.js';
import { ApiKeysService, type CreatedApiKey } from './api-keys.service.js';
import { CreateApiKeyDto } from './dto/create-api-key.dto.js';

@Controller('api-keys')
export class ApiKeysController {
  constructor(private readonly apiKeysService: ApiKeysService) {}

  @Post()
  @UseGuards(SessionAuthGuard)
  @Header('Cache-Control', 'no-store')
  createKey(
    @Req() req: Request,
    @Body() dto: CreateApiKeyDto,
  ): Promise<CreatedApiKey> {
    return this.apiKeysService.createKey(req.session?.userId, dto);
  }
}
