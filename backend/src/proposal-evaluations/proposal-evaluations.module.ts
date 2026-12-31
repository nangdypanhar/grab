import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiEngineClient } from './ai-engine.client.js';
import { ProposalEvaluation } from './proposal-evaluation.entity.js';
import { ProposalEvaluationsController } from './proposal-evaluations.controller.js';
import { ProposalEvaluationsService } from './proposal-evaluations.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([ProposalEvaluation])],
  controllers: [ProposalEvaluationsController],
  providers: [ProposalEvaluationsService, AiEngineClient],
  exports: [ProposalEvaluationsService],
})
export class ProposalEvaluationsModule {}
