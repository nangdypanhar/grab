import { AppError, isMock, request } from '@/shared/api/index.js';
import { checkPdf } from './model.js';
import { documentSchema } from './schema.js';

/* One entry point for each action. In the demo the bytes stay in IndexedDB, live they go to the backend */
const mock = () => import('./mock.js');

export async function saveFile(session, file, audience) {
  if (isMock) return (await mock()).saveFile(session, file, audience);
  await checkPdf(file);
  const body = new FormData();
  body.append('file', file);
  if (audience) body.append('audience', audience);
  return request('/documents', {
    method: 'POST',
    body,
    schema: documentSchema,
  });
}
export const readFile = async (session, id) =>
  isMock
    ? (await mock()).readFile(session, id)
    : request(`/documents/${id}/content`, { as: 'blob' });
export const removeFile = async (session, id) =>
  isMock
    ? (await mock()).removeFile(session, id)
    : request(`/documents/${id}`, { method: 'DELETE' });
/* Sample text exists in the demo only. A real document has a file */
export const readSample = async (id) =>
  isMock ? (await mock()).readSample(id) : null;

/* The demo can fill in a form for you. The sample is a real PDF and takes the same way as any other file */
export async function saveSampleFile(session, name) {
  const response = await fetch(`/samples/${name}`);
  if (!response.ok)
    throw new AppError(
      'missing',
      'The sample PDF could not be loaded. Try again',
    );
  return saveFile(session, new File([await response.blob()], name));
}
