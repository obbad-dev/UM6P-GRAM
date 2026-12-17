import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  OnModuleInit,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { CreateAuthDto } from './dto/create-auth.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { PasswordHasherService } from './password-hasher.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

const SAFE_USER_SELECT = {
  id: true,
  fullname: true,
  username: true,
  school: true,
  email: true,
  createdAt: true,
} as const;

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

  async register(createAuthDto: CreateAuthDto) {
    const passwordHash = await this.passwordHasher.hash(createAuthDto.password);

    try {
      const user = await this.prisma.user.create({
        data: {
          fullname: createAuthDto.fullName,
          school: createAuthDto.school,
          username: createAuthDto.username,
          email: createAuthDto.email,
          passwordHash,
        },
        select: SAFE_USER_SELECT,
      });

      return {
        id: user.id,
        fullName: user.fullname,
        school: user.school,
        username: user.username,
        email: user.email,
        createdAt: user.createdAt,
      };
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
    const { username, password } = loginDto;

    const user = await this.prisma.user.findUnique({
      where: { username },
      select: {
        ...SAFE_USER_SELECT,
        bio: true,
        passwordHash: true,
        profileImage: {
          select: {
            storageKey: true,
          },
        },
        _count: {
          select:{
            friendsInitiated: true,
            posts: true,
          }
        }
      },
    });

    const hashToVerify = user ? user.passwordHash : this.dummyHash;
    const isValid = await this.passwordHasher.verify(hashToVerify, password);

    if (!user || !isValid) {
      throw new UnauthorizedException('Invalid username or password');
    }

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.fullname,
      school: user.school,
      bio: user.bio,
      createdAt: user.createdAt,
      profileImage: user.profileImage,
      friendsCount: user._count.friendsInitiated,
      postsCount: user._count.posts,
    };
  }

  async getCurrentUser(userId: number | undefined) {
    if (
      typeof userId !== 'number' ||
      !Number.isSafeInteger(userId) ||
      userId <= 0
    ) {
      throw new UnauthorizedException('Authentication required');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...SAFE_USER_SELECT,
        bio: true,
        profileImage: {
          select: {
            storageKey: true,
          },
        },
        _count: {
          select:{
            friendsInitiated: true,
            posts: true,
          }
        }
      },
    });

    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    return {
      id: user.id,
      username: user.username,
      fullName: user.fullname,
      school: user.school,
      email: user.email,
      bio: user.bio,
      createdAt: user.createdAt,
      profileImage: user.profileImage,
      friendsCount: user._count.friendsInitiated,
      postsCount: user._count.posts,
    };
  }
}
