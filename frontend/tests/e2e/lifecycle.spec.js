import { expect, test } from '@playwright/test';
import { downloadOf, enter, watch } from './helpers.js';

const moments = (page) => page.locator('.thread .moment');

test('Riverside: answers, stale analysis, new score, offer, changes, second offer, acceptance', async ({
  page,
}) => {
  test.slow();
  const problems = watch(page);
  const ORG = '/organizer/proposals/riverside-music-weekend';
  const REV = '/reviewer/proposals/riverside-music-weekend';

  await enter(page, 'organizer', `${ORG}/discussion`);
  const boxes = page.locator('textarea[id^="a"]');
  await expect(boxes.first()).toBeVisible();
  const count = await boxes.count();
  for (let i = 0; i < count; i += 1)
    if (!(await boxes.nth(i).inputValue()))
      await boxes.nth(i).fill(`My answer ${i + 1}`);
  await page.getByRole('button', { name: 'Send answers' }).dblclick();
  await expect(page.getByRole('button', { name: 'Send answers' })).toHaveCount(
    0,
  );
  /* The button changes its name while it sends. This comes after the answers are stored */
  await expect(page.getByText('Answers sent to Grab')).toBeVisible();

  await enter(page, 'reviewer', `${REV}/analysis`);
  const version = page.getByRole('combobox', { name: 'PDF version' });
  await expect(version).toHaveText('Version 2, newest');
  await version.click();
  await expect(page.getByRole('option')).toHaveCount(2);
  await page.getByRole('option', { name: 'Version 1' }).click();
  await expect(version).toHaveText('Version 1');
  await page
    .getByRole('button', { name: /Run the analysis/ })
    .first()
    .click();
  await expect(page.getByText('Running the analysis')).toBeVisible();
  await expect(page.locator('.gauge')).toHaveAttribute('data-score-band', /./, {
    timeout: 8000,
  });
  await expect(page.getByText('New answers arrived')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.gauge')).toHaveAttribute('data-score-band', /./);

  await page.goto(REV);
  const { bytes } = await downloadOf(
    page,
    page.getByRole('button', {
      name: 'Download Riverside_Music_Weekend_v2.pdf',
    }),
  );
  expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');

  await page.goto(`${REV}/offer`);
  await page.getByLabel(/Note to the organizer/).fill('See you at the river');
  await page.reload();
  await expect(page.getByLabel(/Note to the organizer/)).toHaveValue(
    'See you at the river',
  );
  await page.getByRole('button', { name: 'Check and send' }).click();
  await expect(page.getByRole('dialog')).toContainText('See you at the river');
  await page.waitForTimeout(450);
  await page.getByRole('button', { name: /^Send offer/ }).dblclick();
  await expect(page.getByRole('heading', { name: /Sent on/ })).toBeVisible();

  await enter(page, 'organizer', `${ORG}/offer`);
  await page.getByRole('button', { name: 'Ask for changes' }).click();
  await page.waitForTimeout(450);
  await page.getByLabel('What should change?').fill('More rides, please');
  await page.getByRole('button', { name: 'Send request' }).dblclick();
  await expect(page.getByText(/Changes requested on/)).toBeVisible();

  await enter(page, 'reviewer', `${REV}/offer`);
  await expect(page.getByText('More rides, please')).toBeVisible();
  await page.getByLabel('GrabRide, value in US dollars').fill('1500');
  await page.getByRole('button', { name: 'Check and send' }).click();
  await page.waitForTimeout(450);
  await page.getByRole('button', { name: /^Send offer/ }).click();
  await expect(page.getByRole('heading', { name: /Sent on/ })).toBeVisible();
  await page.goto(`${REV}/offer?version=1`);
  await expect(page.getByText('Replaced by a newer offer')).toBeVisible();

  await enter(page, 'organizer', `${ORG}/offer`);
  await page.getByRole('button', { name: 'Accept offer' }).click();
  await page.waitForTimeout(450);
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Accept offer' })
    .dblclick();
  await expect(page.getByText(/Accepted on/).first()).toBeVisible();
  await page.goto(`${ORG}/discussion`);
  /* Every action is in the thread once */
  await expect(moments(page).filter({ hasText: /accepted/i })).toHaveCount(1);
  await expect(
    page.locator('.thread').getByText('More rides, please'),
  ).toHaveCount(1);

  await enter(page, 'reviewer', '/reviewer/proposals?stage=accepted');
  await expect(
    page.getByRole('row', { name: /Riverside Music Weekend/ }),
  ).toHaveCount(1);
  expect(problems).toEqual([]);
});

test('Tech Startup Summit: 65 points with evidence, and an offer above the limit waits for approval', async ({
  page,
}) => {
  const problems = watch(page);
  const REV = '/reviewer/proposals/tech-startup-summit';
  await enter(page, 'reviewer', `${REV}/analysis`);
  await expect(page.locator('.gauge')).toContainText('65');
  await expect(page.locator('.gauge')).toContainText('Good');

  const criterion = page.getByRole('button', { name: /Mobility demand/ });
  await criterion.click();
  await expect(criterion).toHaveAttribute('aria-expanded', 'true');
  await page.locator('.criterion-evidence button').first().click();
  await expect(page.locator('mark.on')).toBeInViewport();
  await page.getByRole('tab', { name: 'Risks' }).click();
  await page.getByRole('tab', { name: 'Score breakdown' }).click();
  await expect(criterion).toHaveAttribute('aria-expanded', 'true');

  await page.goto(`${REV}/offer`);
  await page.getByLabel('Cash, value in US dollars').fill('9000');
  await page.locator('input[name="part"][value="cash"]').check();
  await expect(page.getByRole('region', { name: 'Offer total' })).toContainText(
    'Needs approval',
  );
  await page.getByLabel(/Note to the organizer/).fill('Not public yet');
  await page.getByRole('button', { name: 'Check and send' }).click();
  await page.waitForTimeout(450);
  await page.getByRole('button', { name: 'Request approval' }).dblclick();
  await expect(
    page.getByRole('heading', { name: 'Waiting for approval' }),
  ).toBeVisible();

  await enter(
    page,
    'organizer',
    '/organizer/proposals/tech-startup-summit/offer',
  );
  await expect(page.getByText('No offer yet')).toBeVisible();
  await page.goto('/organizer/proposals/tech-startup-summit/discussion');
  await expect(page.locator('.thread')).toBeVisible();
  await expect(page.locator('body')).not.toContainText('Not public yet');

  await enter(page, 'reviewer', `${REV}/offer`);
  await page.getByRole('button', { name: /Simulate the approval/ }).dblclick();
  await expect(page.getByRole('heading', { name: /Sent on/ })).toBeVisible();
  await enter(
    page,
    'organizer',
    '/organizer/proposals/tech-startup-summit/offer',
  );
  await expect(page.getByText('Not public yet').first()).toBeAttached();
  await expect(
    page.getByRole('button', { name: 'Accept offer' }),
  ).toBeVisible();
  expect(problems).toEqual([]);
});

test('either side can decline', async ({ page }) => {
  await enter(
    page,
    'organizer',
    '/organizer/proposals/national-youth-festival/offer',
  );
  await page.getByRole('button', { name: 'Decline', exact: true }).click();
  await page.waitForTimeout(450);
  await page.getByLabel('Reason (optional)').fill('We found another partner');
  await page.getByRole('button', { name: 'Decline offer' }).click();
  await expect(page.getByText(/Declined on/)).toBeVisible();

  await enter(
    page,
    'reviewer',
    '/reviewer/proposals/national-youth-festival/offer',
  );
  await expect(page.getByText('We found another partner')).toBeVisible();
  await page.goto('/reviewer/proposals/tech-startup-summit/decline');
  await page.getByLabel(/too little time/).check();
  await page.getByRole('button', { name: 'Decline and notify' }).dblclick();
  await expect(
    page.getByRole('heading', { name: 'Proposal declined' }),
  ).toBeFocused();
  await page.goto('/reviewer/proposals?stage=declined');
  await expect(
    page.getByRole('row', { name: /Tech Startup Summit/ }),
  ).toHaveCount(1);
});

test('notes stay with Grab, messages and news reach the other side', async ({
  page,
}) => {
  await enter(
    page,
    'reviewer',
    '/reviewer/proposals/tech-startup-summit/discussion',
  );
  const notes = page.locator('.private');
  await notes.getByRole('textbox').fill('Only for Grab');
  await notes.getByRole('button').last().click();
  await expect(notes).toContainText('Only for Grab');
  await page.getByLabel('Message to Sari Vong').fill('Hello from Grab');
  await page.getByRole('button', { name: /^Send/ }).dblclick();
  await expect(
    page.locator('.thread').getByText('Hello from Grab'),
  ).toHaveCount(1);

  await enter(
    page,
    'organizer',
    '/organizer/proposals/tech-startup-summit/discussion',
  );
  await expect(
    page.locator('.thread').getByText('Hello from Grab'),
  ).toHaveCount(1);
  await expect(page.locator('body')).not.toContainText('Only for Grab');
  await page.getByRole('button', { name: /Notifications/ }).click();
  await expect(page.getByText('New message from Grab')).toHaveCount(1);
});
