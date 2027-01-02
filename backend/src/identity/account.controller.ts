import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { Db } from '../database/db.js';
import { CurrentUser, SignedIn } from './access.js';
import { AuthProvider } from './auth-provider.js';
import { PortalService } from './portal.service.js';
import { profileSchema, registerSchema } from './schemas.js';
import { SESSION_EXAMPLE } from './session.controller.js';
import {
  SessionsService,
  sessionView,
  type SessionUser,
} from './sessions.service.js';
import { User } from './user.entity.js';

@Controller({ version: '1' })
export class AccountController {
  constructor(
    private readonly portals: PortalService,
    private readonly sessions: SessionsService,
    private readonly auth: AuthProvider,
    private readonly db: Db,
  ) {}

  /* Public registration creates an organizer and nothing else */
  @Post('accounts')
  @UseGuards(ThrottlerGuard)
  @ApiCreatedResponse({ schema: { example: SESSION_EXAMPLE } })
  async register(
    @Body({ schema: registerSchema }) body: z.infer<typeof registerSchema>,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const portal = await this.portals.of(request);
    const userId = await this.auth.register(body);
    if (!userId)
      throw new ConflictException('An account already uses this email address');
    return this.sessions.start(request, response, portal, userId, 'organizer');
  }

  @Patch('account')
  @SignedIn()
  @ApiOkResponse({ schema: { example: SESSION_EXAMPLE } })
  async update(
    @Body({ schema: profileSchema }) body: z.infer<typeof profileSchema>,
    @CurrentUser() user: SessionUser,
  ) {
    const { email, org, ...rest } = body;
    // Changing it needs a verified mail to the new address, which has no provider yet
    if (email && email !== user.email)
      throw new BadRequestException(
        'The sign-in email cannot be changed here yet',
      );
    // For staff the organization is the company, not a profile field
    const changes = {
      ...rest,
      ...(org && user.role === 'organizer' ? { org } : {}),
    };
    if (Object.keys(changes).length)
      await this.db.as(user, (em) =>
        em.getRepository(User).update({ id: user.userId }, changes),
      );
    return sessionView({ ...user, ...changes });
  }
}
