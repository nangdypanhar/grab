import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Res,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiHeader, ApiOkResponse } from '@nestjs/swagger';
import type { Response } from 'express';
import { z } from 'zod';
import { CurrentPortal, CurrentUser, SignedIn } from '../identity/access.js';
import type { Portal } from '../identity/portal.service.js';
import type { SessionUser } from '../identity/sessions.service.js';
import {
  AnswerDraftsService,
  answerDraftPatchSchema,
} from './answer-drafts.service.js';
import { CasesService } from './cases.service.js';
import { CommandsService } from './commands.service.js';
import { DraftsService } from './drafts.service.js';
import {
  commandSchema,
  draftPatchSchema,
  submissionSchema,
} from './schemas.js';
import { SubmissionsService } from './submissions.service.js';

const CASE_EXAMPLE = {
  id: '0f4e…',
  ref: 'GP-1041',
  ownerId: '9b1f…',
  name: 'Riverside Food Night',
  org: 'SE Asia Events Co.',
  contact: { name: 'Sari Vong', email: 'sari.vong@example.com', phone: '' },
  date: '',
  stage: 'new',
  submittedAt: '2026-12-27T09:00:00.000Z',
  updatedAt: '2026-12-27T09:00:00.000Z',
  documentOnly: true,
  events: [],
  documents: [],
  offer: null,
  offers: [],
};
const DRAFT_EXAMPLE = {
  submissionId: '2a9c…',
  contact: { phone: '+855 12 345 678' },
  document: { id: '7d0e…', name: 'Food_Night.pdf', size: 48213 },
};

@Controller({ version: '1' })
export class ProposalsController {
  constructor(
    private readonly answerDrafts: AnswerDraftsService,
    private readonly cases: CasesService,
    private readonly commands: CommandsService,
    private readonly drafts: DraftsService,
    private readonly submissions: SubmissionsService,
  ) {}

  /* Nest sends no body for null, and the client reads JSON */
  @Get('proposal-draft')
  @SignedIn('organizer')
  @ApiOkResponse({ schema: { nullable: true, example: DRAFT_EXAMPLE } })
  async draft(@CurrentUser() user: SessionUser, @Res() response: Response) {
    response.json(await this.drafts.read(user));
  }

  @Patch('proposal-draft')
  @SignedIn('organizer')
  @ApiOkResponse({ schema: { example: DRAFT_EXAMPLE } })
  saveDraft(
    @Body({ schema: draftPatchSchema })
    body: z.infer<typeof draftPatchSchema>,
    @CurrentUser() user: SessionUser,
  ) {
    return this.drafts.save(user, body);
  }

  @Post('proposals')
  @SignedIn('organizer')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiCreatedResponse({ schema: { example: CASE_EXAMPLE } })
  submit(
    @Body({ schema: submissionSchema })
    body: z.infer<typeof submissionSchema>,
    @Headers('idempotency-key') key: string | undefined,
    @CurrentUser() user: SessionUser,
    @CurrentPortal() portal: Portal,
  ) {
    if (key !== body.submissionId)
      throw new BadRequestException(
        'The Idempotency-Key header has to equal submissionId',
      );
    return this.submissions.submit(user, portal, body);
  }

  @Get('proposals')
  @SignedIn()
  @ApiOkResponse({ schema: { type: 'array', example: [CASE_EXAMPLE] } })
  list(@CurrentUser() user: SessionUser) {
    return this.cases.list(user);
  }

  @Get('proposals/:id')
  @SignedIn()
  @ApiOkResponse({ schema: { example: CASE_EXAMPLE } })
  one(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: SessionUser,
  ) {
    return this.cases.get(user, id);
  }

  @Post('proposals/:id/events')
  @HttpCode(200)
  @SignedIn()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOkResponse({ schema: { example: CASE_EXAMPLE } })
  command(
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: commandSchema }) body: z.infer<typeof commandSchema>,
    @Headers('idempotency-key') key: string | undefined,
    @CurrentUser() user: SessionUser,
  ) {
    return this.commands.execute(user, id, body.type, body.data, key);
  }

  @Get('proposals/:id/answer-draft')
  @SignedIn('organizer')
  async answerDraft(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: SessionUser,
    @Res() response: Response,
  ) {
    response.json(await this.answerDrafts.read(user, id));
  }

  @Patch('proposals/:id/answer-draft')
  @SignedIn('organizer')
  saveAnswerDraft(
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: answerDraftPatchSchema })
    body: z.infer<typeof answerDraftPatchSchema>,
    @CurrentUser() user: SessionUser,
  ) {
    return this.answerDrafts.save(user, id, body);
  }

  @Delete('proposals/:id/answer-draft')
  @HttpCode(204)
  @SignedIn('organizer')
  deleteAnswerDraft(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: SessionUser,
  ) {
    return this.answerDrafts.remove(user, id);
  }
}
