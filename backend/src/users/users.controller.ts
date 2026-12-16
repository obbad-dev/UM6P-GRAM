import {
  Controller,
  Body,
  Get,
  Header,
  HttpCode,
  Patch,
  Param,
  ParseIntPipe,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { type Request } from 'express';
import { UsersService, type UsersSearchResult } from './users.service.js';
import { SessionAuthGuard } from '../auth/guards/session-auth.guard.js';
import { SearchUsersQueryDto } from './dto/search-users-query.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { FileInterceptor } from '@nestjs/platform-express';
import { PostUploadedFile } from '../posts/pipes/post-file-validation.pipe.js';
import { ProfileImageValidationPipe } from './pipes/profile-image-validation.pipe.js';

const profileInterceptor = FileInterceptor('profileImage', {
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 4,
    parts: 5,
  },
});

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @UseGuards(SessionAuthGuard)
  @Header('Cache-Control', 'no-store')
  searchUsers(
    @Req() request: Request,
    @Query() query: SearchUsersQueryDto,
  ): Promise<UsersSearchResult> {
    return this.usersService.searchUsers(
      request.session?.userId,
      query.q,
      query.afterId,
    );
  }

  @Get(':id')
  @UseGuards(SessionAuthGuard)
  @Header('Cache-Control', 'no-store')
  getProfile(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.getProfile(id);
  }

  @Patch('me')
  @UseGuards(SessionAuthGuard)
  @UseInterceptors(profileInterceptor)
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  updateProfile(
    @Req() request: Request,
    @Body() dto: UpdateProfileDto,
    @UploadedFile(ProfileImageValidationPipe)
    profileImage: PostUploadedFile | undefined,
  ) {
    return this.usersService.updateProfile(
      request.session?.userId,
      dto,
      profileImage,
    );
  }
}
