import { Db, type Actor } from '../src/database/db.js';
import {
  command,
  createApp,
  organizer,
  signedIn,
  submit,
  type Browser,
  type TestApp,
} from './support/app.js';

const forbidden = [403, 'You are not allowed to do this'];

describe('the steps of an approval', () => {
  let test: TestApp;
  let db: Db;
  let reviewer: Browser;
  let admin: Browser;
  const actors = {} as Record<'reviewer' | 'admin', Actor>;

  beforeAll(async () => {
    test = await createApp();
    db = test.app.get(Db);
    reviewer = await signedIn(test, 'maly.s@example.com');
    admin = await signedIn(test, 'dara.k@example.com');
    for (const [role, agent] of [
      ['reviewer', reviewer],
      ['admin', admin],
    ] as const) {
      const { accountId, companyId } = (await agent.get('/api/session')).body;
      actors[role] = { companyId, userId: accountId, role };
    }
  });
  afterAll(() => test.close());

  /* Writes an entry as the API does, under the policies of that person. The commands come with their own steps */
  const write = (actor: Actor, proposalId: string, type: string) => {
    const isSystem = actor.role === 'worker';
    return db.as(actor, (em) =>
      em.query(
        `INSERT INTO proposal_events (company_id, proposal_id, type, actor_id, actor_role, actor_name, data)
         VALUES ($1, $2, $3, $4, $5, 'SECRET-NAME', '{"reason": "SECRET-REASON"}')`,
        [
          actor.companyId,
          proposalId,
          type,
          isSystem ? null : actor.userId,
          isSystem ? 'system' : actor.role,
        ],
      ),
    );
  };

  it('gives an admin the approval and not the work of a reviewer', async () => {
    const { body: session } = await admin.get('/api/session').expect(200);
    expect(session.role).toBe('reviewer');
    expect(session.permissions).toContain('offers:approve');
    expect(session.permissions).not.toContain('proposals:review');
    expect(session.permissions).not.toContain('offers:write');
  });

  it('answers 403 to an action of another role, before and after its step is built', async () => {
    const owner = await organizer(test);
    const { id } = (await submit(owner)).case;
    const answer = async (agent: Browser, type: string) => {
      const { status, body } = await command(agent, id, type);
      return [status, body.message];
    };
    for (const type of [
      'assign',
      'asked',
      'selected',
      'approval',
      'offer',
      'retained',
      'declined',
      'withdrawn',
      'note',
    ])
      expect([type, ...(await answer(admin, type))]).toEqual([
        type,
        ...forbidden,
      ]);
    for (const type of ['approved', 'refused'])
      for (const agent of [reviewer, owner])
        expect([type, ...(await answer(agent, type))]).toEqual([
          type,
          ...forbidden,
        ]);
    const draft = `/api/proposals/${id}/offer-draft`;
    await admin.get(draft).expect(403);
    await admin
      .put(draft)
      .send({ parts: {}, duties: [], note: '' })
      .expect(403);
    await admin.delete(draft).expect(403);
    // Nothing was written, and an admin still reads the case
    const seen = (await admin.get(`/api/proposals/${id}`).expect(200)).body;
    expect(seen.events).toHaveLength(1);
  });

  it('holds the same line in the database', async () => {
    const { id } = (await submit(await organizer(test))).case;
    const denied = /row-level security/;
    for (const type of ['assign', 'selected', 'approval', 'offer', 'declined'])
      await expect(write(actors.admin, id, type)).rejects.toThrow(denied);
    for (const type of ['approved', 'refused', 'accepted', 'expired'])
      await expect(write(actors.reviewer, id, type)).rejects.toThrow(denied);
    // Nor in the name of the other role
    await expect(
      db.as(actors.admin, (em) =>
        em.query(
          `INSERT INTO proposal_events (company_id, proposal_id, type, actor_id, actor_role, actor_name)
           VALUES ($1, $2, 'selected', $3, 'reviewer', 'x')`,
          [actors.admin.companyId, id, actors.admin.userId],
        ),
      ),
    ).rejects.toThrow(denied);
    // Only the system may leave its name out
    await expect(
      test.owner.query(
        `INSERT INTO proposal_events (company_id, proposal_id, type, actor_role, actor_name)
         VALUES ($1, $2, 'approved', 'admin', 'x')`,
        [actors.admin.companyId, id],
      ),
    ).rejects.toThrow(/check constraint/);
  });

  it('keeps every step inside Grab from the organizer', async () => {
    const owner = await organizer(test);
    const { id } = (await submit(owner)).case;
    const read = async (agent: Browser) =>
      (await agent.get(`/api/proposals/${id}`).expect(200)).body;
    await write(actors.reviewer, id, 'selected');
    const before = await read(owner);
    expect(before.stage).toBe('selected');

    for (const [actor, type] of [
      [actors.reviewer, 'approval'],
      [actors.admin, 'returned'],
      [actors.reviewer, 'approval'],
      [actors.admin, 'approved'],
      [actors.reviewer, 'returned'],
      [actors.reviewer, 'approval'],
    ] as const) {
      await write(actor, id, type);
      for (const agent of [reviewer, admin])
        expect((await read(agent)).stage).toBe(type);
      // Same state, same "last updated", no trace of the entry
      expect(await read(owner)).toEqual(before);
      const listed = (await owner.get('/api/proposals').expect(200)).body;
      expect(listed).toEqual([before]);
    }

    // The bell: an admin hears of the request, the reviewer of the decision, the organizer of neither
    const { events } = await read(reviewer);
    const idOf = (type: string) =>
      events.findLast((e: { type: string }) => e.type === type).id;
    const ids = [idOf('approval'), idOf('approved')];
    const heard = async (agent: Browser) =>
      (
        await agent.post('/api/notifications/read').send({ ids }).expect(200)
      ).body.ids.filter((n: string) => ids.includes(n));
    expect(await heard(admin)).toEqual([ids[0]]);
    expect(await heard(reviewer)).toEqual([ids[1]]);
    expect(await heard(owner)).toEqual([]);

    await write(actors.admin, id, 'refused');
    const closed = await read(owner);
    expect(closed.stage).toBe('refused');
    expect(closed.events.at(-1)).toMatchObject({
      by: 'reviewer',
      actor: { id: '', name: 'Grab' },
    });
    expect(JSON.stringify(closed)).not.toMatch(/SECRET-REASON|"admin"/);
    expect(closed.events.at(-1).actor.name).not.toContain('SECRET');
  });

  it('lets the system close a case without a person', async () => {
    const owner = await organizer(test);
    const { id } = (await submit(owner)).case;
    await write({ ...actors.admin, role: 'worker' }, id, 'expired');
    const seen = (await reviewer.get(`/api/proposals/${id}`)).body;
    expect(seen.stage).toBe('expired');
    expect(seen.events.at(-1)).toMatchObject({
      by: 'system',
      actor: { id: '' },
    });
    // A closed case takes no draft
    await reviewer
      .put(`/api/proposals/${id}/offer-draft`)
      .send({ parts: {}, duties: [], note: '' })
      .expect(409);
  });
});
