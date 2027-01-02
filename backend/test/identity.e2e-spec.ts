import { JwtService } from '@nestjs/jwt';
import { provisionCompany } from '../src/companies/provision.js';
import { GRAB_CONFIG } from '../src/company-config/defaults.js';
import { digest } from '../src/identity/tokens.js';
import {
  browser,
  createApp,
  organizer,
  signedIn,
  submit,
  type Browser,
  type TestApp,
} from './support/app.js';
import { PASSWORD } from './support/env.js';

const tokenIn = (text: string) =>
  new URL(text.split('\n').at(-1)!).searchParams.get('token')!;

describe('accounts, people and company configuration', () => {
  let test: TestApp;
  let admin: Browser;

  beforeAll(async () => {
    test = await createApp();
    admin = await signedIn(test, 'dara.k@example.com');
  });
  afterAll(() => test.close());

  it('answers the session question and refuses bad sign-ins', async () => {
    const visitor = browser(test);
    expect((await visitor.get('/api/v1/session').expect(200)).body).toBeNull();
    await visitor.get('/api/v1/health').expect(200, { status: 'ok' });
    await visitor
      .post('/api/v1/session')
      .send({ email: 'maly.s@example.com', password: 'wrong-password' })
      .expect(401);
    await visitor
      .post('/api/v1/session')
      .send({ email: 'nobody@example.com', password: PASSWORD })
      .expect(401);
    await visitor.get('/api/v1/session').set('Host', 'unknown.test').expect(404);
    // Writing needs an Origin that is this portal
    await visitor
      .post('/api/v1/session')
      .set('Origin', 'http://evil.test')
      .send({ email: 'maly.s@example.com', password: PASSWORD })
      .expect(403);

    const signedInResponse = await visitor
      .post('/api/v1/session')
      .send({ email: ' Maly.S@example.com ', password: PASSWORD })
      .expect(200);
    expect(signedInResponse.body).toMatchObject({
      role: 'reviewer',
      org: 'Grab',
      permissions: ['proposals:review', 'offers:write'],
    });
    const cookie = String(signedInResponse.headers['set-cookie']);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    await visitor.delete('/api/v1/session').expect(204);
    await visitor
      .get('/api/v1/proposals')
      .set('Cookie', cookie.split(';')[0])
      .expect(401);
  });

  it('accepts a session cookie only with our signature', async () => {
    const visitor = browser(test);
    const response = await visitor
      .post('/api/v1/session')
      .send({ email: 'maly.s@example.com', password: PASSWORD })
      .expect(200);
    const token = String(response.headers['set-cookie']).match(
      /grab_session=([^;]+)/,
    )![1];
    const jwt = new JwtService();
    expect(jwt.decode(token)).toMatchObject({ sub: response.body.accountId });

    // The same claims under another key, stored as if it were a real session
    const forged = jwt.sign(jwt.decode(token), { secret: 'some other key' });
    await test.owner.query(
      'UPDATE sessions SET token_digest = $1 WHERE token_digest = $2',
      [digest(forged), digest(token)],
    );
    await browser(test)
      .get('/api/v1/session')
      .set('Cookie', `grab_session=${forged}`)
      .expect(200, 'null');
  });

  it('registers organizers only and keeps privilege fields out', async () => {
    const owner = await organizer(test);
    const taken = {
      name: 'A',
      org: 'B',
      email: owner.email,
      password: PASSWORD,
    };
    await browser(test).post('/api/v1/accounts').send(taken).expect(409);
    await browser(test)
      .post('/api/v1/accounts')
      .send({ ...taken, email: 'x@example.com', role: 'admin' })
      .expect(400);
    await owner.get('/api/v1/people').expect(403);
    await owner.get('/api/v1/company/config').expect(403);
    await owner
      .patch('/api/v1/account')
      .send({ email: 'new@example.com' })
      .expect(400);

    const { case: sent } = await submit(owner);
    const updated = await owner
      .patch('/api/v1/account')
      .send({ name: 'Renamed', org: 'New Org', phone: '012 345 678' })
      .expect(200);
    expect(updated.body).toMatchObject({ name: 'Renamed', org: 'New Org' });
    // The submitted contact is a record of what was sent
    expect((await owner.get(`/api/v1/proposals/${sent.id}`)).body).toMatchObject({
      org: 'SE Asia Events',
      contact: { name: 'Sari Vong' },
    });
  });

  it('resets a password without saying whether an account exists', async () => {
    const owner = await organizer(test);
    const before = test.mails.length;
    await browser(test)
      .post('/api/v1/password-links')
      .send({ email: 'nobody@example.com' })
      .expect(204);
    expect(test.mails).toHaveLength(before);
    await browser(test)
      .post('/api/v1/password-links')
      .send({ email: owner.email })
      .expect(204);
    const token = tokenIn(test.mails.at(-1)!.text);
    const reset = { token, password: 'another-password' };
    await browser(test).post('/api/v1/password-resets').send(reset).expect(204);
    await browser(test).post('/api/v1/password-resets').send(reset).expect(400);
    await owner.get('/api/v1/proposals').expect(401);
    await browser(test)
      .post('/api/v1/session')
      .send({ email: owner.email, password: 'another-password' })
      .expect(200);
  });

  it('invites a reviewer, removes and restores access', async () => {
    const email = `invitee-${Date.now()}@example.com`;
    await admin
      .post('/api/v1/people/invitations')
      .send({ name: 'New Reviewer', email })
      .expect(204);
    await admin
      .post('/api/v1/people/invitations')
      .send({ name: 'New Reviewer', email })
      .expect(409);
    const token = tokenIn(test.mails.at(-1)!.text);
    const invited = (await admin.get('/api/v1/people').expect(200)).body.find(
      (p: { email: string }) => p.email === email,
    );
    expect(invited.status).toBe('Invited');

    const reviewer = browser(test);
    const accept = { token, email, password: PASSWORD };
    await browser(test, 'riverlight.test')
      .post('/api/v1/invitations/accept')
      .send(accept)
      .expect(400);
    await reviewer
      .post('/api/v1/invitations/accept')
      .send({ ...accept, email: 'other@example.com' })
      .expect(400);
    const { body: session } = await reviewer
      .post('/api/v1/invitations/accept')
      .send(accept)
      .expect(200);
    await reviewer.post('/api/v1/invitations/accept').send(accept).expect(400);
    await reviewer.get('/api/v1/proposals').expect(200);
    await reviewer.get('/api/v1/people').expect(403);

    await admin
      .put(`/api/v1/people/${session.accountId}/access`)
      .send({ allowed: false })
      .expect(204);
    await reviewer.get('/api/v1/proposals').expect(401);
    await browser(test)
      .post('/api/v1/session')
      .send({ email, password: PASSWORD })
      .expect(403);
    await admin
      .put(`/api/v1/people/${session.accountId}/access`)
      .send({ allowed: true })
      .expect(204);
    await reviewer.get('/api/v1/proposals').expect(401);
    await signedIn(test, email);

    const me = (await admin.get('/api/v1/session')).body.accountId;
    await admin
      .put(`/api/v1/people/${me}/access`)
      .send({ allowed: false })
      .expect(403);
    const riverlight = await signedIn(
      test,
      'nita@riverlight.example',
      'riverlight.test',
    );
    await riverlight
      .put(`/api/v1/people/${session.accountId}/access`)
      .send({ allowed: false })
      .expect(404);
  });

  it('takes a self-registered account away from whoever made it before it becomes an administrator', async () => {
    const squatter = await organizer(test);
    const { done } = await test.owner.transaction((em) =>
      provisionCompany(em, {
        slug: 'squatted',
        name: 'Squatted',
        referencePrefix: 'SQ',
        admin: { email: squatter.email, name: 'Real Owner' },
        config: GRAB_CONFIG,
      }),
    );
    expect(done.join()).toContain('remove the password');
    await squatter.get('/api/v1/proposals').expect(401);
    await browser(test)
      .post('/api/v1/session')
      .send({ email: squatter.email, password: PASSWORD })
      .expect(401);
  });

  it('publishes configuration versions and refuses a stale one', async () => {
    const current = (await admin.get('/api/v1/company/config').expect(200)).body;
    const { version, createdAt: _at, createdBy: _by, ...config } = current;
    const publish = () =>
      admin
        .post('/api/v1/company/config-versions')
        .send({ baseVersion: version, config });
    expect((await publish().expect(201)).body.version).toBe(version + 1);
    await publish().expect(409);
    const history = (
      await admin.get('/api/v1/company/config-versions').expect(200)
    ).body;
    expect(history.at(-1).version).toBe(1);
    await expect(
      test.owner.query('UPDATE company_config_versions SET version = 99'),
    ).rejects.toThrow();
    expect((await admin.get('/api/v1/company').expect(200)).body).toMatchObject({
      slug: 'grab',
    });
  });

  it('documents every route and no analysis route', async () => {
    const { paths } = (await browser(test).get('/api/v1/openapi.json').expect(200))
      .body;
    for (const path of [
      '/api/v1/session',
      '/api/v1/documents/{id}/content',
      '/api/v1/proposals/{id}/events',
      '/api/v1/proposals/{id}/offer-draft',
      '/api/v1/notifications/read',
    ])
      expect(Object.keys(paths)).toContain(path);
    expect(Object.keys(paths).filter((p) => p.includes('analys'))).toEqual([]);
  });
});
