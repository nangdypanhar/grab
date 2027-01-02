import { expect, test } from '@playwright/test';
import { PDF, downloadOf, enter, pdf, watch } from './helpers.js';

test('a PDF goes from the organizer to the reviewer with the same bytes, also after a reload', async ({
  page,
}) => {
  const problems = watch(page);
  await enter(page, 'organizer', '/organizer/proposals/new');
  const field = page.locator('#pdf');

  await page.getByRole('button', { name: 'Send proposal' }).click();
  await expect(page.locator('#pdf-error')).toHaveText(
    'Attach your proposal as a PDF.',
  );
  await field.setInputFiles({
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('hello'),
  });
  await expect(page.locator('#pdf-error')).toHaveText('Choose a PDF file.');
  await field.setInputFiles(pdf('fake.pdf', Buffer.from('<html></html>')));
  await expect(page.locator('#pdf-error')).toHaveText(
    'This file could not be read as a PDF.',
  );
  await field.setInputFiles(
    pdf('big.pdf', Buffer.concat([PDF, Buffer.alloc(1e7)])),
  );
  await expect(page.locator('#pdf-error')).toHaveText(
    'Choose a PDF that is 10 MB or smaller.',
  );

  await page.getByLabel('Phone').fill('+855 12 345 678');
  await field.setInputFiles(pdf('Lantern_Walk.pdf'));
  await expect(page.locator('#pdf-error')).toHaveText('');
  await page.reload();
  await expect(page.getByText('Lantern_Walk.pdf').first()).toBeVisible();
  await expect(page.getByLabel('Phone')).toHaveValue('+855 12 345 678');

  /* A rejected file does not take away the one that is attached */
  await field.setInputFiles(pdf('fake.pdf', Buffer.from('nope')));
  await expect(page.locator('#pdf-error')).toHaveText(
    'This file could not be read as a PDF.',
  );
  await expect(page.locator('.upload')).toContainText('Lantern_Walk.pdf');

  await page.getByRole('button', { name: 'Send proposal' }).dblclick();
  await expect(page).toHaveURL('/organizer/proposals/lantern-walk/sent');
  await page.goto('/organizer/proposals/lantern-walk');
  await page.reload();
  const own = await downloadOf(
    page,
    page.getByRole('button', { name: 'Download Lantern_Walk.pdf' }),
  );
  expect(own.name).toBe('Lantern_Walk.pdf');
  expect(own.bytes.equals(PDF)).toBe(true);

  await enter(page, 'reviewer', '/reviewer/proposals/lantern-walk');
  await page.reload();
  const theirs = await downloadOf(
    page,
    page.getByRole('button', { name: 'Download Lantern_Walk.pdf' }),
  );
  expect(theirs.bytes.equals(PDF)).toBe(true);

  /* No date and no score are said in words */
  await page.goto('/reviewer/proposals?stage=new&q=lantern');
  const row = page.getByRole('row', { name: /Lantern Walk/ });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Not analyzed');
  await page.goto('/reviewer/proposals/lantern-walk/analysis');
  await expect(page.locator('.gauge')).toContainText('No score');
  await expect(page.locator('.gauge')).not.toHaveAttribute('data-score-band');
  expect(problems).toEqual([]);
});
