/*
 * Exit checks of the backend plan (docs/backend-plan) that the journey tests pass by without
 * asserting.
 */
import { StorageDisk } from '@nestjs/storage';
import { seed } from '../src/cli/seed-data.js';
import { provisionCompany, setStaffRole } from '../src/companies/provision.js';
import { GRAB_CONFIG } from '../src/company-config/defaults.js';
import { Db, type Actor } from '../src/database/db.js';
import { cleanUpDocuments } from '../src/documents/cleanup.js';
import { DocumentsService } from '../src/documents/documents.service.js';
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
import { OWNER_URL, PASSWORD, RUNTIME } from './support/env.js';
import { pdf } from './support/pdf.js';

const RIVERLIGHT = 'riverlight.test';
const tokenIn = (text: string) =>
  new URL(text.split('\n').at(-1)!).searchParams.get('token')!;
const bytes = (agent: Browser, id: string) =>
  agent
    .get(`/api/v1/documents/${id}/content`)
    .buffer()
    .parse((res, done) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => done(null, Buffer.concat(chunks)));
    });
const wait = () => new Promise((done) => setTimeout(done, 500));

describe('exit checks', () => {
  let test: TestApp;
  let admin: Browser;
  let reviewer: Browser;
  let riverlight: Browser;

  beforeAll(async () => {
    test = await createApp();
    admin = await signedIn(test, 'dara.k@example.com');
    reviewer = await signedIn(test, 'maly.s@example.com');
    riverlight = await signedIn(test, 'nita@riverlight.example', RIVERLIGHT);
  });
  afterAll(() => test.close());

  const rows = (sql: string, values: unknown[] = []) =>
    test.owner.query(sql, values);
  const documentsOf = (userId: string) =>
    rows(
      'SELECT id, state, storage_key FROM documents WHERE uploader_id = $1',
      [userId],
    );

  /* Both requests are made to queue behind one row lock, so they really overlap */
  async function together<T>(
    lock: string,
    values: unknown[],
    ...requests: PromiseLike<T>[]
  ) {
    const holder = test.owner.createQueryRunner();
    await holder.startTransaction();
    await holder.query(lock, values);
    const running = requests.map((request) => request.then((r) => r));
    await wait();
    await holder.commitTransaction();
    await holder.release();
    return Promise.all(running);
  }
  const companyLock = (slug: string) =>
    ['SELECT 1 FROM companies WHERE slug = $1 FOR UPDATE', [slug]] as const;

  describe('API boundary', () => {
    it('answers every failure as { message }, also on unknown paths', async () => {
      const missing = await browser(test).get('/api/v1/nothing-here').expect(404);
      expect(missing.type).toBe('application/json');
      expect(missing.body).toEqual({ message: 'Not found' });
      const invalid = await browser(test)
        .post('/api/v1/session')
        .send({ email: 'maly.s@example.com' })
        .expect(400);
      expect(Object.keys(invalid.body)).toEqual(['message']);
      await browser(test).get('/api/v1').expect(200);
    });

    it('answers under /api/v1 only', async () => {
      await browser(test).get('/api/v1/health').expect(200);
      for (const path of ['/', '/health', '/api/health', '/api/session'])
        await browser(test).get(path).expect(404);
    });

    it('refuses a write from another site, evaluations apart', async () => {
      const forged = (path: string) =>
        browser(test).post(path).set('Origin', 'http://evil.test');
      for (const path of [
        'session',
        'accounts',
        'proposals',
        'documents',
        'proposal-evaluations-other',
      ])
        await forged(`/api/v1/${path}`).expect(403);
      // Past the origin check, stopped because there is no file
      await forged('/api/v1/proposal-evaluations').expect(400);
    });

    it('describes health, the cookie and no credential', async () => {
      const { text, body } = await browser(test)
        .get('/api/v1/openapi.json')
        .expect(200);
      expect(Object.keys(body.paths)).toContain('/api/v1/health');
      expect(JSON.stringify(body.components.securitySchemes)).toContain(
        'cookie',
      );
      for (const secret of [PASSWORD, RUNTIME.password, OWNER_URL, 'scrypt'])
        expect(text).not.toContain(secret);
    });

    it('describes exactly the supported routes, uploads and downloads', async () => {
      const { paths } = (await browser(test).get('/api/v1/openapi.json')).body;
      const routes = Object.entries(paths as Record<string, object>)
        .flatMap(([path, methods]) =>
          Object.keys(methods).map((method) => `${method} ${path}`),
        )
        .sort((a, b) => a.localeCompare(b));
      // A controller without a version would answer on /api/... instead
      expect(
        Object.keys(paths).filter((path) => !/^\/api\/v\d+(\/|$)/.test(path)),
      ).toEqual([]);
      expect(routes).toMatchSnapshot();
      expect(paths['/api/v1/documents'].post.requestBody.content).toHaveProperty(
        'multipart/form-data',
      );
      expect(
        paths['/api/v1/documents/{id}/content'].get.responses['200'].content,
      ).toHaveProperty('application/pdf');
      expect(paths['/api/v1/proposals'].get.security).toBeDefined();
      expect(paths['/api/v1/proposals'].get.responses).toHaveProperty('default');
    });
  });

  describe('identity', () => {
    it('refuses an expired session', async () => {
      const owner = await organizer(test);
      await rows(
        `UPDATE sessions SET expires_at = now() - interval '1 second' WHERE user_id = $1`,
        [owner.accountId],
      );
      await owner.get('/api/v1/proposals').expect(401);
      expect((await owner.get('/api/v1/session')).body).toBeNull();
    });

    it('keeps role and company out of reach of the profile', async () => {
      const owner = await organizer(test);
      for (const change of [
        { role: 'admin' },
        { companyId: crypto.randomUUID() },
        { name: 'A', accountId: crypto.randomUUID() },
      ])
        await owner.patch('/api/v1/account').send(change).expect(400);
      expect((await owner.get('/api/v1/session')).body).toMatchObject({
        role: 'organizer',
        accountId: owner.accountId,
      });
    });
  });

  describe('companies and policy', () => {
    it('lets a reviewer read the policy and not administer it', async () => {
      const current = (await reviewer.get('/api/v1/company/config').expect(200))
        .body;
      await reviewer.get('/api/v1/company/config-versions').expect(403);
      await reviewer
        .post('/api/v1/company/config-versions')
        .send({ baseVersion: current.version, config: GRAB_CONFIG })
        .expect(403);
      await reviewer
        .post('/api/v1/people/invitations')
        .send({ name: 'A', email: 'a@example.com' })
        .expect(403);
    });

    it('refuses an expired password link', async () => {
      const owner = await organizer(test);
      await browser(test)
        .post('/api/v1/password-links')
        .send({ email: owner.email })
        .expect(204);
      const token = tokenIn(test.mails.at(-1)!.text);
      await rows(
        `UPDATE password_reset_tokens SET expires_at = now() - interval '1 second' WHERE user_id = $1`,
        [owner.accountId],
      );
      await browser(test)
        .post('/api/v1/password-resets')
        .send({ token, password: 'another-password' })
        .expect(400);
    });

    it('removes access in one company and keeps the other', async () => {
      const email = `both-${Date.now()}@example.com`;
      const join = async (boss: Browser, host?: string) => {
        await boss
          .post('/api/v1/people/invitations')
          .send({ name: 'Two Companies', email })
          .expect(204);
        const agent = browser(test, host);
        const { body } = await agent
          .post('/api/v1/invitations/accept')
          .send({
            token: tokenIn(test.mails.at(-1)!.text),
            email,
            password: PASSWORD,
          })
          .expect(200);
        return { agent, id: body.accountId as string };
      };
      const atGrab = await join(admin);
      const atRiverlight = await join(riverlight, RIVERLIGHT);
      expect(atRiverlight.id).toBe(atGrab.id);
      await admin
        .put(`/api/v1/people/${atGrab.id}/access`)
        .send({ allowed: false })
        .expect(204);
      await atGrab.agent.get('/api/v1/proposals').expect(401);
      await atRiverlight.agent.get('/api/v1/proposals').expect(200);
    });

    it('changes staff roles and keeps one administrator', async () => {
      const change = (email: string, role: 'admin' | 'reviewer') =>
        test.owner.transaction((em) =>
          setStaffRole(em, 'riverlight', email, role),
        );
      await expect(
        change('nita@riverlight.example', 'reviewer'),
      ).rejects.toThrow('at least one administrator');
      await change('oudom@riverlight.example', 'admin');
      const oudom = await signedIn(
        test,
        'oudom@riverlight.example',
        RIVERLIGHT,
      );
      await oudom.get('/api/v1/people').expect(200);

      // Two administrators remove each other at the same moment
      const id = async (agent: Browser) =>
        (await agent.get('/api/v1/session')).body.accountId as string;
      const [nitaId, oudomId] = [await id(riverlight), await id(oudom)];
      const answers = await together(
        ...companyLock('riverlight'),
        riverlight
          .put(`/api/v1/people/${oudomId}/access`)
          .send({ allowed: false }),
        oudom.put(`/api/v1/people/${nitaId}/access`).send({ allowed: false }),
      );
      expect(answers.map((a) => a.status).sort((a, b) => a - b)).toEqual([
        204, 403,
      ]);
      const [{ admins }] = await rows(
        `SELECT count(*)::int AS admins FROM company_memberships m JOIN companies c ON c.id = m.company_id
         WHERE c.slug = 'riverlight' AND m.role = 'admin' AND m.status = 'active'`,
      );
      expect(admins).toBe(1);

      await rows(
        `UPDATE company_memberships SET status = 'active' WHERE user_id IN ($1, $2)`,
        [nitaId, oudomId],
      );
      await change('nita@riverlight.example', 'admin');
      await change('oudom@riverlight.example', 'reviewer');
      riverlight = await signedIn(test, 'nita@riverlight.example', RIVERLIGHT);
    });

    it('publishes one of two simultaneous versions and nothing invalid', async () => {
      const latest = async () =>
        (await riverlight.get('/api/v1/company/config').expect(200)).body;
      const {
        version,
        createdAt: _at,
        createdBy: _by,
        ...config
      } = await latest();
      const publish = (change: object = {}) =>
        riverlight
          .post('/api/v1/company/config-versions')
          .send({ baseVersion: version, config: { ...config, ...change } });

      for (const invalid of [
        { criteria: [{ id: 'audience', name: 'Audience', weight: 90 }] },
        { products: [...config.products, config.products[0]] },
        { products: [{ ...config.products[0], key: 'boat' }] },
      ])
        await publish(invalid).expect(400);
      expect((await latest()).version).toBe(version);

      const answers = await together(
        ...companyLock('riverlight'),
        publish(),
        publish(),
      );
      expect(answers.map((a) => a.status).sort((a, b) => a - b)).toEqual([
        201, 409,
      ]);
      expect((await latest()).version).toBe(version + 1);
    });

    it('seeds and provisions again without touching what was edited', async () => {
      // Every row the seed makes, as it is
      const snapshot = () =>
        rows(`SELECT
          (SELECT json_agg(c ORDER BY c.id) FROM companies c) AS companies,
          (SELECT json_agg(u ORDER BY u.id) FROM users u) AS users,
          (SELECT json_agg(l ORDER BY l.user_id) FROM local_credentials l) AS credentials,
          (SELECT json_agg(m ORDER BY m.id) FROM company_memberships m) AS memberships,
          (SELECT json_agg(v ORDER BY v.id) FROM company_config_versions v) AS versions`);
      const [oudom] = await rows(
        `SELECT u.id, u.name, l.password_hash FROM users u JOIN local_credentials l ON l.user_id = u.id
         WHERE u.email = 'oudom@riverlight.example'`,
      );
      const edit = async (
        company: string,
        name: string,
        hash: string,
        status: string,
      ) => {
        await rows(`UPDATE companies SET name = $1 WHERE slug = 'riverlight'`, [
          company,
        ]);
        await rows('UPDATE users SET name = $1 WHERE id = $2', [
          name,
          oudom.id,
        ]);
        await rows(
          'UPDATE local_credentials SET password_hash = $1 WHERE user_id = $2',
          [hash, oudom.id],
        );
        await rows(
          'UPDATE company_memberships SET status = $1 WHERE user_id = $2',
          [status, oudom.id],
        );
      };
      await edit('Riverlight Renamed', 'Renamed', 'changed', 'disabled');
      const before = await snapshot();
      await test.owner.transaction((em) => seed(em, PASSWORD));
      const { done } = await test.owner.transaction((em) =>
        provisionCompany(em, {
          slug: 'riverlight',
          name: 'Riverlight Events',
          referencePrefix: 'RL',
          admin: { email: 'nita@riverlight.example', name: 'Nita R.' },
          config: GRAB_CONFIG,
        }),
      );
      expect(done).toEqual([]);
      expect(await snapshot()).toEqual(before);
      await edit(
        'Riverlight Events',
        oudom.name,
        oudom.password_hash,
        'active',
      );
    });
  });

  describe('private documents', () => {
    it('takes one file, cleans its name and ignores a forged audience', async () => {
      const owner = await organizer(test);
      const two = await owner
        .post('/api/v1/documents')
        .attach('file', pdf(), 'one.pdf')
        .attach('file', pdf(), 'two.pdf');
      expect(two.status).toBeGreaterThanOrEqual(400);
      expect(two.status).toBeLessThan(500);
      expect(await documentsOf(owner.accountId)).toEqual([]);

      const { body } = await owner
        .post('/api/v1/documents')
        .field('audience', 'staff')
        .attach('file', pdf(), '..\\..\\etc\\<evil>\u202Eplan?.pdf')
        .expect(201);
      expect(body.name).toBe('evilplan.pdf');
      await reviewer.get(`/api/v1/documents/${body.id}/content`).expect(404);
    });

    it('shows an upload that is not submitted to nobody else', async () => {
      const owner = await organizer(test);
      const { body: document } = await upload(owner).expect(201);
      const content = `/api/v1/documents/${document.id}/content`;
      await browser(test).get(content).expect(401);
      await browser(test).delete(`/api/v1/documents/${document.id}`).expect(401);
      for (const other of [
        await organizer(test),
        await organizer(test, RIVERLIGHT),
      ]) {
        await other.get(content).expect(404);
        await other.delete(`/api/v1/documents/${document.id}`).expect(404);
        await other.patch('/api/v1/proposal-draft').send({ document }).expect(404);
      }
      for (const staff of [reviewer, admin, riverlight]) {
        await staff.get(content).expect(404);
        await staff.delete(`/api/v1/documents/${document.id}`).expect(403);
        await staff.patch('/api/v1/proposal-draft').send({ document }).expect(403);
      }
      await owner.get(content).expect(200);
    });

    it('serves the same bytes after the application restarts', async () => {
      const owner = await organizer(test);
      const file = pdf('Restart');
      const { body: document } = await upload(owner, file).expect(201);
      const restarted = await createApp();
      const again = await signedIn(restarted, owner.email);
      const answer = await bytes(again, document.id).expect(200);
      expect((answer.body as Buffer).equals(file)).toBe(true);
      await restarted.close();
    });

    it('leaves nothing usable behind a failed upload, delete or missing file', async () => {
      const store = test.app.get(StorageDisk);
      const owner = await organizer(test);
      const cleanUp = () =>
        test.owner.transaction((em) =>
          cleanUpDocuments(em, store, new Date(Date.now() + 60_000)),
        );

      // Neither the file nor, at first, its removal works
      const put = vi
        .spyOn(store, 'put')
        .mockRejectedValueOnce(new Error('disk'));
      const del = vi
        .spyOn(store, 'delete')
        .mockRejectedValueOnce(new Error('disk'));
      await upload(owner).expect(503);
      put.mockRestore();
      del.mockRestore();
      const [failed] = await documentsOf(owner.accountId);
      expect(failed.state).not.toBe('ready');
      await owner.get(`/api/v1/documents/${failed.id}/content`).expect(404);

      const { body: kept } = await upload(owner).expect(201);
      const stuck = vi
        .spyOn(store, 'delete')
        .mockRejectedValueOnce(new Error('disk'));
      await owner.delete(`/api/v1/documents/${kept.id}`).expect(204);
      stuck.mockRestore();
      await owner.get(`/api/v1/documents/${kept.id}/content`).expect(404);

      const { document: linked } = await submit(owner);
      expect(await cleanUp()).toBeGreaterThanOrEqual(2);
      expect(await cleanUp()).toBe(0);
      await reviewer.get(`/api/v1/documents/${linked.id}/content`).expect(200);
      expect(await documentsOf(owner.accountId)).toEqual([
        expect.objectContaining({ id: linked.id, state: 'ready' }),
      ]);

      const [{ storage_key: key }] = await documentsOf(owner.accountId);
      await store.delete(key);
      await reviewer.get(`/api/v1/documents/${linked.id}/content`).expect(404);
    });
  });

  describe('proposals and offers', () => {
    const contact = {
      name: 'Sari Vong',
      org: 'SE Asia Events',
      email: 'contact@example.com',
      phone: '+855 12 000 100',
    };
    /* A draft with a file, ready to send */
    async function ready(owner: Awaited<ReturnType<typeof organizer>>) {
      const { body: document } = await upload(owner).expect(201);
      const { body: draft } = await owner
        .patch('/api/v1/proposal-draft')
        .send({ document })
        .expect(200);
      const submission = {
        submissionId: draft.submissionId as string,
        contact,
        document,
      };
      const send = (body: object = submission) =>
        owner
          .post('/api/v1/proposals')
          .set('Idempotency-Key', draft.submissionId)
          .send(body);
      return { document, submission, send };
    }

    it('replaces the file of a draft', async () => {
      const owner = await organizer(test);
      const first = await ready(owner);
      const second = await ready(owner);
      expect((await owner.get('/api/v1/proposal-draft')).body.document.id).toBe(
        second.document.id,
      );
      await owner.delete(`/api/v1/documents/${first.document.id}`).expect(204);
    });

    it('takes the owner from the session, never from the request', async () => {
      const owner = await organizer(test);
      const other = await organizer(test);
      const { submission, send } = await ready(owner);
      await send({ ...submission, ownerId: other.accountId }).expect(400);
      await send({
        ...submission,
        contact: { ...contact, email: other.email },
      }).expect(201);
      expect((await other.get('/api/v1/proposals')).body).toEqual([]);
      expect((await other.get('/api/v1/proposal-draft')).body).toBeNull();
    });

    it('keeps the draft when writing the case fails', async () => {
      const owner = await organizer(test);
      const { document, send } = await ready(owner);
      await rows(
        `CREATE FUNCTION public.fail_write() RETURNS trigger LANGUAGE plpgsql AS 'BEGIN RAISE EXCEPTION ''forced''; END'`,
      );
      await rows(
        'CREATE TRIGGER fail_write BEFORE INSERT ON proposal_events FOR EACH ROW EXECUTE FUNCTION public.fail_write()',
      );
      try {
        const failed = await send().expect(500);
        // Nothing of what the database said leaves the server
        expect(failed.body).toEqual({
          message: 'The server could not complete this. Try again',
        });
      } finally {
        await rows('DROP FUNCTION public.fail_write() CASCADE');
      }
      expect((await owner.get('/api/v1/proposals')).body).toEqual([]);
      expect((await owner.get('/api/v1/proposal-draft')).body.document.id).toBe(
        document.id,
      );
      await send().expect(201);
    });

    it('never loses the file when a delete races the submit', async () => {
      const owner = await organizer(test);
      const { document, send } = await ready(owner);
      const documents = test.app.get(DocumentsService) as unknown as {
        assertUnused(...args: unknown[]): Promise<void>;
      };
      const judge = documents.assertUnused.bind(documents);
      let sending!: Promise<Awaited<ReturnType<typeof send>>>;
      // The delete has read the file. The send starts now and gets time to finish
      const spy = vi
        .spyOn(documents, 'assertUnused')
        .mockImplementationOnce(async (...args) => {
          sending = send().then((r) => r);
          await Promise.race([sending, wait()]);
          return judge(...args);
        });
      const removed = await owner.delete(`/api/v1/documents/${document.id}`);
      const sent = await sending;
      spy.mockRestore();
      expect([sent.status, removed.status]).toEqual([201, 409]);
      await reviewer.get(`/api/v1/documents/${document.id}/content`).expect(200);
      const [{ count }] = await rows(
        'SELECT count(*)::int AS count FROM documents WHERE proposal_id = $1',
        [sent.body.id],
      );
      expect(count).toBe(1);
    });

    it('shows the reviewer the same reference, and remembers what was read', async () => {
      const owner = await organizer(test);
      const { case: opened } = await submit(owner);
      const seen = (await reviewer.get(`/api/v1/proposals/${opened.id}`)).body;
      expect([seen.ref, seen.date]).toEqual([opened.ref, '']);
      for (let load = 0; load < 2; load++)
        expect(
          (await reviewer.get('/api/v1/proposals')).body.map(
            (p: { id: string }) => p.id,
          ),
        ).toContain(opened.id);
      const entry = opened.events[0].id;
      await reviewer
        .post('/api/v1/notifications/read')
        .send({ ids: [entry] })
        .expect(200);
      const again = await signedIn(test, 'maly.s@example.com');
      expect((await again.get('/api/v1/notifications/read')).body.ids).toContain(
        entry,
      );
      // Other test files expect this reviewer to have read nothing
      await rows('DELETE FROM notification_reads WHERE event_id = $1', [entry]);
    });

    it('records one outcome for a double click and refuses the offer of another case', async () => {
      const owner = await organizer(test);
      const offered = async () => {
        const { case: opened } = await submit(owner);
        const answer = await command(reviewer, opened.id, 'offer', {
          terms: rideOffer(),
          expectedStageSeq: stageSeq(opened),
        }).expect(200);
        return { id: opened.id as string, offerId: answer.body.offer.id };
      };
      const first = await offered();
      const second = await offered();
      await command(owner, first.id, 'accepted', {
        offerId: second.offerId,
      }).expect(409);
      const key = crypto.randomUUID();
      const accept = () =>
        command(owner, first.id, 'accepted', { offerId: first.offerId }, key);
      const answers = await together(
        'SELECT 1 FROM proposals WHERE id = $1 FOR UPDATE',
        [first.id],
        accept(),
        accept(),
      );
      expect(answers.map((a) => a.status)).toEqual([200, 200]);
      const [{ count }] = await rows(
        `SELECT count(*)::int AS count FROM proposal_events WHERE proposal_id = $1 AND type = 'accepted'`,
        [first.id],
      );
      expect(count).toBe(1);
    });

    it('gives the worker role no way to decide or to read secrets', async () => {
      const db = test.app.get(Db);
      const [row] = await rows(
        `SELECT m.company_id, m.user_id FROM company_memberships m JOIN companies c ON c.id = m.company_id
         WHERE c.slug = 'grab' AND m.role = 'admin' LIMIT 1`,
      );
      const worker: Actor = {
        companyId: row.company_id,
        userId: row.user_id,
        role: 'worker',
      };
      for (const sql of [
        'SELECT * FROM local_credentials',
        'SELECT * FROM sessions',
        'UPDATE proposals SET name = name',
        'DELETE FROM offers',
        'SELECT * FROM proposal_drafts',
      ])
        await expect(db.as(worker, (em) => em.query(sql))).rejects.toThrow(
          /permission denied/,
        );

      const { case: opened } = await submit(await organizer(test));
      await expect(
        db.as(worker, (em) =>
          em.query(
            `INSERT INTO proposal_events (company_id, proposal_id, type, actor_id, actor_role, actor_name)
             VALUES ($1, $2, 'accepted', $3, 'reviewer', 'x')`,
            [worker.companyId, opened.id, worker.userId],
          ),
        ),
      ).rejects.toThrow(/row-level security/);
      await expect(
        db.as(worker, (em) => em.query('INSERT INTO offers DEFAULT VALUES')),
      ).rejects.toThrow(/permission denied/);
    });
  });
});
