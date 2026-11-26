import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';

@Injectable()
export class SessionAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const userId = request.session?.userId;

    if (
      typeof userId === 'number' &&
      Number.isSafeInteger(userId) &&
      userId > 0
    ) {
      return true;
    }

    throw new UnauthorizedException('Authentication required');
  }
}
