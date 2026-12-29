import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import type { Request } from 'express';
import { z } from 'zod';
import { originOf } from '../common/http.js';
import { APP_CONFIG, type AppConfig } from '../config/config.js';
import { CurrentUser, SignedIn } from '../identity/access.js';
import { email, name } from '../identity/schemas.js';
import type { SessionUser } from '../identity/sessions.service.js';
import { PeopleService } from './people.service.js';

const inviteSchema = z.strictObject({ name, email });
const accessSchema = z.strictObject({ allowed: z.boolean() });

@Controller({ path: 'people', version: '1' })
export class PeopleController {
  constructor(
    private readonly people: PeopleService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Get()
  @SignedIn('admin')
  @ApiOkResponse({
    schema: {
      type: 'array',
      example: [
        {
          id: '9b1f…',
          role: 'reviewer',
          name: 'Dara K.',
          org: 'Grab',
          email: 'dara.k@example.com',
          phone: '',
          status: 'Active',
          lastActive: '2026-12-27',
        },
      ],
    },
  })
  list(@CurrentUser() user: SessionUser) {
    return this.people.list(user);
  }

  @Post('invitations')
  @HttpCode(204)
  @SignedIn('admin')
  invite(
    @Body({ schema: inviteSchema }) body: z.infer<typeof inviteSchema>,
    @CurrentUser() user: SessionUser,
    @Req() request: Request,
  ) {
    return this.people.invite(user, body, originOf(request, this.config)!);
  }

  @Put(':accountId/access')
  @HttpCode(204)
  @SignedIn('admin')
  access(
    @Param('accountId', ParseUUIDPipe) accountId: string,
    @Body({ schema: accessSchema }) { allowed }: z.infer<typeof accessSchema>,
    @CurrentUser() user: SessionUser,
  ) {
    return this.people.setAccess(user, accountId, allowed);
  }
}
