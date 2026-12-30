import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Put,
  Query,
  Res,
} from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse, ApiQuery } from '@nestjs/swagger';
import type { Response } from 'express';
import { z } from 'zod';
import { CurrentUser, SignedIn } from '../identity/access.js';
import type { SessionUser } from '../identity/sessions.service.js';
import { OffersService } from './offers.service.js';
import { draftSchema } from './schemas.js';

const EXAMPLE = {
  parts: { ride: { value: 1000, terms: '500 rides at 50% off' } },
  duties: ['logo'],
  note: '',
};

@Controller({ path: 'proposals/:id/offer-draft', version: '1' })
@SignedIn('staff')
export class OffersController {
  constructor(private readonly offers: OffersService) {}

  @Get()
  @ApiQuery({ name: 'kind', enum: ['own'], required: false })
  @ApiOkResponse({ schema: { nullable: true, example: EXAMPLE } })
  async read(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('kind') kind: string | undefined,
    @CurrentUser() user: SessionUser,
    @Res() response: Response,
  ) {
    response.json(await this.offers.readDraft(user, id, kind === 'own'));
  }

  @Put()
  @HttpCode(204)
  @ApiQuery({ name: 'kind', enum: ['own'], required: false })
  @ApiNoContentResponse()
  save(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('kind') kind: string | undefined,
    @Body({ schema: draftSchema }) body: z.infer<typeof draftSchema>,
    @CurrentUser() user: SessionUser,
  ) {
    return this.offers.saveDraft(user, id, kind === 'own', body);
  }

  @Delete()
  @HttpCode(204)
  @ApiNoContentResponse()
  clear(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: SessionUser,
  ) {
    return this.offers.clearDrafts(user, id);
  }
}
