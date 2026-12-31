import {
  AiEngineClient,
  AiEngineError,
} from './../src/proposal-evaluations/ai-engine.client.js';
import type { ProposalEvaluationResponse } from './../src/proposal-evaluations/proposal-evaluations.service.js';
import {
  browser,
  createApp,
  organizer,
  signedIn,
  type Browser,
  type TestApp,
} from './support/app.js';

describe('Proposal evaluations (e2e)', () => {
  let test: TestApp;
  let staff: Browser;
  const evaluate = vi.fn();

  beforeAll(async () => {
    test = await createApp((builder) =>
      builder.overrideProvider(AiEngineClient).useValue({ evaluate }),
    );
    staff = await signedIn(test, 'maly.s@example.com');
  });

  afterAll(() => test.close());

  const upload = async (name: string) => {
    const response = await staff
      .post('/api/v1/proposal-evaluations')
      .attach('file', Buffer.from('content'), name)
      .expect(202);
    return response.body as ProposalEvaluationResponse;
  };

  const get = async (id: string) => {
    const response = await staff
      .get(`/api/v1/proposal-evaluations/${id}`)
      .expect(200);
    return response.body as ProposalEvaluationResponse;
  };

  it('is for staff only', async () => {
    for (const [agent, status] of [
      [browser(test), 401],
      [await organizer(test), 403],
    ] as const) {
      await agent
        .post('/api/v1/proposal-evaluations')
        .attach('file', Buffer.from('content'), 'a.pdf')
        .expect(status);
      await agent
        .get(`/api/v1/proposal-evaluations/${crypto.randomUUID()}`)
        .expect(status);
    }
    expect(evaluate).not.toHaveBeenCalled();
  });

  it('evaluates in the background and stores the result', async () => {
    let finish!: (result: unknown) => void;
    evaluate.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));

    const { id, status, fileName } = await upload('សំណើ.pdf');
    expect(status).toBe('processing');
    expect(fileName).toBe('សំណើ.pdf');
    expect((await get(id)).status).toBe('processing');

    finish({ information: { alerts: [] }, evaluation: { overall_score: 45 } });
    await vi.waitFor(async () =>
      expect(await get(id)).toMatchObject({
        status: 'completed',
        information: { alerts: [] },
        evaluation: { overall_score: 45 },
        error: null,
      }),
    );
  });

  it('keeps processing the queue after a failure', async () => {
    evaluate
      .mockRejectedValueOnce(new AiEngineError('No text was found.'))
      .mockRejectedValueOnce(new Error('internal detail'))
      .mockResolvedValueOnce({ information: {}, evaluation: {} });

    const known = await upload('a.pdf');
    const unknown = await upload('b.docx');
    const good = await upload('c.PPTX');

    await vi.waitFor(async () =>
      expect((await get(good.id)).status).toBe('completed'),
    );
    expect(await get(known.id)).toMatchObject({
      status: 'failed',
      error: 'No text was found.',
    });
    expect(await get(unknown.id)).toMatchObject({
      status: 'failed',
      error: 'The document could not be evaluated.',
    });
  });

  it('rejects bad requests', async () => {
    const post = () => staff.post('/api/v1/proposal-evaluations');

    await post().expect(400);
    await post().attach('file', Buffer.from('x'), 'a.exe').expect(400);
    await post().attach('file', Buffer.alloc(0), 'a.pdf').expect(400);
    await post()
      .attach('file', Buffer.alloc(50 * 1024 * 1024 + 1), 'a.pdf')
      .expect(413);
    await staff.get('/api/v1/proposal-evaluations/nope').expect(400);
    await staff
      .get('/api/v1/proposal-evaluations/00000000-0000-4000-8000-000000000000')
      .expect(404);
  });
});
