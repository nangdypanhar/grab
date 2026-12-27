import { AppError } from '../../shared/api/errors.js';
import { fileDb } from '../../shared/lib/fileDb.js';
import { checkPdf } from './model.js';
import samples from './fixtures.json' with { type: 'json' };

const guard = async (work) => {
  try {
    return await work();
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      'storage',
      'The PDF could not be stored in this browser. Try again.',
    );
  }
};
const mayRead = (session, record) =>
  session.role === 'reviewer' ||
  record.ownerId === session.accountId ||
  record.audience === session.accountId;

/* audience: the account on the other side that may open the file */
export const saveFile = (session, file, audience = null) =>
  guard(async () => {
    await checkPdf(file);
    const id = `doc-${crypto.randomUUID()}`;
    /* The type is set here, so that a renamed file can never open as a web page */
    await fileDb.put(id, {
      blob: new Blob([file], { type: 'application/pdf' }),
      name: file.name,
      ownerId: session.accountId,
      audience,
    });
    return { id, name: file.name, size: file.size };
  });

export const readFile = (session, id) =>
  guard(async () => {
    const record = await fileDb.get(id);
    if (!record || !mayRead(session, record))
      throw new AppError(
        'missing',
        'This PDF is no longer available in this browser',
      );
    return record.blob;
  });

export const removeFile = (session, id) =>
  guard(async () => {
    const record = await fileDb.get(id);
    if (record?.ownerId === session.accountId) await fileDb.remove(id);
  });

export const readSample = (id) => samples[id] ?? null;
