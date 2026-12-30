import { AppError } from './errors.js';

const BASE = import.meta.env?.VITE_API_URL ?? '/api/v1';

const unreachable = () =>
  new AppError(
    'network',
    'Sorry, we could not connect. Please check your internet and try again',
    { retryable: true },
  );
/* What a proxy answers when the API behind it is down */
const GATEWAY = [502, 503, 504];

/* Every live call goes through here. A failure always surfaces, there is no fallback to sample data */
export async function request(
  path,
  { method = 'GET', body, schema, commandId, as = 'json' } = {},
) {
  const isForm = body instanceof FormData;
  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      credentials: 'include',
      headers: {
        ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
        ...(commandId ? { 'Idempotency-Key': commandId } : {}),
      },
      body: isForm || !body ? body : JSON.stringify(body),
    });
  } catch {
    throw unreachable();
  }
  if (response.status === 404) throw new AppError('not-found', 'Not found');
  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    if (GATEWAY.includes(response.status) && !problem?.message)
      throw unreachable();
    throw new AppError(
      response.status === 401 ? 'unauthorized' : 'server',
      problem?.message ?? 'The server could not complete this. Try again',
      { retryable: response.status >= 500 },
    );
  }
  if (as === 'blob') return response.blob();
  if (response.status === 204) return null;
  let data;
  try {
    data = await response.json();
  } catch {
    throw new AppError(
      'contract',
      'The server sent an answer that this page cannot read',
    );
  }
  if (!schema) return data;
  const parsed = schema.safeParse(data);
  if (!parsed.success)
    throw new AppError(
      'contract',
      'The server sent an answer that this page cannot read',
    );
  return parsed.data;
}
