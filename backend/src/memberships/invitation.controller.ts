import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { Db } from '../database/db.js';
import { AuthProvider } from '../identity/auth-provider.js';
import { PortalService } from '../identity/portal.service.js';
import { email, password } from '../identity/schemas.js';
import { SESSION_EXAMPLE } from '../identity/session.controller.js';
import { SessionsService } from '../identity/sessions.service.js';
import { digest } from '../identity/tokens.js';

const acceptSchema = z.strictObject({
  token: z.string().min(20).max(100),
  email,
  password,
});

@Controller({ path: 'invitations', version: '1' })
export class InvitationController {
  constructor(
    private readonly portals: PortalService,
    private readonly sessions: SessionsService,
    private readonly auth: AuthProvider,
    private readonly db: Db,
  ) {}

  /* The link proves the mailbox, so it may set the password of an account with that email */
  @Post('accept')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @ApiOkResponse({ schema: { example: SESSION_EXAMPLE } })
  async accept(
    @Body({ schema: acceptSchema }) body: z.infer<typeof acceptSchema>,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const portal = await this.portals.of(request);
    const hash = await this.auth.credential(body.password);
    const [{ userId }] = await this.db.anonymous((em) =>
      em.query(
        'SELECT app_private.invitation_redeem($1, $2, $3, $4) AS "userId"',
        [portal.id, digest(body.token), body.email, hash],
      ),
    );
    if (!userId)
      throw new BadRequestException(
        'This invitation is no longer valid for this email. Ask for a new one',
      );
    return this.sessions.start(request, response, portal, userId, 'staff');
  }
}
