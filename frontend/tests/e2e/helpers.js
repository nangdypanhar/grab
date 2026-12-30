import fs from 'node:fs';
import { expect } from '@playwright/test';

export const PDF = fs.readFileSync(
  new URL('../../public/samples/Riverside_Food_Night.pdf', import.meta.url),
);
export const pdf = (name, buffer = PDF) => ({
  name,
  mimeType: 'application/pdf',
  buffer,
});

/* Signs in through the start page. Everything a test does stays in its own browser context */
export async function enter(page, role, path) {
  await page.goto('/');
  await page
    .getByRole('button', {
      name: role === 'organizer' ? /Sari Vong/ : /Dara K/,
    })
    .click();
  await expect(page).toHaveURL(
    role === 'organizer' ? /\/organizer\/proposals$/ : /\/reviewer$/,
  );
  if (path) await page.goto(path);
}

/* Fails the test when the page throws or logs an error */
export function watch(page) {
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on(
    'console',
    (message) => message.type() === 'error' && problems.push(message.text()),
  );
  return problems;
}

export async function downloadOf(page, trigger) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    trigger.click(),
  ]);
  return {
    name: download.suggestedFilename(),
    bytes: fs.readFileSync(await download.path()),
  };
}

/* Chooses an option of the dropdown with this label */
export async function pick(page, label, option) {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}
