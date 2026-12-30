import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StoredDocument } from '../documents/document.entity.js';
import { AiEngineClient } from './ai-engine.client.js';
import { ProposalEvaluation } from './proposal-evaluation.entity.js';
import { ProposalEvaluationsController } from './proposal-evaluations.controller.js';
import { ProposalEvaluationsService } from './proposal-evaluations.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([ProposalEvaluation, StoredDocument])],
  controllers: [ProposalEvaluationsController],
  providers: [ProposalEvaluationsService, AiEngineClient],
  exports: [ProposalEvaluationsService],
})
export class ProposalEvaluationsModule {}
