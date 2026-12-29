import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';

const require = createRequire(import.meta.url);
const PDFJS = pathToFileURL(
  require.resolve('pdfjs-dist/legacy/build/pdf.mjs'),
).href;
export const MAX_PAGES = 500;
const TIMEOUT_MS = 15_000;
/* A few hundred compressed kilobytes can expand to gigabytes */
const MEMORY_BYTES = 512 * 1024 * 1024;

/*
 * Plain script for a throwaway thread, so a hostile file cannot block the API. The thread's heap
 * limit does not cover the decoded streams, which live outside it: the parent watches the memory
 * of the process and ends the thread.
 */
const PARSE = `
const { parentPort, workerData } = require('node:worker_threads');
(async () => {
  const pdfjs = await import(workerData.pdfjs);
  const task = pdfjs.getDocument({
    data: workerData.bytes,
    isEvalSupported: false,
    disableFontFace: true,
    useSystemFonts: false,
    stopAtErrors: true,
    verbosity: 0,
  });
  const pdf = await task.promise;
  if (pdf.numPages > workerData.maxPages) return parentPort.postMessage('pages');
  await pdf.getPage(1);
  await pdf.getPage(pdf.numPages);
  parentPort.postMessage('ok');
})().catch((error) =>
  parentPort.postMessage(error?.name === 'PasswordException' ? 'password' : 'broken'));
`;

export type PdfVerdict = 'ok' | 'broken' | 'password' | 'pages' | 'busy';

const MAX_IN_LINE = 5;
const inLine = new Set<string>();
let queue: Promise<unknown> = Promise.resolve();

/** Reads the structure of a PDF. A name and a MIME type prove nothing. */
export function inspectPdf(
  file: Buffer,
  uploader: string,
): Promise<PdfVerdict> {
  if (file.subarray(0, 5).toString('latin1') !== '%PDF-')
    return Promise.resolve('broken');
  // One file of a person at a time and a short line, so nobody can hold up everyone else
  if (inLine.has(uploader) || inLine.size >= MAX_IN_LINE)
    return Promise.resolve('busy');
  inLine.add(uploader);
  // shortcut: one file at a time, so the growth in memory is that file's. Parse in separate
  // processes with their own limit when uploads have to run side by side
  const verdict = queue
    .then(() => parse(file))
    .finally(() => inLine.delete(uploader));
  // A failure must not stop the files behind it
  queue = verdict.catch(() => {});
  return verdict;
}

function parse(file: Buffer): Promise<PdfVerdict> {
  return new Promise((done) => {
    const before = process.memoryUsage.rss();
    const bytes = new Uint8Array(file);
    const worker = new Worker(PARSE, {
      eval: true,
      workerData: { pdfjs: PDFJS, bytes, maxPages: MAX_PAGES },
      resourceLimits: { maxOldGenerationSizeMb: 256 },
      stdout: true,
      stderr: true,
    });
    let finished = false;
    const finish = (verdict: PdfVerdict) => {
      // Ending the thread fires "exit", which must not replace the verdict
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      clearInterval(watch);
      // The next file starts when the memory of this one is free again
      void worker.terminate().finally(() => done(verdict));
    };
    const watch = setInterval(() => {
      if (process.memoryUsage.rss() - before > MEMORY_BYTES) finish('broken');
    }, 20);
    const timer = setTimeout(() => finish('broken'), TIMEOUT_MS);
    worker.once('message', finish);
    worker.once('error', () => finish('broken'));
    worker.once('exit', () => finish('broken'));
  });
}
