import { Injectable, ConflictException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { CreateAuthDto } from './dto/create-auth.dto.js';
import { PasswordHasherService } from './password-hasher.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly passwordHasher: PasswordHasherService,
    private readonly prisma: PrismaService,
  ) {}

  async register(createAuthDto: CreateAuthDto) {
    const passwordHash = await this.passwordHasher.hash(createAuthDto.password);

    try {
      const user = await this.prisma.user.create({
        data: {
          username: createAuthDto.username,
          email: createAuthDto.email,
          passwordHash,
        },
        select: {
          id: true,
          username: true,
          email: true,
          createdAt: true,
        },
      });

      return user;
    } catch (error) {
      if (
        (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') ||
        (typeof error === 'object' && error !== null && 'code' in error && (error as { code: string }).code === 'P2002')
      ) {
        throw new ConflictException('Email or username is already registered.');
      }
      throw error;
    }
  }
}
