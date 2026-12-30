import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse } from '@nestjs/swagger';
import { z } from 'zod';
import { CurrentUser, SignedIn } from '../identity/access.js';
import type { SessionUser } from '../identity/sessions.service.js';
import { configSchema } from './config.schema.js';
import { ConfigService } from './config.service.js';
import { GRAB_CONFIG } from './defaults.js';

const publishSchema = z.strictObject({
  baseVersion: z.int().positive(),
  config: configSchema,
});
const EXAMPLE = {
  version: 1,
  createdAt: '2026-12-27T00:00:00Z',
  ...GRAB_CONFIG,
};

@Controller({ path: 'company', version: '1' })
export class ConfigController {
  constructor(private readonly configs: ConfigService) {}

  @Get('config')
  @SignedIn('staff')
  @ApiOkResponse({ schema: { example: EXAMPLE } })
  read(@CurrentUser() user: SessionUser) {
    return this.configs.read(user);
  }

  @Get('config-versions')
  @SignedIn('admin')
  @ApiOkResponse({ schema: { type: 'array', example: [EXAMPLE] } })
  history(@CurrentUser() user: SessionUser) {
    return this.configs.history(user);
  }

  @Post('config-versions')
  @SignedIn('admin')
  @ApiCreatedResponse({ schema: { example: { ...EXAMPLE, version: 2 } } })
  publish(
    @Body({ schema: publishSchema }) body: z.infer<typeof publishSchema>,
    @CurrentUser() user: SessionUser,
  ) {
    return this.configs.publish(user, body.baseVersion, body.config);
  }
}
