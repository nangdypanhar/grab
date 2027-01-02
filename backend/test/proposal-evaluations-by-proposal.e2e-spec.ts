import { AiEngineClient } from '../src/proposal-evaluations/ai-engine.client.js';
import {
  browser,
  createApp,
  organizer,
  signedIn,
  submit,
  type Browser,
  type TestApp,
} from './support/app.js';

const BASE = '/api/v1/proposal-evaluations';

describe('Evaluation of a proposal (e2e)', () => {
  let test: TestApp;
  let staff: Browser;
  let owner: Browser;
  let id: string;
  const evaluate = vi.fn();
  const read = () => staff.get(`${BASE}/by-proposal/${id}`);
  const settled = (status: string) =>
    vi.waitFor(async () => expect((await read()).body.status).toBe(status));

  beforeAll(async () => {
    evaluate.mockResolvedValue({ information: {}, evaluation: {} });
    test = await createApp((builder) =>
      builder.overrideProvider(AiEngineClient).useValue({ evaluate }),
    );
    staff = await signedIn(test, 'maly.s@example.com');
    owner = await organizer(test);
    id = (await submit(owner)).case.id;
    await settled('completed');
  });
  afterAll(() => test.close());

  it('is for staff of the portal only', async () => {
    await browser(test).get(`${BASE}/by-proposal/${id}`).expect(401);
    await browser(test).post(`${BASE}/retry/${id}`).expect(401);
    await owner.get(`${BASE}/by-proposal/${id}`).expect(403);
    await owner.post(`${BASE}/retry/${id}`).expect(403);
    await staff
      .post(`${BASE}/retry/${id}`)
      .set('Origin', 'http://evil.test')
      .expect(403);
    await staff.get(`${BASE}/by-proposal/${crypto.randomUUID()}`).expect(404);
  });

  it('evaluates an older proposal, and retries a failure', async () => {
    await test.owner.query(
      'DELETE FROM proposal_evaluations WHERE proposal_id = $1',
      [id],
    );
    await read().expect(204);

    evaluate.mockRejectedValueOnce(new Error('internal detail'));
    await staff.post(`${BASE}/retry/${id}`).expect(202);
    await settled('failed');

    await staff.post(`${BASE}/retry/${id}`).expect(202);
    await settled('completed');

    // A finished one is not run again
    const calls = evaluate.mock.calls.length;
    await staff.post(`${BASE}/retry/${id}`).expect(202);
    expect(evaluate.mock.calls.length).toBe(calls);
  });
});
