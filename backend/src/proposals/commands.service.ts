import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  type OnModuleInit,
} from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { z } from 'zod';
import { RealtimeService } from '../common/realtime.js';
import { Db, isStaff } from '../database/db.js';
import type { SessionUser } from '../identity/sessions.service.js';
import { CasesService } from './cases.service.js';
import { ProposalEvent, type EventType } from './event.entity.js';
import { fingerprint } from './fingerprint.js';
import { lastMove, stageOf, type Stage } from './history.js';
import type { Proposal } from './proposal.entity.js';

export const MOVED_ON =
  'This is no longer possible. The proposal has moved on, reload to see its new state';

export interface CommandContext {
  em: EntityManager;
  user: SessionUser;
  proposal: Proposal;
  events: ProposalEvent[];
  stage: Stage;
  /** seq of the latest entry that moved the stage. */
  stageSeq: number;
}

export interface Command<T = any> {
  type: EventType;
  by: 'organizer' | 'reviewer';
  from: readonly Stage[];
  schema: z.ZodType<T>;
  /** Extra checks and records. Returns what the history entry stores. */
  run(context: CommandContext, data: T): Promise<Record<string, unknown>>;
}

const ALL_STAGES: Stage[] = [
  'new',
  'asked',
  'replied',
  'offer',
  'changes',
  'accepted',
  'declined',
];

/**
 * The only way a submitted case changes. One command writes one history entry, together with
 * whatever it creates, in one transaction.
 */
@Injectable()
export class CommandsService implements OnModuleInit {
  private readonly commands = new Map<string, Command>();

  constructor(
    private readonly db: Db,
    private readonly cases: CasesService,
    private readonly realtime: RealtimeService,
  ) {}

  register<T>(command: Command<T>) {
    this.commands.set(`${command.by}:${command.type}`, command);
  }

  onModuleInit() {
    this.register({
      type: 'assign',
      by: 'reviewer',
      from: ALL_STAGES,
      schema: z.strictObject({}),
      run: async () => ({}),
    });
    this.register({
      type: 'declined',
      by: 'reviewer',
      from: ['new', 'changes'],
      schema: z.strictObject({
        reasons: z.array(z.string().max(200)).max(20).default([]),
        text: z.string().trim().max(4000),
      }),
      run: async (_, data) => data,
    });

    const OPEN: Stage[] = ['new', 'replied', 'changes', 'asked'];
    const messageStages: Stage[] = [...OPEN, 'offer', 'accepted'];

    this.register({
      type: 'message',
      by: 'reviewer',
      from: messageStages,
      schema: z.strictObject({ text: z.string().trim().min(1).max(4000) }),
      run: async (_, data) => data,
    });
    this.register({
      type: 'message',
      by: 'organizer',
      from: messageStages,
      schema: z.strictObject({ text: z.string().trim().min(1).max(4000) }),
      run: async (_, data) => data,
    });
    this.register({
      type: 'asked',
      by: 'reviewer',
      from: OPEN,
      schema: z.strictObject({
        questions: z.array(z.string().trim().min(1).max(2000)).min(1).max(20),
        wantsFile: z.boolean().default(false),
      }),
      run: async (_, data) => data,
    });
    this.register({
      type: 'replied',
      by: 'organizer',
      from: ['asked'],
      schema: z.strictObject({
        answers: z.array(z.string().trim().min(1).max(4000)).min(1),
      }),
      run: async (_, data) => data,
    });
    this.register({
      type: 'note',
      by: 'reviewer',
      from: ALL_STAGES,
      schema: z.strictObject({ text: z.string().trim().min(1).max(4000) }),
      run: async (_, data) => data,
    });
  }

  async execute(
    user: SessionUser,
    proposalId: string,
    type: string,
    data: unknown,
    commandId: string | undefined,
  ) {
    if (!commandId || commandId.length > 100)
      throw new BadRequestException('Send an Idempotency-Key header');
    const by = isStaff(user) ? 'reviewer' : 'organizer';
    const command = this.commands.get(`${by}:${type}`);
    if (!command) {
      const other = by === 'reviewer' ? 'organizer' : 'reviewer';
      if (this.commands.has(`${other}:${type}`))
        throw new ForbiddenException('You are not allowed to do this');
      throw new BadRequestException('This action is not available');
    }
    const parsed = command.schema.safeParse(data);
    if (!parsed.success)
      throw new BadRequestException(
        'Something is missing. Check the form and try again',
      );
    const request = fingerprint({ type, data: parsed.data });

    const result = await this.db.as(user, async (em) => {
      const proposal = await this.cases.lock(em, user, proposalId);
      const events = await this.cases.history(em, user.companyId, proposalId);
      const earlier = events.find(
        (e) => e.commandId === commandId && e.actorId === user.userId,
      );
      if (earlier) {
        if (earlier.requestFingerprint !== request)
          throw new ConflictException(
            'This request key was already used for something else',
          );
        return this.cases.view(em, user, proposalId);
      }
      const stage = stageOf(events);
      if (!command.from.includes(stage)) throw new ConflictException(MOVED_ON);
      const stored = await command.run(
        {
          em,
          user,
          proposal,
          events,
          stage,
          stageSeq: lastMove(events).seq,
        },
        parsed.data,
      );
      const { offerId = null, ...kept } = stored;
      await em.getRepository(ProposalEvent).insert({
        companyId: user.companyId,
        proposalId,
        type: command.type,
        actorId: user.userId,
        actorRole: by,
        actorName: user.name,
        at: new Date(),
        commandId,
        requestFingerprint: request,
        offerId: offerId as string | null,
        data: kept as Record<string, any>,
      });
      return this.cases.view(em, user, proposalId);
    });
    this.realtime.broadcast(proposalId, 'event', {
      type,
      by,
      actor: user.name,
    });
    return result;
  }
}
