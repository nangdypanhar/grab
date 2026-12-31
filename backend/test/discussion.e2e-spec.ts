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

describe('Discussion (e2e)', () => {
  let test: TestApp;
  let reviewer: Browser;

  beforeAll(async () => {
    test = await createApp();
    reviewer = await signedIn(test, 'maly.s@example.com');
  });
  afterAll(() => test.close());

  const asked = async () => {
    const owner = await organizer(test);
    const { id } = (await submit(owner)).case;
    const { body } = await command(reviewer, id, 'asked', {
      questions: ['How many guests?'],
      wantsFile: false,
    }).expect(200);
    return { owner, id, view: body };
  };

  it('carries messages, questions and answers, and keeps notes from the organizer', async () => {
    const { owner, id } = await asked();
    await command(reviewer, id, 'message', { text: 'Hello' }).expect(200);
    await command(reviewer, id, 'note', { text: 'Internal only' }).expect(200);
    await owner
      .patch(`/api/v1/proposals/${id}/answer-draft`)
      .send({ askedId: 'x', answers: ['50'] })
      .expect(200);
    const { body } = await command(owner, id, 'replied', {
      answers: ['500'],
    }).expect(200);
    expect(body.stage).toBe('replied');
    expect(body.answered).toEqual({
      questions: ['How many guests?'],
      answers: ['500'],
    });
    const text = JSON.stringify(body);
    expect(text).toContain('Hello');
    expect(text).not.toContain('Internal only');
  });

  it('lets the reviewer offer or decline after asking', async () => {
    for (const answer of [false, true]) {
      for (const decision of ['offer', 'declined']) {
        const { owner, id, view } = await asked();
        const seen = answer
          ? (await command(owner, id, 'replied', { answers: ['500'] })).body
          : view;
        await command(
          reviewer,
          id,
          decision,
          decision === 'offer'
            ? { terms: rideOffer(), expectedStageSeq: stageSeq(seen) }
            : { reasons: [], text: 'Not this time' },
        ).expect(200);
      }
    }
  });
});
