import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';

describe('Auth (e2e)', () => {
  let app: NestExpressApplication;
  const email = `e2e-${randomUUID()}@example.com`;
  const password = 'password123';
  const account = { name: ' Test Person ', password };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  afterAll(() => app.close());

  const post = (path: string, body: object) =>
    request(app.getHttpServer()).post(path).send(body);
  const me = (token?: string) => {
    const call = request(app.getHttpServer()).get('/api/v1/auth/me');
    return token ? call.set('Authorization', `Bearer ${token}`) : call;
  };

  it('registers, signs in and reads the account', async () => {
    const created = await post('/api/v1/auth/register', {
      ...account,
      email: email.toUpperCase(),
    }).expect(201);
    expect(created.body).toEqual({
      id: expect.any(String) as string,
      email,
      name: 'Test Person',

      org: '',
      phone: '',
    });

    await post('/api/v1/auth/register', { ...account, email }).expect(409);

    const login = await post('/api/v1/auth/login', { email, password }).expect(
      200,
    );
    const { access_token } = login.body as { access_token: string };
    const profile = await me(access_token).expect(200);
    expect(profile.body).toEqual(created.body);
  });

  it('refuses wrong details and bad tokens', async () => {
    await post('/api/v1/auth/login', { email, password: 'wrong' }).expect(401);
    await post('/api/v1/auth/login', {
      email: `nobody-${email}`,
      password,
    }).expect(401);
    await post('/api/v1/auth/register', {
      ...account,
      email: 'not-an-email',
      password: 'short',
    }).expect(400);

    await me().expect(401);
    await me('not.a.token').expect(401);
    const jwt = new JwtService();
    const forged = jwt.sign({ sub: randomUUID(), email }, { secret: 'other' });
    await me(forged).expect(401);
    const expired = app
      .get(JwtService, { strict: false })
      .sign({ sub: randomUUID(), email }, { expiresIn: -1 });
    await me(expired).expect(401);
  });

  it('shares its accounts with the cookie sign-in', async () => {
    const portal = (path: string, body: object) =>
      post(path, body)
        .set('Host', 'grab.test')
        .set('Origin', 'http://grab.test');

    const jwtMade = `jwt-${randomUUID()}@example.com`;
    await post('/api/v1/auth/register', { ...account, email: jwtMade }).expect(
      201,
    );
    await portal('/api/session', { email: jwtMade, password }).expect(200);

    const cookieMade = `cookie-${randomUUID()}@example.com`;
    await portal('/api/accounts', {
      name: 'Test Person',
      org: 'Test Events',
      email: cookieMade,
      password: 'a much longer password',
    }).expect(201);
    await post('/api/v1/auth/login', {
      email: cookieMade,
      password: 'a much longer password',
    }).expect(200);
  });
});
