import type { Response } from 'superagent';
import {
  browser,
  command,
  createApp,
  organizer,
  rideOffer,
  signedIn,
  stageSeq,
  submit,
  upload,
  type Browser,
  type TestApp,
} from './support/app.js';
import { pdf } from './support/pdf.js';

const binary = (
  response: Response,
  done: (e: Error | null, body: Buffer) => void,
) => {
  const chunks: Buffer[] = [];
  response.on('data', (chunk: Buffer) => chunks.push(chunk));
  response.on('end', () => done(null, Buffer.concat(chunks)));
};

describe('proposal journey with AI disabled', () => {
  let test: TestApp;
  let reviewer: Browser;
  let admin: Browser;
  let riverlight: Browser;

  beforeAll(async () => {
    test = await createApp();
    reviewer = await signedIn(test, 'maly.s@example.com');
    admin = await signedIn(test, 'dara.k@example.com');
    riverlight = await signedIn(
      test,
      'nita@riverlight.example',
      'riverlight.test',
    );
  });
  afterAll(() => test.close());

  it('takes a PDF to an accepted offer and keeps everyone else out', async () => {
    const sari = await organizer(test);
    const file = pdf('Riverside Food Night');
    const { body: document } = await upload(
      sari,
      file,
      'Riverside_Food_Night.pdf',
    ).expect(201);

    // Nothing is shared before it is submitted
    await reviewer.get(`/api/v1/documents/${document.id}/content`).expect(404);

    expect((await sari.get('/api/v1/proposal-draft').expect(200)).body).toBeNull();
    const first = await sari
      .patch('/api/v1/proposal-draft')
      .send({ contact: { phone: '+855 12 1' } })
      .expect(200);
    const second = await sari
      .patch('/api/v1/proposal-draft')
      .send({ document })
      .expect(200);
    expect(second.body).toEqual({
      submissionId: first.body.submissionId,
      contact: { phone: '+855 12 1' },
      document,
    });
    await sari.delete(`/api/v1/documents/${document.id}`).expect(409);

    const submission = {
      submissionId: first.body.submissionId,
      contact: {
        name: 'Sari Vong',
        org: 'SE Asia Events',
        email: 'sari@example.com',
        phone: '+855 12 1',
      },
      document,
    };
    const send = () =>
      sari
        .post('/api/v1/proposals')
        .set('Idempotency-Key', submission.submissionId)
        .send(submission);
    const [a, b] = await Promise.all([send(), send()]);
    expect([a.status, b.status]).toEqual([201, 201]);
    expect(a.body.id).toBe(b.body.id);
    const id = a.body.id as string;
    expect((await send().expect(201)).body.events).toHaveLength(1);
    await send()
      .send({
        ...submission,
        contact: { ...submission.contact, name: 'Other' },
      })
      .expect(409);
    await sari
      .post('/api/v1/proposals')
      .set('Idempotency-Key', 'another')
      .send(submission)
      .expect(400);
    expect((await sari.get('/api/v1/proposal-draft')).body).toBeNull();

    expect(a.body).toMatchObject({
      name: 'Riverside Food Night',
      org: 'SE Asia Events',
      stage: 'new',
      documentOnly: true,
      date: '',
      offer: null,
      offers: [],
    });
    expect(a.body.ref).toMatch(/^GP-\d+$/);
    expect(a.body).not.toHaveProperty('analysis');
    expect(a.body).not.toHaveProperty('reviewer');

    const queued = (await reviewer.get('/api/v1/proposals').expect(200)).body;
    expect(queued.find((p: { id: string }) => p.id === id)).toMatchObject({
      analysis: { status: 'pending', score: null },
      pendingApproval: null,
    });
    const bytes = await reviewer
      .get(`/api/v1/documents/${document.id}/content`)
      .buffer()
      .parse(binary)
      .expect(200);
    expect(bytes.headers['content-type']).toBe('application/pdf');
    expect(bytes.headers['cache-control']).toBe('no-store');
    expect((bytes.body as Buffer).equals(file)).toBe(true);

    await command(reviewer, id, 'assign').expect(200);
    const seen = (await reviewer.get(`/api/v1/proposals/${id}`)).body;
    expect(seen.reviewer.name).toBe('Maly S.');

    // The bell: only visible news of the other side is remembered
    const sent = seen.events[0].id;
    const marked = await reviewer
      .post('/api/v1/notifications/read')
      .send({
        ids: [sent, sent, seen.events[1].id, 'mock-id', crypto.randomUUID()],
      })
      .expect(200);
    expect(marked.body).toEqual({ ids: [sent], before: '1970-01-01' });
    expect((await admin.get('/api/v1/notifications/read')).body.ids).toEqual([]);
    expect(
      (await sari.post('/api/v1/notifications/read').send({ ids: [sent] })).body
        .ids,
    ).toEqual([]);

    // Manual offer
    await sari.get(`/api/v1/proposals/${id}/offer-draft`).expect(403);
    await sari
      .put(`/api/v1/proposals/${id}/offer-draft`)
      .send({ parts: {}, duties: [], note: '' })
      .expect(403);
    expect(
      (await reviewer.get(`/api/v1/proposals/${id}/offer-draft?kind=own`)).body,
    ).toBeNull();
    const draft = {
      parts: { ride: { value: 0, terms: '' } },
      duties: [],
      note: 'half written',
    };
    await reviewer
      .put(`/api/v1/proposals/${id}/offer-draft?kind=own`)
      .send(draft)
      .expect(204);
    expect(
      (await reviewer.get(`/api/v1/proposals/${id}/offer-draft?kind=own`)).body,
    ).toEqual(draft);
    expect(
      (await reviewer.get(`/api/v1/proposals/${id}/offer-draft`)).body,
    ).toBeNull();

    const seq = stageSeq(seen);
    const offer = (terms: object, expectedStageSeq = seq) =>
      command(reviewer, id, 'offer', { terms, expectedStageSeq });
    await offer({ ...rideOffer(), total: 1 }).expect(409);
    await offer({ ...rideOffer(), approvalId: 'x' }).expect(400);
    await offer({
      parts: { car: { value: 5, terms: '' } },
      duties: [],
      note: '',
      total: 5,
    }).expect(409);
    const cash = await offer({
      parts: { cash: { value: 5, terms: '' } },
      duties: [],
      note: '',
      total: 5,
    }).expect(409);
    expect(cash.body.message).toContain('Cash cannot be sent yet');
    await offer(rideOffer(), seq + 100).expect(409);
    expect(
      (await reviewer.get(`/api/v1/proposals/${id}/offer-draft?kind=own`)).body,
    ).toEqual(draft);

    const key = crypto.randomUUID();
    const body = { terms: rideOffer(), expectedStageSeq: seq };
    const published = await command(reviewer, id, 'offer', body, key).expect(
      200,
    );
    const again = await command(reviewer, id, 'offer', body, key).expect(200);
    expect(again.body.offers).toHaveLength(1);
    await command(
      reviewer,
      id,
      'offer',
      { ...body, terms: rideOffer(2) },
      key,
    ).expect(409);
    expect(published.body.offer).toMatchObject({
      version: 1,
      total: 1000,
      labels: { products: {} },
    });
    expect(
      (await reviewer.get(`/api/v1/proposals/${id}/offer-draft?kind=own`)).body,
    ).toBeNull();

    const offerId = published.body.offer.id;
    await command(sari, id, 'accepted', {
      offerId: crypto.randomUUID(),
    }).expect(409);
    const accepted = await command(sari, id, 'accepted', { offerId }).expect(
      200,
    );
    expect(accepted.body.stage).toBe('accepted');
    await command(sari, id, 'declined', { offerId, text: '' }).expect(409);
    await offer(rideOffer(), stageSeq(accepted.body)).expect(409);

    // Both still see the decision after a reload
    for (const agent of [sari, reviewer]) {
      const view = (await agent.get(`/api/v1/proposals/${id}`)).body;
      expect(view).toMatchObject({
        stage: 'accepted',
        offer: { id: offerId, version: 1 },
      });
    }

    // The manual path asks no model for anything
    expect(
      await test.owner.query(
        'SELECT 1 FROM evaluation_runs WHERE proposal_id = $1',
        [id],
      ),
    ).toEqual([]);

    // Organizer JSON holds nothing internal, at any depth
    const own = JSON.stringify((await sari.get(`/api/v1/proposals/${id}`)).body);
    for (const field of [
      'reviewer',
      'analysis',
      'pendingApproval',
      'budgetNeedsApproval',
      'reasons',
    ])
      expect(own).not.toContain(`"${field}":`);
    expect(own).not.toContain('"type":"assign"');

    // Other organizer, other company: the IDs tell nothing
    const other = await organizer(test);
    for (const agent of [other, riverlight]) {
      await agent.get(`/api/v1/proposals/${id}`).expect(404);
      await agent.get(`/api/v1/documents/${document.id}/content`).expect(404);
      expect((await agent.get('/api/v1/proposals')).body).toEqual([]);
      expect(
        (await agent.post('/api/v1/notifications/read').send({ ids: [sent] })).body
          .ids,
      ).toEqual([]);
    }
    await command(other, id, 'accepted', { offerId }).expect(404);
    await command(riverlight, id, 'assign').expect(404);
    await riverlight
      .put(`/api/v1/proposals/${id}/offer-draft`)
      .send(draft)
      .expect(404);
    await other.delete(`/api/v1/documents/${document.id}`).expect(404);
    await other.patch('/api/v1/proposal-draft').send({ document }).expect(404);
    // A Grab session is not a session of the other portal
    await sari
      .get('/api/v1/proposals')
      .set('Host', 'riverlight.test')
      .set('Origin', 'http://riverlight.test')
      .expect(401);
  });

  it('keeps every sent version and accepts exactly one', async () => {
    const owner = await organizer(test);
    const { case: opened } = await submit(owner);
    const id = opened.id as string;
    const v1 = await command(reviewer, id, 'offer', {
      terms: rideOffer(1000),
      expectedStageSeq: stageSeq(opened),
    }).expect(200);
    const first = v1.body.offer.id;
    const asked = await command(owner, id, 'changes', {
      offerId: first,
      text: 'More rides, please',
    }).expect(200);
    const seq = stageSeq(asked.body);
    // Two reviewers send at once: one version comes of it
    const both = await Promise.all(
      [reviewer, admin].map((agent) =>
        command(agent, id, 'offer', {
          terms: rideOffer(1500),
          expectedStageSeq: seq,
        }),
      ),
    );
    expect(both.map((r) => r.status).sort((a, b) => a - b)).toEqual([200, 409]);
    const view = (await owner.get(`/api/v1/proposals/${id}`)).body;
    expect(
      view.offers.map((o: { version: number; total: number }) => [
        o.version,
        o.total,
      ]),
    ).toEqual([
      [1, 1000],
      [2, 1500],
    ]);
    await command(owner, id, 'accepted', { offerId: first }).expect(409);
    const done = await command(owner, id, 'accepted', {
      offerId: view.offer.id,
    }).expect(200);
    expect(
      done.body.events.filter((e: { type: string }) => e.type === 'accepted'),
    ).toHaveLength(1);
    await expect(
      test.owner.query(`UPDATE offers SET total = 1 WHERE id = $1`, [first]),
    ).rejects.toThrow();
  });

  it('settles an answer racing a new version', async () => {
    const owner = await organizer(test);
    const { case: opened } = await submit(owner);
    const id = opened.id as string;
    const v1 = await command(reviewer, id, 'offer', {
      terms: rideOffer(),
      expectedStageSeq: stageSeq(opened),
    }).expect(200);
    const [accept, replace] = await Promise.all([
      command(owner, id, 'accepted', { offerId: v1.body.offer.id }),
      command(reviewer, id, 'offer', {
        terms: rideOffer(2000),
        expectedStageSeq: stageSeq(v1.body),
      }),
    ]);
    expect([accept.status, replace.status].sort((a, b) => a - b)).toEqual([
      200, 409,
    ]);
  });

  it('declines from both sides without showing internal reasons', async () => {
    const owner = await organizer(test);
    const { case: one } = await submit(owner);
    await command(reviewer, one.id, 'declined', {
      reasons: ['weak-fit'],
      text: 'Not this year',
    }).expect(200);
    const mine = (await owner.get(`/api/v1/proposals/${one.id}`)).body;
    expect(mine.events.at(-1)).toMatchObject({
      type: 'declined',
      text: 'Not this year',
      actor: { id: '' },
    });
    expect(JSON.stringify(mine)).not.toContain('weak-fit');

    const { case: two } = await submit(owner);
    await command(owner, two.id, 'declined', {
      offerId: crypto.randomUUID(),
      text: '',
    }).expect(409);
    const sent = await command(reviewer, two.id, 'offer', {
      terms: rideOffer(),
      expectedStageSeq: stageSeq(two),
    }).expect(200);
    await command(reviewer, two.id, 'declined', {
      reasons: [],
      text: '',
    }).expect(409);
    const refused = await command(owner, two.id, 'declined', {
      offerId: sent.body.offer.id,
      text: '',
      reasons: [],
    }).expect(200);
    expect(refused.body.stage).toBe('declined');
    await reviewer
      .put(`/api/v1/proposals/${two.id}/offer-draft`)
      .send({ parts: {}, duties: [], note: '' })
      .expect(409);
    await command(owner, two.id, 'analysis', { score: 100 }).expect(400);
    await command(reviewer, two.id, 'note', { text: 'x' }).expect(400);
    await command(owner, two.id, 'assign').expect(403);
  });

  it('accepts exactly ten million bytes and rejects one more, and other files', async () => {
    const owner = await organizer(test);
    const exact = pdf('big', 10_000_000);
    expect(exact.length).toBe(10_000_000);
    await upload(owner, exact).expect(201);
    await upload(owner, pdf('big', 10_000_001)).expect(413);
    await upload(owner, Buffer.from('not a pdf')).expect(415);
    await upload(owner, pdf(), 'notes.txt').expect(415);
    await upload(owner, Buffer.alloc(0)).expect(400);
    await upload(reviewer).expect(403);
    const { body } = await upload(owner).expect(201);
    await owner.delete(`/api/v1/documents/${body.id}`).expect(204);
    await owner.get(`/api/v1/documents/${body.id}/content`).expect(404);
  });

  it.each(['before', 'after'])(
    'answers a save that arrives %s the sending has removed the draft',
    async (moment) => {
      const owner = await organizer(test);
      await owner
        .patch('/api/v1/proposal-draft')
        .send({ contact: { phone: '1' } })
        .expect(200);
      const sending = test.owner.createQueryRunner();
      await sending.startTransaction();
      const remove = () =>
        sending.query('DELETE FROM proposal_drafts WHERE owner_id = $1', [
          owner.accountId,
        ]);
      // Removed but not committed yet, or only held so far
      if (moment === 'before') await remove();
      else
        await sending.query(
          'SELECT 1 FROM proposal_drafts WHERE owner_id = $1 FOR UPDATE',
          [owner.accountId],
        );
      const late = owner
        .patch('/api/v1/proposal-draft')
        .send({ contact: { phone: '2' } })
        .then((r) => r);
      await new Promise((done) => setTimeout(done, 1000));
      if (moment === 'after') await remove();
      await sending.commitTransaction();
      await sending.release();
      expect((await late).status).toBe(409);
      expect((await owner.get('/api/v1/proposal-draft')).body).toBeNull();
    },
  );

  it('asks a signed-out browser to sign in', async () => {
    await browser(test).get('/api/v1/proposals').expect(401);
  });
});
