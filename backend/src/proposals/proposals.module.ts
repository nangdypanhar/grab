import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProposalEvaluationsModule } from '../proposal-evaluations/proposal-evaluations.module.js';
import { AnswerDraft } from './answer-draft.entity.js';
import { AnswerDraftsService } from './answer-drafts.service.js';
import { CasesService } from './cases.service.js';
import { CommandsService } from './commands.service.js';
import { ProposalDraft } from './draft.entity.js';
import { DraftsService } from './drafts.service.js';
import { ProposalEvent } from './event.entity.js';
import { Proposal } from './proposal.entity.js';
import { ProposalsController } from './proposals.controller.js';
import { SubmissionsService } from './submissions.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AnswerDraft,
      Proposal,
      ProposalDraft,
      ProposalEvent,
    ]),
    ProposalEvaluationsModule,
  ],
  controllers: [ProposalsController],
  providers: [
    AnswerDraftsService,
    CasesService,
    CommandsService,
    DraftsService,
    SubmissionsService,
  ],
  exports: [CasesService, CommandsService],
})
export class ProposalsModule {}
