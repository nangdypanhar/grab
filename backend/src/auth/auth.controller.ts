import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ProfileDto, TokenDto } from './dto/responses.dto.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import type { AuthUser } from './jwt.strategy.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Create an organizer account' })
  @ApiCreatedResponse({ type: ProfileDto })
  @ApiBadRequestResponse({ description: 'A field is missing or not valid' })
  @ApiConflictResponse({ description: 'The email address is taken' })
  register(@Body() details: RegisterDto) {
    return this.auth.register(details);
  }

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Sign in and get a token' })
  @ApiOkResponse({ type: TokenDto })
  @ApiBadRequestResponse({ description: 'A field is missing or not valid' })
  @ApiUnauthorizedResponse({ description: 'The email or password is wrong' })
  login(@Body() details: LoginDto) {
    return this.auth.login(details);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Who is signed in' })
  @ApiOkResponse({ type: ProfileDto })
  @ApiUnauthorizedResponse({ description: 'No token, or it is not valid' })
  me(@Req() request: { user: AuthUser }) {
    return this.auth.profile(request.user.id);
  }
}
