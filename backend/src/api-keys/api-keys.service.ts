import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { hasPrismaErrorCode } from '../prisma/prisma-error.js';
import { isValidIntId } from '../common/int-id.js';
import { ApiKeyTokenService } from './api-key-token.service.js';
import type { CreateApiKeyDto } from './dto/create-api-key.dto.js';

export const API_KEY_TTL_DAYS = 30;
const API_KEY_TTL_MS = API_KEY_TTL_DAYS * 24 * 60 * 60 * 1000;
const API_KEY_FORMAT = /^um6pgram_[A-Za-z0-9_-]{43}$/;

const API_KEY_CREATE_SELECT = {
  id: true,
  name: true,
  createdAt: true,
  expiresAt: true,
} as const;

export interface CreatedApiKey {
  id: number;
  name: string;
  createdAt: Date;
  expiresAt: Date | null;
  key: string;
}

export interface AuthenticatedApiKey {
  apiKeyId: number;
  userId: number;
}

@Injectable()
export class ApiKeysService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokenService: ApiKeyTokenService,
  ) {}

  async createKey(
    callerId: number | undefined,
    dto: CreateApiKeyDto,
  ): Promise<CreatedApiKey> {
    const validCallerId = this.requireCallerId(callerId);
    await this.requireCallerExists(validCallerId);

    const { key, keyHash } = this.tokenService.generate();
    const expiresAt = new Date(Date.now() + API_KEY_TTL_MS);

    try {
      const created = await this.prisma.apiKey.create({
        data: {
          userId: validCallerId,
          name: dto.name,
          keyHash,
          expiresAt,
        },
        select: API_KEY_CREATE_SELECT,
      });

      return {
        ...created,
        key,
      };
    } catch (error) {
      if (hasPrismaErrorCode(error, 'P2003')) {
        await this.requireCallerExists(validCallerId);
      }
      throw error;
    }
  }

  async authenticateKey(key: unknown): Promise<AuthenticatedApiKey> {
    if (
      typeof key !== 'string' ||
      key.length !== 52 ||
      !API_KEY_FORMAT.test(key)
    ) {
      throw new UnauthorizedException('Invalid API key');
    }

    const keyHash = this.tokenService.hash(key);
    const record = await this.prisma.apiKey.findUnique({
      where: { keyHash },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        revokedAt: true,
      },
    });

    if (
      !record ||
      record.revokedAt !== null ||
      record.expiresAt === null ||
      record.expiresAt.getTime() <= Date.now()
    ) {
      throw new UnauthorizedException('Invalid API key');
    }

    return {
      apiKeyId: record.id,
      userId: record.userId,
    };
  }

  private requireCallerId(callerId: number | undefined): number {
    if (!isValidIntId(callerId)) {
      throw new UnauthorizedException('Authentication required');
    }
    return callerId;
  }

  private async requireCallerExists(callerId: number): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: callerId },
      select: { id: true },
    });
    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }
  }
}
