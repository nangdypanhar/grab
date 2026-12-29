import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Inject,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';
import { z } from 'zod';
import { originOf } from '../common/http.js';
import { APP_CONFIG, type AppConfig } from '../config/config.js';
import { Db } from '../database/db.js';
import { AuthProvider } from './auth-provider.js';
import { Mailer } from './mailer.js';
import { PortalService } from './portal.service.js';
import { passwordLinkSchema, passwordResetSchema } from './schemas.js';
import { digest, newToken } from './tokens.js';

const HOUR = 3_600_000;

@Controller({ version: '1' })
@UseGuards(ThrottlerGuard)
export class PasswordController {
  constructor(
    private readonly portals: PortalService,
    private readonly auth: AuthProvider,
    private readonly mailer: Mailer,
    private readonly db: Db,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /* The same answer whether the address has an account or not */
  @Post('password-links')
  @HttpCode(204)
  async link(
    @Body({ schema: passwordLinkSchema })
    { email }: z.infer<typeof passwordLinkSchema>,
    @Req() request: Request,
  ) {
    await this.portals.of(request);
    const token = newToken();
    const [{ created }] = await this.db.anonymous((em) =>
      em.query('SELECT app_private.reset_create($1, $2, $3) AS created', [
        email,
        digest(token),
        new Date(Date.now() + HOUR),
      ]),
    );
    if (created)
      await this.mailer.send({
        to: email,
        subject: 'Choose a new password',
        text: `Open this link within one hour to choose a new password:\n${originOf(request, this.config)}/reset-password?token=${token}`,
      });
  }

  @Post('password-resets')
  @HttpCode(204)
  async reset(
    @Body({ schema: passwordResetSchema })
    { token, password }: z.infer<typeof passwordResetSchema>,
  ) {
    const hash = await this.auth.credential(password);
    const [{ done }] = await this.db.anonymous((em) =>
      em.query('SELECT app_private.reset_redeem($1, $2) AS done', [
        digest(token),
        hash,
      ]),
    );
    if (!done)
      throw new BadRequestException(
        'This link is no longer valid. Ask for a new one',
      );
  }
}
