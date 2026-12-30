import {
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StoredDocument } from '../documents/document.entity.js';
import { StorageDisk } from '../documents/file-store.js';
import {
  AiEngineClient,
  AiEngineError,
  type ProposalFile,
} from './ai-engine.client.js';
import { ProposalEvaluation } from './proposal-evaluation.entity.js';

@Injectable()
export class ProposalEvaluationsService implements OnApplicationBootstrap {
  private readonly logger = new Logger(ProposalEvaluationsService.name);
  private queue: Promise<void> = Promise.resolve();

  constructor(
    @InjectRepository(ProposalEvaluation)
    private readonly evaluations: Repository<ProposalEvaluation>,
    @InjectRepository(StoredDocument)
    private readonly documents: Repository<StoredDocument>,
    private readonly engine: AiEngineClient,
    private readonly http: HttpAdapterHost,
    private readonly storage: StorageDisk,
  ) {}

  // The queue is in memory, so anything unfinished when the API stopped will never finish.
  async onApplicationBootstrap() {
    // The worker starts the same modules without a server, while the API is still busy
    if (!this.http.httpAdapter) return;
    await this.evaluations.update(
      { status: 'processing' },
      {
        status: 'failed',
        error:
          'The server restarted before this finished. Upload the document again.',
        finishedAt: new Date(),
      },
    );
  }

  /** Saves the evaluation and returns at once; the AI work takes minutes and runs in the background. */
  async start(file: ProposalFile, proposalId?: string): Promise<ProposalEvaluationResponse> {
    const evaluation = await this.evaluations.save(
      this.evaluations.create({ fileName: file.originalname, proposalId: proposalId ?? null }),
    );
    this.queue = this.queue.then(() => this.run(evaluation.id, file));
    return toResponse(evaluation);
  }

  async findOne(id: string): Promise<ProposalEvaluationResponse> {
    const evaluation = await this.evaluations.findOneBy({ id });
    if (!evaluation) throw new NotFoundException('Evaluation not found');
    return toResponse(evaluation);
  }

  async findByProposal(proposalId: string): Promise<ProposalEvaluationResponse | null> {
    const evaluation = await this.evaluations.findOne({
      where: { proposalId },
      order: { createdAt: 'DESC' },
    });
    return evaluation ? toResponse(evaluation) : null;
  }

  async retryByProposal(proposalId: string): Promise<ProposalEvaluationResponse | null> {
    const existing = await this.evaluations.findOne({
      where: { proposalId },
      order: { createdAt: 'DESC' },
    });
    if (!existing || existing.status !== 'failed') return existing ? toResponse(existing) : null;

    const doc = await this.documents.findOneBy({ proposalId });
    if (!doc) return toResponse(existing);

    await this.evaluations.update({ id: existing.id }, {
      status: 'processing',
      error: null,
      finishedAt: null,
    });

    const { body } = await this.storage.get(doc.storageKey);
    const chunks: Buffer[] = [];
    for await (const chunk of body) chunks.push(Buffer.from(chunk));
    const file: ProposalFile = { originalname: doc.originalName, buffer: Buffer.concat(chunks) } as ProposalFile;

    this.queue = this.queue.then(() => this.run(existing.id, file));
    const updated = await this.evaluations.findOneBy({ id: existing.id });
    return toResponse(updated!);
  }

  // Must never reject: that would stop every evaluation queued after this one.
  private async run(id: string, file: ProposalFile) {
    try {
      const { information, evaluation } = await this.engine.evaluate(file);
      await this.evaluations.update(
        { id },
        {
          status: 'completed',
          information,
          evaluation,
          error: null,
          finishedAt: new Date(),
        },
      );
    } catch (error) {
      this.logger.error(`Evaluation ${id} failed`, error);
      await this.evaluations
        .update(
          { id },
          {
            status: 'failed',
            error:
              error instanceof AiEngineError
                ? error.message
                : 'The document could not be evaluated.',
            finishedAt: new Date(),
          },
        )
        .catch((cause: unknown) =>
          this.logger.error(`Could not save the failure of ${id}`, cause),
        );
    }
  }
}

export type ProposalEvaluationResponse = ReturnType<typeof toResponse>;

function toResponse(row: ProposalEvaluation) {
  return {
    id: row.id,
    fileName: row.fileName,
    status: row.status,
    information: row.information ?? null,
    evaluation: row.evaluation ?? null,
    error: row.error ?? null,
    createdAt: row.createdAt,
    finishedAt: row.finishedAt ?? null,
  };
}
