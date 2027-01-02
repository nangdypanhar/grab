import { NestFactory } from '@nestjs/core';
import { setTimeout as sleep } from 'node:timers/promises';
import { AppModule } from './app.module.js';
import { WorkerService } from './evaluation/worker.service.js';

/* Its own restricted login where one is set up. Read before the database connects */
process.env.DATABASE_RUNTIME_URL =
  process.env.DATABASE_WORKER_URL || process.env.DATABASE_RUNTIME_URL;

const companies = (process.env.WORKER_COMPANY_IDS ?? '')
  .split(',')
  .map((id) => id.trim())
  .filter(Boolean);
if (!companies.length)
  throw new Error('Set WORKER_COMPANY_IDS to the companies to work for');

// No HTTP listener: the same modules, without a server
const app = await NestFactory.createApplicationContext(AppModule);
const worker = app.get(WorkerService);
const stop = new AbortController();
process.once('SIGINT', () => stop.abort());
process.once('SIGTERM', () => stop.abort());

while (!stop.signal.aborted) {
  let worked = false;
  for (const companyId of companies)
    worked = (await worker.runOnce(companyId)) || worked;
  if (!worked)
    await sleep(5000, undefined, { signal: stop.signal }).catch(() => {});
}
await app.close();
