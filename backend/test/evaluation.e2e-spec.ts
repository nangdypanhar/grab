import {
  EvaluationAdapters,
  EvaluationError,
} from '../src/evaluation/contracts.js';
import { EvaluationService } from '../src/evaluation/evaluation.service.js';
import {
  exampleAnalysis,
  exampleEvaluation,
  exampleExtraction,
  exampleSuggestion,
  exampleUnderstanding,
} from '../src/evaluation/examples.js';
import {
  WorkerService,
  WORKER_LIMITS,
} from '../src/evaluation/worker.service.js';
import type { SessionUser } from '../src/identity/sessions.service.js';
import {
  command,
  createApp,
  organizer,
  rideOffer,
  signedIn,
  stageSeq,
  submit,
  type Browser,
  type TestApp,
} from './support/app.js';
import { pdf } from './support/pdf.js';

/* Deterministic, in this process. Each test replaces the step it wants to misbehave */
const healthy = () => ({
  extractor: { extract: async () => structuredClone(exampleExtraction) },
  understanding: {
    understand: async (_: unknown, context: { documentVersion: number }) => {
      const out = structuredClone(exampleUnderstanding);
      for (const entry of Object.values(out.evidence))
        entry.version = context.documentVersion;
      return out;
    },
  },
  evaluator: { evaluate: async () => structuredClone(exampleEvaluation) },
  provider: { analyze: async () => structuredClone(exampleAnalysis) },
  offers: { generate: async () => structuredClone(exampleSuggestion) },
});
const limits = {
  ...WORKER_LIMITS,
  timeoutMs: 2000,
  leaseMs: 4000,
  backoffMs: 0,
};

describe('evaluation worker with synthetic adapters', () => {
  let test: TestApp;
  let reviewer: Browser;
  let owner: Awaited<ReturnType<typeof organizer>>;
  let service: EvaluationService;
  let worker: WorkerService;
  let staff: SessionUser;
  let outsider: SessionUser;
  const adapters = healthy() as unknown as EvaluationAdapters &
    ReturnType<typeof healthy>;

  beforeAll(async () => {
    test = await createApp((builder) =>
      builder.overrideProvider(EvaluationAdapters).useValue(adapters),
    );
    service = test.app.get(EvaluationService);
    worker = test.app.get(WorkerService);
    reviewer = await signedIn(test, 'maly.s@example.com');
    owner = await organizer(test);
    const person = async (email: string): Promise<SessionUser> => {
      const [row] = await test.owner.query(
        `SELECT m.company_id, m.user_id, m.role, u.name FROM company_memberships m
         JOIN users u ON u.id = m.user_id WHERE u.email = $1`,
        [email],
      );
      return {
        companyId: row.company_id,
        userId: row.user_id,
        role: row.role,
        name: row.name,
        org: '',
        email,
        phone: '',
      };
    };
    staff = await person('maly.s@example.com');
    outsider = await person('nita@riverlight.example');
  });
  afterAll(() => test.close());
  beforeEach(() => Object.assign(adapters, healthy()));
  /* Each test starts with an empty queue */
  afterEach(async () => {
    Object.assign(adapters, healthy());
    while (await worker.runOnce(staff.companyId, limits));
  });

  const analyses = async (id: string) =>
    (await reviewer.get(`/api/v1/proposals/${id}`).expect(200)).body.events.filter(
      (e: { type: string }) => e.type === 'analysis',
    );
  const state = async (id: string) =>
    (await reviewer.get(`/api/v1/proposals/${id}`).expect(200)).body.analysis;

  async function addVersion(proposalId: string, version: number) {
    await test.owner.query(
      `INSERT INTO documents (company_id, uploader_id, storage_key, original_name, byte_size, media_type, state, proposal_id, version)
       SELECT company_id, uploader_id, storage_key || '.v' || $2::int, original_name, byte_size, media_type, state, proposal_id, $2::int
       FROM documents WHERE proposal_id = $1 AND version = 1`,
      [proposalId, version],
    );
    const [row] = await test.owner.query(
      'SELECT storage_key, id FROM documents WHERE proposal_id = $1 AND version = $2',
      [proposalId, version],
    );
    const { mkdir, writeFile } = await import('node:fs/promises');
    const path = `.storage/test/${row.storage_key}`;
    await mkdir(path.slice(0, path.lastIndexOf('/')), { recursive: true });
    await writeFile(path, pdf('later version'));
    await test.owner.query(
      `INSERT INTO proposal_events (company_id, proposal_id, type, actor_id, actor_role, actor_name, document_id)
       SELECT company_id, id, 'message', owner_id, 'organizer', 'Test', $2 FROM proposals WHERE id = $1`,
      [proposalId, row.id],
    );
  }

  it('walks all five interfaces and records one completion', async () => {
    const { case: sent } = await submit(owner);
    const [a, b] = await Promise.all([
      service.queue(staff, sent.id, 1),
      service.queue(staff, sent.id, 1),
    ]);
    expect(a.analysisId).toBe(b.analysisId);
    expect(await state(sent.id)).toMatchObject({ status: 'pending' });

    const done = await Promise.all([
      worker.runOnce(staff.companyId, limits),
      worker.runOnce(staff.companyId, limits),
    ]);
    expect(done.filter(Boolean)).toHaveLength(1);
    expect(await analyses(sent.id)).toHaveLength(1);
    expect(await state(sent.id)).toMatchObject({
      status: 'scored',
      score: 54,
      stale: false,
      documentVersion: 1,
      id: a.analysisId,
    });
    const run = await service.getRun(staff, sent.id, a.analysisId);
    expect(run).toMatchObject({
      status: 'succeeded',
      score: 54,
      configVersion: expect.any(Number),
    });
    expect(run.result!.evaluation.criteria).toHaveLength(4);

    // Only Grab's staff can read it
    expect(() =>
      service.queue(
        { ...staff, role: 'organizer', userId: owner.accountId },
        sent.id,
        1,
      ),
    ).toThrow();
    expect(() =>
      service.getRun(
        { ...staff, role: 'organizer', userId: owner.accountId },
        sent.id,
        a.analysisId,
      ),
    ).toThrow();
    await expect(
      service.getRun(outsider, sent.id, a.analysisId),
    ).rejects.toThrow('Not Found');
    await expect(service.queue(outsider, sent.id, 1)).rejects.toThrow(
      'Not Found',
    );
    const { case: other } = await submit(owner);
    await expect(service.getRun(staff, other.id, a.analysisId)).rejects.toThrow(
      'Not Found',
    );
    expect(
      JSON.stringify((await owner.get(`/api/v1/proposals/${sent.id}`)).body),
    ).not.toContain('analysis');
    await command(reviewer, sent.id, 'analysis', { score: 100 }).expect(400);
  });

  it('keeps a zero, a missing score and a failure apart', async () => {
    const run = async () => {
      const { case: sent } = await submit(owner);
      const { analysisId } = await service.queue(staff, sent.id, 1);
      while (await worker.runOnce(staff.companyId, limits));
      return {
        state: await state(sent.id),
        run: await service.getRun(staff, sent.id, analysisId),
        events: await analyses(sent.id),
      };
    };
    const score = (points: number | null, total: number | null) => {
      adapters.evaluator.evaluate = async () => {
        const out = structuredClone(exampleEvaluation);
        out.criteria.forEach((c) => (c.points = 0));
        out.criteria[0].points = points;
        out.score = total;
        return out;
      };
    };
    score(0, 0);
    expect((await run()).state).toMatchObject({ status: 'scored', score: 0 });
    score(null, null);
    expect((await run()).state).toMatchObject({
      status: 'missing',
      score: null,
    });

    // A total that leaves out missing data is not accepted as a score
    score(null, 0);
    const invalid = await run();
    expect(invalid.run).toMatchObject({
      status: 'failed',
      errorCode: 'invalid_output',
    });
    expect(invalid.state).toMatchObject({ status: 'pending' });
    expect(invalid.events).toHaveLength(0);

    Object.assign(adapters, healthy());
    adapters.understanding.understand = async () => {
      const out = structuredClone(exampleUnderstanding);
      out.evidence.crowd.page = 99;
      return out;
    };
    expect((await run()).run.errorCode).toBe('invalid_output');

    Object.assign(adapters, healthy());
    adapters.provider.analyze = async () => {
      throw new Error('secret text from the PDF');
    };
    const failed = await run();
    expect(failed.run).toMatchObject({
      status: 'failed',
      errorCode: 'provider_error',
    });
    expect(JSON.stringify(failed.run)).not.toContain('secret text');

    adapters.provider.analyze = () => new Promise(() => {});
    expect((await run()).run.errorCode).toBe('timeout');

    adapters.extractor.extract = async () => {
      throw new EvaluationError('unavailable');
    };
    const none = await run();
    expect(none.run).toMatchObject({
      status: 'failed',
      errorCode: 'unavailable',
    });
  });

  it('recovers a run whose worker died and lets only the live claim publish', async () => {
    const { case: sent } = await submit(owner);
    const { analysisId } = await service.queue(staff, sent.id, 1);
    const actor = {
      companyId: staff.companyId,
      userId: '00000000-0000-0000-0000-000000000000',
      role: 'worker' as const,
    };
    // Claimed, then the process is gone: the lease runs out
    const dead = (await worker.claim(actor, { ...limits, leaseMs: -1 }))!;
    const alive = (await worker.claim(actor, limits))!;
    expect(alive).toMatchObject({ id: dead.id, attempts: 2 });
    const result = {
      extraction: { pages: 2, warnings: [] },
      understanding: exampleUnderstanding,
      evaluation: exampleEvaluation,
      analysis: exampleAnalysis,
      offer: exampleSuggestion,
    };
    await worker.complete(actor, dead, result);
    expect(await analyses(sent.id)).toHaveLength(0);
    await worker.complete(actor, alive, result);
    await worker.complete(actor, alive, result);
    expect(await analyses(sent.id)).toHaveLength(1);
    expect((await service.getRun(staff, sent.id, analysisId)).status).toBe(
      'succeeded',
    );

    // Dying every time ends the retries
    const { case: next } = await submit(owner);
    const doomed = await service.queue(staff, next.id, 1);
    for (let attempt = 0; attempt < 3; attempt++)
      await worker.claim(actor, { ...limits, leaseMs: -1 });
    expect(await worker.claim(actor, limits)).toBeNull();
    expect(
      await service.getRun(staff, next.id, doomed.analysisId),
    ).toMatchObject({ status: 'failed', errorCode: 'abandoned' });
  });

  it('marks overtaken results stale and keeps the newer one current', async () => {
    const actor = {
      companyId: staff.companyId,
      userId: '00000000-0000-0000-0000-000000000000',
      role: 'worker' as const,
    };
    const result = {
      extraction: { pages: 2, warnings: [] },
      understanding: exampleUnderstanding,
      evaluation: exampleEvaluation,
      analysis: exampleAnalysis,
      offer: exampleSuggestion,
    };
    const { case: sent } = await submit(owner);
    const first = await service.queue(staff, sent.id, 1);
    const slow = (await worker.claim(actor, limits))!;

    await addVersion(sent.id, 2);
    await expect(service.queue(staff, sent.id, 1)).rejects.toThrow(
      'newer version',
    );
    const second = await service.queue(staff, sent.id, 2);
    expect(second.analysisId).not.toBe(first.analysisId);
    expect(await worker.runOnce(staff.companyId, limits)).toBe(true);
    await worker.complete(actor, slow, result);

    expect(await state(sent.id)).toMatchObject({
      id: second.analysisId,
      documentVersion: 2,
      stale: false,
    });
    expect((await service.getRun(staff, sent.id, first.analysisId)).stale).toBe(
      true,
    );
    expect(await analyses(sent.id)).toHaveLength(2);

    // Without a newer result, the late one is shown and marked stale
    const { case: lone } = await submit(owner);
    await service.queue(staff, lone.id, 1);
    const late = (await worker.claim(actor, limits))!;
    await addVersion(lone.id, 2);
    await worker.complete(actor, late, result);
    expect(await state(lone.id)).toMatchObject({
      status: 'scored',
      stale: true,
      documentVersion: 1,
    });
  });

  it('keeps the captured policy and leaves the manual offer path alone', async () => {
    const { case: sent } = await submit(owner);
    const { analysisId } = await service.queue(staff, sent.id, 1);
    const admin = await signedIn(test, 'dara.k@example.com');
    const current = (await admin.get('/api/v1/company/config').expect(200)).body;
    const { version, createdAt: _at, createdBy: _by, ...config } = current;
    await admin
      .post('/api/v1/company/config-versions')
      .send({ baseVersion: version, config })
      .expect(201);
    // The run is still queued and no worker is running: an offer goes out all the same
    await command(reviewer, sent.id, 'offer', {
      terms: rideOffer(),
      expectedStageSeq: stageSeq(sent),
    }).expect(200);
    while (await worker.runOnce(staff.companyId, limits));
    expect(
      (await service.getRun(staff, sent.id, analysisId)).configVersion,
    ).toBe(version);
    await expect(
      test.owner.query('UPDATE evaluation_runs SET score = 1 WHERE id = $1', [
        analysisId,
      ]),
    ).rejects.toThrow();
  });
});
