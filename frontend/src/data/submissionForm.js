export const MAX_FILE_SIZE = 10 * 1024 * 1024;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
const PHONE_PATTERN = /^\+?[\d\s()-]+$/;

export const trimContact = form => Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]));

// Returns { field: message } for every invalid field, in the order they appear on screen.
export function validateSubmission(form, file) {
  const { contactName, contactPhone, contactEmail } = trimContact(form);
  const digits = contactPhone.replace(/\D/g, '').length;
  const errors = {};

  if (!contactName) errors.contactName = 'Enter your full name.';

  if (!contactPhone) errors.contactPhone = 'Enter your phone number.';
  else if (!PHONE_PATTERN.test(contactPhone) || digits < 8 || digits > 15) errors.contactPhone = 'Enter a valid phone number, e.g. +855 12 345 678.';

  if (!contactEmail) errors.contactEmail = 'Enter your email address.';
  else if (!EMAIL_PATTERN.test(contactEmail)) errors.contactEmail = 'Enter a valid email address, e.g. you@example.com.';

  if (!file) errors.document = 'Upload your proposal as a PDF.';

  return errors;
}

// Returns an error message, or null when the file is an acceptable PDF.
export async function checkPdf(file) {
  if (!/\.pdf$/i.test(file.name)) return 'Only PDF files are accepted. Export your proposal as a PDF and try again.';
  if (file.size === 0) return 'This file is empty. Choose another PDF.';
  if (file.size > MAX_FILE_SIZE) return 'This file is larger than 10MB. Choose a smaller PDF.';
  try {
    // A renamed Word file still ends in .pdf, so look for the PDF signature, which readers accept anywhere in the first 1KB.
    const head = await file.slice(0, 1024).text();
    return head.includes('%PDF-') ? null : 'This file is not a valid PDF. Export your proposal as a PDF and try again.';
  } catch {
    return 'This file could not be read. Please choose it again.';
  }
}
