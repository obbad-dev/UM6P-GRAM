import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  ApiKeysService,
  type AuthenticatedApiKey,
} from '../api-keys.service.js';

export interface ApiKeyRequest extends Request {
  apiKey?: AuthenticatedApiKey;
}

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly apiKeysService: ApiKeysService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<ApiKeyRequest>();
    const rawKey = request.headers?.['x-api-key'];

    request.apiKey = await this.apiKeysService.authenticateKey(rawKey);
    return true;
  }
}
