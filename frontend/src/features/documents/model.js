import { AppError } from '../../shared/api/errors.js';

export const MAX_BYTES = 1e7;

/* The rules for every PDF, on the first submission and on each new version */
export async function checkPdf(file) {
  if (!/\.pdf$/i.test(file.name))
    throw new AppError('type', 'Choose a PDF file.');
  if (file.size > MAX_BYTES)
    throw new AppError('size', 'Choose a PDF that is 10 MB or smaller.');
  if ((await file.slice(0, 5).text()) !== '%PDF-')
    throw new AppError('type', 'This file could not be read as a PDF.');
}

/* "{who|2,000 students}" marks a passage that the analysis can quote. Returns [text, key] pairs */
export const passages = (text) =>
  text
    .split(/(\{\w+\|[^}]*\})/)
    .filter(Boolean)
    .map((part) => {
      const match = part.match(/^\{(\w+)\|([^}]*)\}$/);
      return match ? [match[2], match[1]] : [part, null];
    });
