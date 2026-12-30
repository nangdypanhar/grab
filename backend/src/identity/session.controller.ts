import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { Db } from '../database/db.js';
import { AuthProvider } from './auth-provider.js';
import { PortalService, type Portal } from './portal.service.js';
import { signInSchema } from './schemas.js';
import { SessionsService, sessionView } from './sessions.service.js';

export const SESSION_EXAMPLE = {
  accountId: '9b1f…',
  role: 'reviewer',
  name: 'Dara K.',
  org: 'Grab',
  email: 'dara.k@example.com',
  phone: '',
  companyId: '4c2a…',
  permissions: ['proposals:review', 'offers:write'],
};

@Controller({ path: 'session', version: '1' })
export class SessionController {
  constructor(
    private readonly portals: PortalService,
    private readonly sessions: SessionsService,
    private readonly auth: AuthProvider,
    private readonly db: Db,
  ) {}

  /* Signed out is an answer, not a failure: the body is JSON null */
  @Get()
  @ApiOkResponse({ schema: { nullable: true, example: SESSION_EXAMPLE } })
  async read(@Req() request: Request, @Res() response: Response) {
    const portal = await this.portals.of(request);
    const user = await this.sessions.resolve(request, portal);
    response.json(user ? sessionView(user) : null);
  }

  @Post()
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @ApiOkResponse({ schema: { example: SESSION_EXAMPLE } })
  async signIn(
    @Body({ schema: signInSchema }) body: z.infer<typeof signInSchema>,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const portal = await this.portals.of(request);
    const userId = await this.auth.verify(body.email, body.password);
    if (!userId)
      throw new UnauthorizedException('Email or password is not correct');
    return this.sessions.start(
      request,
      response,
      portal,
      userId,
      await this.kindOf(portal, userId),
    );
  }

  @Delete()
  @HttpCode(204)
  async signOut(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.sessions.end(request, response);
  }

  /* Staff of this workspace, or an organizer. Removed staff are refused, not demoted */
  private async kindOf(portal: Portal, userId: string) {
    const [membership] = await this.db.anonymous((em) =>
      em.query('SELECT * FROM app_private.membership_of($1, $2)', [
        portal.id,
        userId,
      ]),
    );
    if (!membership) return 'organizer' as const;
    if (membership.status !== 'active')
      throw new ForbiddenException(
        'This account has no access. Ask an administrator to give it back',
      );
    return 'staff' as const;
  }
}
