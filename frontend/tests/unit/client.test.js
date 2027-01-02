import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { request } from '../../src/shared/api/client.js';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});
const answer = (body, status) => {
  globalThis.fetch = async () => new Response(body, { status });
};

test('no answer and a proxy without the API behind it both mean: not reachable', async () => {
  globalThis.fetch = async () => {
    throw new TypeError('Failed to fetch');
  };
  await assert.rejects(request('/x'), { code: 'network', retryable: true });
  for (const status of [502, 503, 504]) {
    answer('', status);
    await assert.rejects(request('/x'), { code: 'network', retryable: true });
  }
});

test('an error that the API explains keeps its own message', async () => {
  answer(JSON.stringify({ message: 'File storage is not available' }), 503);
  await assert.rejects(request('/x'), {
    code: 'server',
    message: 'File storage is not available',
  });
  answer('', 500);
  await assert.rejects(request('/x'), { code: 'server', retryable: true });
});
