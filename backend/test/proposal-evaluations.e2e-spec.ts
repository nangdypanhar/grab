import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { Repository } from 'typeorm';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/configure-app.js';
import {
  AiEngineClient,
  AiEngineError,
} from './../src/proposal-evaluations/ai-engine.client.js';
import { ProposalEvaluation } from './../src/proposal-evaluations/proposal-evaluation.entity.js';
import type { ProposalEvaluationResponse } from './../src/proposal-evaluations/proposal-evaluations.service.js';

describe('Proposal evaluations (e2e)', () => {
  let app: INestApplication<App>;
  const evaluate = vi.fn();
  const created: string[] = [];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AiEngineClient)
      .useValue({ evaluate })
      .compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    const rows = app.get<Repository<ProposalEvaluation>>(
      getRepositoryToken(ProposalEvaluation),
    );
    if (created.length) await rows.delete(created);
    await app.close();
  });

  const upload = async (name: string) => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/proposal-evaluations')
      .attach('file', Buffer.from('content'), name)
      .expect(202);
    const body = response.body as ProposalEvaluationResponse;
    created.push(body.id);
    return body;
  };

  const get = async (id: string) => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/proposal-evaluations/${id}`)
      .expect(200);
    return response.body as ProposalEvaluationResponse;
  };

  it('evaluates in the background and stores the result', async () => {
    let finish!: (result: unknown) => void;
    evaluate.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));

    const { id, status, fileName } = await upload('សំណើ.pdf');
    expect(status).toBe('processing');
    expect(fileName).toBe('សំណើ.pdf');
    expect((await get(id)).status).toBe('processing');

    finish({ information: { alerts: [] }, evaluation: { overall_score: 45 } });
    await vi.waitFor(async () =>
      expect(await get(id)).toMatchObject({
        status: 'completed',
        information: { alerts: [] },
        evaluation: { overall_score: 45 },
        error: null,
      }),
    );
  });

  it('keeps processing the queue after a failure', async () => {
    evaluate
      .mockRejectedValueOnce(new AiEngineError('No text was found.'))
      .mockRejectedValueOnce(new Error('internal detail'))
      .mockResolvedValueOnce({ information: {}, evaluation: {} });

    const known = await upload('a.pdf');
    const unknown = await upload('b.docx');
    const good = await upload('c.PPTX');

    await vi.waitFor(async () =>
      expect((await get(good.id)).status).toBe('completed'),
    );
    expect(await get(known.id)).toMatchObject({
      status: 'failed',
      error: 'No text was found.',
    });
    expect(await get(unknown.id)).toMatchObject({
      status: 'failed',
      error: 'The document could not be evaluated.',
    });
  });

  it('rejects bad requests', async () => {
    const server = app.getHttpServer();
    const post = () => request(server).post('/api/v1/proposal-evaluations');

    await post().expect(400);
    await post().attach('file', Buffer.from('x'), 'a.exe').expect(400);
    await post().attach('file', Buffer.alloc(0), 'a.pdf').expect(400);
    await post()
      .attach('file', Buffer.alloc(50 * 1024 * 1024 + 1), 'a.pdf')
      .expect(413);
    await request(server).get('/api/v1/proposal-evaluations/nope').expect(400);
    await request(server)
      .get('/api/v1/proposal-evaluations/00000000-0000-4000-8000-000000000000')
      .expect(404);
  });
});
