import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProposalsModule } from '../proposals/proposals.module.js';
import { EvaluationAdapters } from './contracts.js';
import { EvaluationService } from './evaluation.service.js';
import { EvaluationRun } from './run.entity.js';
import { unavailableAdapters } from './unavailable.js';
import { WorkerService } from './worker.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([EvaluationRun]), ProposalsModule],
  providers: [
    EvaluationService,
    WorkerService,
    { provide: EvaluationAdapters, useValue: unavailableAdapters },
  ],
  exports: [EvaluationService, WorkerService],
})
export class EvaluationModule {}
