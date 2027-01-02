import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/app.setup.js';
import { seed } from '../../src/cli/seed-data.js';
import { databaseOptions } from '../../src/database/database.options.js';
import { Mailer, type Mail } from '../../src/identity/mailer.js';
import { OWNER_URL, PASSWORD } from './env.js';
import { pdf } from './pdf.js';

const entities = Object.values(
  import.meta.glob<Record<string, Function>>('../../src/**/*.entity.ts', {
    eager: true,
  }),
).flatMap((module) =>
  Object.values(module).filter((value) => typeof value === 'function'),
);

export interface TestApp {
  app: NestExpressApplication;
  mails: Mail[];
  /* The table owner: for arranging and inspecting. The app itself never has this */
  owner: DataSource;
  close(): Promise<void>;
}

export async function createApp(
  change: (builder: TestingModuleBuilder) => TestingModuleBuilder = (b) => b,
): Promise<TestApp> {
  const mails: Mail[] = [];
  const owner = await new DataSource({
    ...databaseOptions(OWNER_URL),
    entities,
  }).initialize();
  await owner.transaction((em) => seed(em, PASSWORD));
  const module = await change(
    Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Mailer)
      .useValue({ send: async (mail: Mail) => void mails.push(mail) }),
  ).compile();
  const app = module.createNestApplication<NestExpressApplication>({
    logger: ['fatal'],
  });
  configureApp(app);
  await app.init();
  return {
    app,
    mails,
    owner,
    close: async () => {
      await app.close();
      await owner.destroy();
    },
  };
}

/** A browser on one portal: its own cookies, and the Host and Origin a page there sends. */
export function browser({ app }: TestApp, host = 'grab.test') {
  const agent = request.agent(app.getHttpServer());
  agent.set('Host', host).set('Origin', `http://${host}`);
  return agent;
}
export type Browser = ReturnType<typeof browser>;

export async function signedIn(
  test: TestApp,
  email: string,
  host = 'grab.test',
) {
  const agent = browser(test, host);
  await agent
    .post('/api/v1/session')
    .send({ email, password: PASSWORD })
    .expect(200);
  return agent;
}

let registered = 0;
/** A fresh organizer, so tests do not share drafts or lists. */
export async function organizer(test: TestApp, host = 'grab.test') {
  const agent = browser(test, host);
  const email = `organizer-${process.pid}-${Date.now()}-${++registered}@example.com`;
  const { body } = await agent
    .post('/api/v1/accounts')
    .send({
      name: 'Test Organizer',
      org: 'Test Events',
      email,
      password: PASSWORD,
    })
    .expect(201);
  return Object.assign(agent, { email, accountId: body.accountId as string });
}

export const upload = (
  agent: Browser,
  file = pdf(),
  name = 'Night_Market.pdf',
) => agent.post('/api/v1/documents').attach('file', file, name);

export async function submit(agent: Browser, name = 'Night_Market.pdf') {
  const { body: document } = await upload(agent, pdf(), name).expect(201);
  const { body: draft } = await agent
    .patch('/api/v1/proposal-draft')
    .send({ document })
    .expect(200);
  const submission = {
    submissionId: draft.submissionId as string,
    contact: {
      name: 'Sari Vong',
      org: 'SE Asia Events',
      email: 'contact@example.com',
      phone: '+855 12 000 100',
    },
    document,
  };
  const { body } = await agent
    .post('/api/v1/proposals')
    .set('Idempotency-Key', draft.submissionId)
    .send(submission)
    .expect(201);
  return { case: body, submission, document };
}

export const command = (
  agent: Browser,
  id: string,
  type: string,
  data: object = {},
  key: string = crypto.randomUUID(),
) =>
  agent
    .post(`/api/v1/proposals/${id}/events`)
    .set('Idempotency-Key', key)
    .send({ type, data });

export const stageSeq = (view: { events: { type: string; seq: number }[] }) =>
  view.events.findLast((e) =>
    [
      'sent',
      'asked',
      'replied',
      'offer',
      'changes',
      'accepted',
      'declined',
    ].includes(e.type),
  )!.seq;

export const rideOffer = (value = 1000, note = '') => ({
  parts: { ride: { value, terms: '500 ride codes' } },
  duties: ['logo'],
  note,
  total: value,
});
