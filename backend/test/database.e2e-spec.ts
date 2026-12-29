import { DataSource } from 'typeorm';
import { Db, type Actor } from '../src/database/db.js';
import { createApp, organizer, submit, type TestApp } from './support/app.js';
import { RUNTIME } from './support/env.js';

describe('database isolation', () => {
  let test: TestApp;
  let db: Db;
  let source: DataSource;
  let grab: Actor;
  let riverlight: Actor;
  let proposalId: string;

  beforeAll(async () => {
    test = await createApp();
    db = test.app.get(Db);
    source = test.app.get(DataSource);
    proposalId = (await submit(await organizer(test))).case.id;
    const staff = async (slug: string): Promise<Actor> => {
      const [row] = await test.owner.query(
        `SELECT m.company_id, m.user_id, m.role FROM company_memberships m
         JOIN companies c ON c.id = m.company_id WHERE c.slug = $1 AND m.role = 'admin'`,
        [slug],
      );
      return { companyId: row.company_id, userId: row.user_id, role: row.role };
    };
    grab = await staff('grab');
    riverlight = await staff('riverlight');
  });
  afterAll(() => test.close());

  it('runs as a login that owns nothing and cannot bypass the policies', async () => {
    const [me] = await source.query(
      'SELECT current_user AS name, rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user',
    );
    expect(me).toEqual({
      name: RUNTIME.user,
      rolsuper: false,
      rolbypassrls: false,
    });
  });

  it('has row level security on every table and gives the Supabase roles nothing', async () => {
    const open = await test.owner.query(
      `SELECT relname FROM pg_class WHERE relnamespace = 'public'::regnamespace AND relkind = 'r' AND NOT relrowsecurity`,
    );
    expect(open).toEqual([]);
    const granted = await test.owner.query(
      `SELECT table_name, grantee FROM information_schema.role_table_grants WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated')`,
    );
    expect(granted).toEqual([]);
  });

  it('shows nothing without a tenant context', async () => {
    for (const table of [
      'companies',
      'proposals',
      'proposal_events',
      'documents',
      'offers',
      'evaluation_runs',
    ]) {
      const rows = await db
        .anonymous((em) => em.query(`SELECT count(*)::int AS n FROM ${table}`))
        .catch(() => [{ n: 0 }]);
      expect([table, rows[0].n]).toEqual([table, 0]);
    }
  });

  it('keeps companies apart even without a filter, on reused connections', async () => {
    const count = (actor: Actor) =>
      db.as(actor, (em) =>
        em.query('SELECT id FROM proposals WHERE id = $1', [proposalId]),
      );
    for (let round = 0; round < 5; round++) {
      expect(await count(grab)).toHaveLength(1);
      expect(await count(riverlight)).toHaveLength(0);
      await expect(
        db.as(grab, () => Promise.reject(new Error('rolled back'))),
      ).rejects.toThrow();
    }
    // Nothing of the last transaction stays on the pooled connection
    const [left] = await source.query(
      `SELECT current_user AS name, NULLIF(current_setting('app.company_id', true), '') AS company`,
    );
    expect(left).toEqual({ name: RUNTIME.user, company: null });
  });

  it('refuses writes across companies and into history', async () => {
    await expect(
      db.as(riverlight, (em) =>
        em.query(
          `INSERT INTO proposal_events (company_id, proposal_id, type, actor_id, actor_role, actor_name)
           VALUES ($1, $2, 'assign', $3, 'reviewer', 'x')`,
          [riverlight.companyId, proposalId, riverlight.userId],
        ),
      ),
    ).rejects.toThrow();
    for (const table of ['proposals', 'proposal_events'])
      await expect(
        db.as(grab, (em) => em.query(`DELETE FROM ${table}`)),
      ).rejects.toThrow();
    // Even the uploader cannot remove a submitted file
    const [file] = await test.owner.query(
      'SELECT id, company_id, uploader_id FROM documents WHERE proposal_id = $1',
      [proposalId],
    );
    const uploader: Actor = {
      companyId: file.company_id,
      userId: file.uploader_id,
      role: 'organizer',
    };
    await expect(
      db.as(uploader, (em) =>
        em.query('DELETE FROM documents WHERE id = $1', [file.id]),
      ),
    ).rejects.toThrow();
    await expect(
      test.owner.query('DELETE FROM proposal_events'),
    ).rejects.toThrow();
    await expect(
      test.owner.query('UPDATE proposals SET name = $1', ['x']),
    ).rejects.toThrow();
    await expect(
      db.as(grab, (em) => em.query('SELECT * FROM local_credentials')),
    ).rejects.toThrow();
  });
});
