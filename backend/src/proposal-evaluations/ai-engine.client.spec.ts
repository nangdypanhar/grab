import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { ConfigService } from '@nestjs/config';
import { AiEngineClient, AiEngineError } from './ai-engine.client.js';

const file = { originalname: 'សំណើ.pdf', buffer: Buffer.from('%PDF-test') };

describe('AiEngineClient', () => {
  let server: Server;
  let reply: { status: number; body: string };
  let received: { url?: string; body: string };

  beforeEach(async () => {
    server = createServer((request, response) => {
      const chunks: Buffer[] = [];
      request.on('data', (chunk: Buffer) => chunks.push(chunk));
      request.on('end', () => {
        received = { url: request.url, body: Buffer.concat(chunks).toString() };
        response.writeHead(reply.status).end(reply.body);
      });
    });
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve),
    );
  });

  afterEach(() => server.close());

  const client = () => {
    const { port } = server.address() as AddressInfo;
    return new AiEngineClient(
      new ConfigService({ AI_ENGINE_URL: `http://127.0.0.1:${port}` }),
    );
  };

  it('uploads the document and returns the result', async () => {
    const result = { information: {}, evaluation: { overall_score: 45 } };
    reply = { status: 200, body: JSON.stringify(result) };

    await expect(client().evaluate(file)).resolves.toEqual(result);
    expect(received.url).toBe('/evaluate');
    expect(received.body).toContain('filename="សំណើ.pdf"');
    expect(received.body).toContain('%PDF-test');
  });

  it("passes on the engine's reason", async () => {
    reply = { status: 422, body: '{"detail":"No text was found."}' };

    await expect(client().evaluate(file)).rejects.toEqual(
      new AiEngineError('No text was found.'),
    );
  });

  it('hides an unexpected error body', async () => {
    reply = { status: 500, body: 'Traceback: secret' };

    await expect(client().evaluate(file)).rejects.toEqual(
      new AiEngineError('The AI engine could not evaluate the document.'),
    );
  });

  it('reports an engine that is not running', async () => {
    const stopped = client();
    await new Promise((resolve) => server.close(resolve));

    await expect(stopped.evaluate(file)).rejects.toEqual(
      new AiEngineError('The AI engine is not available. Try again later.'),
    );
  });
});
