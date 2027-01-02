import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { z } from 'zod';
import { CurrentUser, SignedIn } from '../identity/access.js';
import type { SessionUser } from '../identity/sessions.service.js';
import { NotificationsService } from './notifications.service.js';

const markSchema = z.strictObject({
  ids: z.array(z.string().max(100)).max(500),
});
const EXAMPLE = { ids: ['1c2d…'], before: '1970-01-01' };

@Controller({ path: 'notifications/read', version: '1' })
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @SignedIn()
  @ApiOkResponse({ schema: { example: EXAMPLE } })
  read(@CurrentUser() user: SessionUser) {
    return this.notifications.read(user);
  }

  @Post()
  @HttpCode(200)
  @SignedIn()
  @ApiOkResponse({ schema: { example: EXAMPLE } })
  mark(
    @Body({ schema: markSchema }) { ids }: z.infer<typeof markSchema>,
    @CurrentUser() user: SessionUser,
  ) {
    return this.notifications.mark(user, ids);
  }
}
