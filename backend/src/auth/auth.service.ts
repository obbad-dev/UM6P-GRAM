import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  OnModuleInit,
} from '@nestjs/common';
import { Prisma, User } from '../generated/prisma/client.js';
import { CreateAuthDto } from './dto/create-auth.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { PasswordHasherService } from './password-hasher.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AuthService implements OnModuleInit {
  private dummyHash: string = '';

  constructor(
    private readonly passwordHasher: PasswordHasherService,
    private readonly prisma: PrismaService,
  ) {}

  async onModuleInit() {
    this.dummyHash = await this.passwordHasher.hash('fake-dummy-password-for-timing-mitigation');
  }

  async register(createAuthDto: CreateAuthDto){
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

  async validateCredentials(loginDto: LoginDto) {
    const { email, password } = loginDto;

    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        username: true,
        email: true,
        createdAt: true,
        passwordHash: true,
      },
    });

    const hashToVerify = user ? user.passwordHash : this.dummyHash;
    const isValid = await this.passwordHasher.verify(hashToVerify, password);

    if (!user || !isValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      createdAt: user.createdAt,
    };
  }
}
