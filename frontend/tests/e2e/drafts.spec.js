import { expect, test } from '@playwright/test';
import { downloadOf, enter, pdf, PDF, watch } from './helpers.js';

const ORG = '/organizer/proposals/riverside-music-weekend';
const REV = '/reviewer/proposals';

test('an own offer survives a reload and leaves the other draft alone', async ({
  page,
}) => {
  await enter(page, 'reviewer', `${REV}/tech-startup-summit/offer`);
  const note = page.getByLabel(/Note to the organizer/);
  await note.fill('From the suggestion');
  await page.goto(`${REV}/tech-startup-summit/offer?mode=own`);
  await expect(page.getByText('Starts empty')).toBeVisible();
  await page.locator('input[name="part"][value="ride"]').check();
  await note.fill('My own terms');
  await page.reload();
  await expect(note).toHaveValue('My own terms');
  await expect(page.locator('input[name="part"][value="ride"]')).toBeChecked();
  await page.goto(`${REV}/tech-startup-summit/offer`);
  await expect(note).toHaveValue('From the suggestion');
});

test('the PDF of an answer is part of the draft, and it is the one that is sent', async ({
  page,
}) => {
  const problems = watch(page);
  await enter(page, 'organizer', `${ORG}/discussion`);
  const file = page.locator('#file');
  await file.setInputFiles(pdf('fake.pdf', Buffer.from('nope')));
  await expect(
    page.getByText('This file could not be read as a PDF.'),
  ).toBeVisible();
  await file.setInputFiles(pdf('My_Revised.pdf'));
  await expect(page.getByText('My_Revised.pdf').first()).toBeVisible();
  await page.reload();
  await expect(page.getByText('My_Revised.pdf').first()).toBeVisible();
  await expect(page.getByLabel(/a sample/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Send answers' }).click();
  await enter(page, 'reviewer', `${REV}/riverside-music-weekend`);
  const { bytes } = await downloadOf(
    page,
    page.getByRole('button', { name: /My_Revised\.pdf/ }).first(),
  );
  expect(bytes.equals(PDF)).toBe(true);
  expect(problems).toEqual([]);
});

test('new questions start with empty boxes, and typed questions survive a look at the messages', async ({
  page,
}) => {
  await enter(
    page,
    'reviewer',
    `${REV}/riverside-music-weekend/discussion?write=questions`,
  );
  await page.getByLabel('Question 1').fill('How large is the stage?');
  await page.getByRole('link', { name: 'Message', exact: true }).click();
  await expect(page.getByLabel('Question 1')).toBeHidden();
  await page.getByRole('link', { name: 'Question list' }).click();
  await expect(page.getByLabel('Question 1')).toHaveValue(
    'How large is the stage?',
  );
  await page.getByRole('button', { name: 'Send questions' }).click();
  await expect(page.locator('.thread')).toContainText(
    'How large is the stage?',
  );
  await enter(page, 'organizer', `${ORG}/discussion`);
  await expect(page.getByLabel('How large is the stage?')).toHaveValue('');
});

test('a sent offer can be read while a new one is written', async ({
  page,
}) => {
  await enter(page, 'reviewer', `${REV}/campus-career-fair/offer?version=1`);
  await expect(page.getByRole('heading', { name: /Sent on/ })).toBeVisible();
  await expect(page.locator('#terms')).toHaveCount(0);
  await page.getByRole('link', { name: 'Open the new offer' }).click();
  await expect(page.locator('#terms')).toBeVisible();
});

test('choosing and removing a PDF keeps the keyboard focus', async ({
  page,
}) => {
  await enter(page, 'organizer', '/organizer/proposals/new');
  const field = page.locator('#pdf');
  await field.focus();
  await field.setInputFiles(pdf('Lantern_Walk.pdf'));
  await expect(page.getByText('Lantern_Walk.pdf is attached')).toBeAttached();
  await expect(field).toBeFocused();
  await page.getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByText('Choose a PDF')).toBeVisible();
  await expect(field).toBeFocused();
});

test('an attached PDF can be viewed without leaving the form', async ({
  page,
}) => {
  const problems = watch(page);
  const look = async (name) => {
    const eye = page.getByRole('button', { name: `View ${name}` });
    await eye.click();
    const dialog = page.getByRole('dialog', { name });
    /* Some browsers have no PDF viewer: they offer the download */
    await expect(
      dialog
        .locator('iframe')
        .or(dialog.getByRole('button', { name: 'Download the PDF' })),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(eye).toBeFocused();
  };
  await enter(page, 'organizer', '/organizer/proposals/new');
  await page.getByLabel('Phone').fill('012 345 678');
  await page.locator('#pdf').setInputFiles(pdf('Lantern_Walk.pdf'));
  await look('Lantern_Walk.pdf');
  await expect(page.getByLabel('Phone')).toHaveValue('012 345 678');
  await page.goto(`${ORG}/discussion`);
  await page.locator('#file').setInputFiles(pdf('My_Revised.pdf'));
  await look('My_Revised.pdf');
  await page.getByRole('button', { name: 'Remove My_Revised.pdf' }).click();
  await expect(page.getByText('Add a PDF')).toBeVisible();
  expect(problems).toEqual([]);
});

test('two tabs hold two roles', async ({ context, page }) => {
  await enter(page, 'organizer');
  const other = await context.newPage();
  await other.goto(`${ORG}/discussion`);
  await expect(other.locator('.thread')).toBeVisible();
  await enter(page, 'reviewer', `${REV}/riverside-music-weekend/discussion`);
  await page.getByLabel(/^Message to/).fill('Hello from the other tab');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(other.locator('.thread')).toContainText(
    'Hello from the other tab',
  );
});
