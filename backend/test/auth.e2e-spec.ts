import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { Repository } from 'typeorm';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/configure-app.js';
import { User } from './../src/users/user.entity.js';

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  const email = `e2e-${randomUUID()}@example.com`;
  const password = 'password123';
  const account = { name: ' Test Person ', password };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    // Deleting the user also deletes the password hash.
    await app.get<Repository<User>>(getRepositoryToken(User)).delete({ email });
    await app.close();
  });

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
});
