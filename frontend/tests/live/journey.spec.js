import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { PDF, downloadOf, pdf } from '../e2e/helpers.js';

const PASSWORD = 'live-only-password';
const OUTBOX = new URL('../../../backend/.outbox/live/', import.meta.url);
const RIVERLIGHT = 'http://riverlight.localhost:4175';

/* Every person has their own browser context. A page that throws, a server error or a call to
   something the backend does not have fails the test */
async function person(browser, problems, baseURL = 'http://localhost:4175') {
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('response', (response) => {
    const { pathname } = new URL(response.url());
    if (response.status() >= 500 || /^\/api\/.*analys/.test(pathname))
      problems.push(`${response.status()} ${pathname}`);
  });
  return page;
}

async function signIn(page, email, landing, password = PASSWORD) {
  await page.goto('/sign-in');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(landing);
  return page;
}

async function register(page, email) {
  await page.goto('/sign-in?view=create');
  await page.getByLabel('Full name').fill('Test Organizer');
  await page.getByLabel('Organization').fill('Test Events');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL('/organizer/proposals');
}

/* The last link that was mailed to an address */
async function mailedLink(email) {
  let link;
  await expect
    .poll(() => {
      const mails = fs.existsSync(OUTBOX) ? fs.readdirSync(OUTBOX).sort() : [];
      link = mails
        .map((name) => JSON.parse(fs.readFileSync(new URL(name, OUTBOX))))
        .findLast((mail) => mail.to === email)
        ?.text.split('\n')
        .at(-1);
      return !!link;
    })
    .toBe(true);
  const { pathname, search } = new URL(link);
  return pathname + search;
}

async function send(page, name) {
  await page.goto('/organizer/proposals/new');
  await page.getByLabel('Phone').fill('+855 12 345 678');
  await page.locator('#pdf').setInputFiles(pdf(name));
  await expect(page.locator('.upload')).toContainText(name);
  await page.reload();
  await expect(page.getByText(name).first()).toBeVisible();
  await expect(page.getByLabel('Phone')).toHaveValue('+855 12 345 678');
  await page.getByRole('button', { name: 'Send proposal' }).dblclick();
  await expect(page).toHaveURL(/\/organizer\/proposals\/[^/]+\/sent$/);
  return new URL(page.url()).pathname.split('/')[3];
}

async function sendRideOffer(page, value) {
  await page.getByRole('checkbox', { name: 'GrabRide' }).check();
  await page.getByLabel('GrabRide, value in US dollars').fill(String(value));
  await page.getByRole('button', { name: 'Check and send' }).click();
  await page.getByRole('button', { name: /^Send offer/ }).click();
  /* Exact: the question in the dialog has the same words, and it is there before the offer is saved */
  await expect(
    page.getByText('Offer to Test Organizer', { exact: true }),
  ).toBeVisible();
}

test('submit, review, offer and accept with AI disabled; nobody else gets in', async ({
  browser,
}) => {
  const problems = [];
  const organizer = await person(browser, problems);
  const reviewer = await person(browser, problems);
  /* The API through the proxy of the frontend: JSON, never the page */
  const health = await organizer.request.get('/api/v1/health');
  expect(await health.json()).toEqual({ status: 'ok' });
  const unknown = await organizer.request.get('/api/v1/nothing-here');
  expect([unknown.status(), await unknown.json()]).toEqual([
    404,
    { message: 'Not found' },
  ]);

  /* A refusal of the server is shown in its words */
  await organizer.goto('/sign-in');
  await organizer.getByLabel('Email').fill('maly.s@example.com');
  await organizer.getByLabel('Password').fill('not-the-password');
  await organizer.getByRole('button', { name: 'Sign in' }).click();
  await expect(organizer.getByRole('alert')).not.toBeEmpty();
  await expect(organizer).toHaveURL('/sign-in');

  await register(organizer, 'live.organizer@example.com');
  const id = await send(organizer, 'Lantern_Walk.pdf');

  await signIn(reviewer, 'maly.s@example.com', '/reviewer');
  await reviewer.goto('/reviewer/proposals?stage=new');
  await reviewer.getByRole('link', { name: /Lantern Walk/ }).click();
  await expect(reviewer).toHaveURL(`/reviewer/proposals/${id}`);
  await expect(reviewer.getByText(/AI analysis|AI score/)).toHaveCount(0);
  const file = await downloadOf(
    reviewer,
    reviewer.getByRole('button', { name: 'Download Lantern_Walk.pdf' }),
  );
  expect(file.bytes.equals(PDF)).toBe(true);
  await reviewer.getByRole('button', { name: 'Assign to me' }).click();
  await expect(reviewer.getByText('Maly S.').first()).toBeVisible();

  /* Search finds the case, also after a reload */
  for (let load = 0; load < 2; load++) {
    await reviewer.reload();
    await reviewer
      .getByRole('search')
      .getByRole('textbox')
      .or(reviewer.getByRole('search').getByRole('searchbox'))
      .or(reviewer.getByRole('search').getByRole('combobox'))
      .fill('Lantern');
    await expect(
      reviewer.getByRole('search').getByText(/Lantern Walk/),
    ).toBeVisible();
  }

  /* The analysis page is for the demo only, its address leads back */
  await reviewer.goto(`/reviewer/proposals/${id}/analysis`);
  await expect(reviewer).toHaveURL(`/reviewer/proposals/${id}`);

  await reviewer.getByRole('link', { name: 'Write offer' }).click();
  /* Cash has nobody to approve it, so it cannot leave */
  await reviewer.getByRole('checkbox', { name: 'Cash' }).check();
  await reviewer.getByRole('button', { name: 'Check and send' }).click();
  await expect(reviewer.getByRole('dialog')).toContainText(
    'cannot be sent yet',
  );
  await expect(
    reviewer.getByRole('button', { name: /^Send offer/ }),
  ).toHaveCount(0);
  await reviewer.getByRole('button', { name: 'Go back' }).click();
  await reviewer.getByRole('checkbox', { name: 'Cash' }).uncheck();
  await sendRideOffer(reviewer, 1000);

  await organizer.goto(`/organizer/proposals/${id}`);
  await organizer.getByRole('link', { name: 'Review offer' }).click();
  await organizer.getByRole('button', { name: 'Accept offer' }).click();
  await organizer
    .getByRole('dialog')
    .getByRole('button', { name: 'Accept offer' })
    .click();
  await expect(organizer.getByText(/^Accepted on/).first()).toBeVisible();

  for (const [page, address] of [
    [organizer, `/organizer/proposals/${id}/offer`],
    [reviewer, `/reviewer/proposals/${id}/offer`],
  ]) {
    await page.goto(address);
    await page.reload();
    await expect(page.getByText(/^Accepted on/).first()).toBeVisible();
    await expect(page.getByText('$1,000').first()).toBeVisible();
  }

  const stranger = await person(browser, problems);
  await register(stranger, 'live.stranger@example.com');
  const nita = await person(browser, problems, RIVERLIGHT);
  await signIn(nita, 'nita@riverlight.example', `${RIVERLIGHT}/reviewer`);
  const documents = await reviewer.evaluate(
    async (url) => (await (await fetch(url)).json()).documents,
    `/api/v1/proposals/${id}`,
  );
  for (const [page, address] of [
    [stranger, `/organizer/proposals/${id}`],
    [nita, `/reviewer/proposals/${id}`],
  ]) {
    await page.goto(address);
    await expect(
      page.getByRole('heading', { name: 'Proposal not found' }),
    ).toBeVisible();
    for (const path of [
      `/api/v1/proposals/${id}`,
      `/api/v1/documents/${documents[0].id}/content`,
    ]) {
      /* From inside the page, so the request carries this portal's Host and cookie */
      expect(
        await page.evaluate(async (url) => (await fetch(url)).status, path),
      ).toBe(404);
    }
  }
  expect(problems).toEqual([]);
});

test('ask for changes, send a second version and accept that one', async ({
  browser,
}) => {
  const problems = [];
  const organizer = await person(browser, problems);
  const reviewer = await person(browser, problems);
  await register(organizer, 'live.second@example.com');
  const id = await send(organizer, 'Night_Market.pdf');
  await signIn(reviewer, 'dara.k@example.com', '/reviewer');
  await reviewer.goto(`/reviewer/proposals/${id}/offer`);
  await sendRideOffer(reviewer, 1000);

  await organizer.goto(`/organizer/proposals/${id}/offer`);
  await organizer.getByRole('button', { name: 'Ask for changes' }).click();
  await organizer.getByLabel('What should change?').fill('More rides, please');
  await organizer.getByRole('button', { name: 'Send request' }).click();
  await expect(organizer.getByText(/^Changes requested on/)).toBeVisible();

  /* The summary says at every stage where the proposal is */
  const summary = async (title) => {
    await reviewer.goto(`/reviewer/proposals/${id}`);
    await expect(reviewer.getByRole('heading', { name: title })).toBeVisible();
  };
  await summary('The organizer asked for changes');
  await expect(reviewer.getByText('More rides, please')).toBeVisible();

  await reviewer.goto(`/reviewer/proposals/${id}/offer`);
  await expect(reviewer.getByText('More rides, please')).toBeVisible();
  await sendRideOffer(reviewer, 1500);
  await summary('You offered $1,500');

  await organizer.reload();
  await expect(organizer.getByText('$1,500').first()).toBeVisible();
  await organizer.getByRole('button', { name: 'Accept offer' }).click();
  await organizer
    .getByRole('dialog')
    .getByRole('button', { name: 'Accept offer' })
    .click();
  await expect(organizer.getByText(/^Accepted on/).first()).toBeVisible();
  await summary('The partnership is confirmed');
  /* The first version is still readable */
  await organizer.goto(`/organizer/proposals/${id}/offer?version=1`);
  await expect(organizer.getByText('Replaced by a newer offer')).toBeVisible();
  await expect(organizer.getByText('$1,000').first()).toBeVisible();
  expect(problems).toEqual([]);
});

test('the offer preview follows the company settings, and typing does not pile up saves', async ({
  browser,
}) => {
  const problems = [];
  const organizer = await person(browser, problems);
  const reviewer = await person(browser, problems);
  await register(organizer, 'live.third@example.com');
  const id = await send(organizer, 'River_Run.pdf');

  /* The organizer's form holds back the same way */
  let patches = 0;
  await organizer.route('**/api/v1/proposal-draft', async (route) => {
    if (route.request().method() === 'PATCH') {
      patches += 1;
      await new Promise((done) => setTimeout(done, 300));
    }
    await route.continue();
  });
  await organizer.goto('/organizer/proposals/new');
  const venue = 'Riverside Cultural Events Company of Phnom Penh';
  await organizer.getByLabel('Organization').fill('');
  await organizer.getByLabel('Organization').pressSequentially(venue);
  await organizer.waitForLoadState('networkidle');
  expect(patches).toBeLessThan(venue.length / 2);
  await organizer.reload();
  await expect(organizer.getByLabel('Organization')).toHaveValue(venue);
  await signIn(reviewer, 'maly.s@example.com', '/reviewer');
  /* A company with its own names and maximum, and a slow network */
  await reviewer.route('**/api/v1/company/config', async (route) => {
    const response = await route.fetch();
    const config = await response.json();
    config.products.find((p) => p.key === 'ride').name = 'Night Rides';
    config.duties.find((d) => d.key === 'logo').text = 'Show our flag';
    config.policy.maxValue = 2000;
    await route.fulfill({ response, json: config });
  });
  let saves = 0;
  await reviewer.route('**/offer-draft*', async (route) => {
    if (route.request().method() === 'PUT') {
      saves += 1;
      await new Promise((done) => setTimeout(done, 300));
    }
    await route.continue();
  });
  await reviewer.goto(`/reviewer/proposals/${id}/offer`);
  await reviewer.getByRole('checkbox', { name: 'Night Rides' }).check();
  const value = reviewer.getByLabel('Night Rides, value in US dollars');
  await expect(value).toHaveAttribute('max', '2000');
  await reviewer.getByRole('checkbox', { name: 'Show our flag' }).check();
  const note = 'Thank you, we look forward to working together on this run.';
  await reviewer.getByLabel('Note to the organizer').pressSequentially(note);
  await expect(reviewer.getByLabel('Offer total')).toContainText('Night Rides');
  await reviewer.getByRole('button', { name: 'Check and send' }).click();
  await expect(reviewer.getByRole('dialog')).toContainText('Night Rides:');
  await expect(reviewer.getByRole('dialog')).toContainText('Show our flag');
  await reviewer.getByRole('button', { name: 'Go back' }).click();
  await reviewer.waitForLoadState('networkidle');
  expect(saves).toBeLessThan(note.length / 2);

  /* Closing the dialog while a save is still under way takes the send back */
  let release;
  const held = new Promise((done) => (release = done));
  await reviewer.route('**/offer-draft*', async (route) => {
    await held;
    await route.fallback();
  });
  let sent = 0;
  reviewer.on('request', (request) => {
    if (request.url().endsWith('/events')) sent += 1;
  });
  await reviewer.getByLabel('Note to the organizer').fill(`${note} Bye.`);
  await reviewer.getByRole('button', { name: 'Check and send' }).click();
  await reviewer.getByRole('button', { name: /^Send offer/ }).click();
  await reviewer.getByRole('button', { name: 'Go back' }).click();
  release();
  await reviewer.waitForLoadState('networkidle');
  expect(sent).toBe(0);
  await reviewer.getByLabel('Note to the organizer').fill(note);
  await reviewer.waitForLoadState('networkidle');
  await reviewer.reload();
  await expect(reviewer.getByLabel('Note to the organizer')).toHaveValue(note);
  expect(problems).toEqual([]);
});

test('a declined proposal says so to the reviewer', async ({ browser }) => {
  const problems = [];
  const organizer = await person(browser, problems);
  const reviewer = await person(browser, problems);
  await register(organizer, 'live.fourth@example.com');
  const id = await send(organizer, 'Boat_Race.pdf');
  await signIn(reviewer, 'maly.s@example.com', '/reviewer');
  await reviewer.goto(`/reviewer/proposals/${id}`);
  await expect(
    reviewer.getByRole('heading', {
      name: 'This proposal is ready for review',
    }),
  ).toBeVisible();
  const answer = await reviewer.request.post(`/api/v1/proposals/${id}/events`, {
    headers: {
      Origin: 'http://localhost:4175',
      'Idempotency-Key': crypto.randomUUID(),
    },
    data: { type: 'declined', data: { reasons: [], text: 'Not this year' } },
  });
  expect(answer.status()).toBe(200);
  await reviewer.reload();
  await expect(
    reviewer.getByRole('heading', { name: 'Grab declined this proposal' }),
  ).toBeVisible();
  await expect(reviewer.getByText('Not this year')).toBeVisible();
  expect(problems).toEqual([]);
});

test('the mailed links: join as a reviewer and choose a new password', async ({
  browser,
}) => {
  const problems = [];
  const admin = await person(browser, problems);
  await signIn(admin, 'dara.k@example.com', '/reviewer');
  await admin.goto('/reviewer/people');
  await admin.getByRole('button', { name: 'Invite reviewer' }).click();
  await admin.getByLabel('Full name').fill('New Reviewer');
  await admin.getByLabel('Work email').fill('live.invitee@example.com');
  await admin.getByRole('button', { name: 'Send invitation' }).click();
  await expect(admin.getByRole('row', { name: /New Reviewer/ })).toContainText(
    'Not accepted yet',
  );

  const invitee = await person(browser, problems);
  await invitee.goto(await mailedLink('live.invitee@example.com'));
  await invitee.getByLabel('Email').fill('live.invitee@example.com');
  await invitee.getByLabel('Password').fill(PASSWORD);
  await invitee.getByRole('button', { name: 'Accept invitation' }).click();
  await expect(invitee).toHaveURL('/reviewer');
  /* Only administrators manage people */
  await expect(invitee.getByRole('link', { name: 'People' })).toHaveCount(0);

  await invitee.context().clearCookies();
  await invitee.goto('/sign-in?view=forgot');
  await invitee.getByLabel('Email').fill('live.invitee@example.com');
  await invitee.getByRole('button', { name: 'Send link' }).click();
  await expect(
    invitee.getByRole('heading', { name: 'Check your email' }),
  ).toBeVisible();
  await expect
    .poll(async () =>
      (await mailedLink('live.invitee@example.com')).startsWith(
        '/reset-password',
      ),
    )
    .toBe(true);
  await invitee.goto(await mailedLink('live.invitee@example.com'));
  await invitee.getByLabel('Password').fill('a-new-password');
  await invitee.getByRole('button', { name: 'Save password' }).click();
  await expect(
    invitee.getByRole('heading', { name: 'Password changed' }),
  ).toBeVisible();
  await signIn(
    invitee,
    'live.invitee@example.com',
    '/reviewer',
    'a-new-password',
  );
  expect(problems).toEqual([]);
});

test('discuss, ask, answer and then offer', async ({ browser }) => {
  const problems = [];
  const organizer = await person(browser, problems);
  const reviewer = await person(browser, problems);
  await register(organizer, 'live.talk@example.com');
  const id = await send(organizer, 'Talk_Night.pdf');
  await signIn(reviewer, 'maly.s@example.com', '/reviewer');
  await reviewer.goto(`/reviewer/proposals/${id}`);
  await reviewer.getByRole('link', { name: 'Discussion', exact: true }).click();
  /* This suite has no realtime keys. The page says so and still works */
  await expect(
    reviewer.getByText(/^Live updates are not set up/),
  ).toBeVisible();
  await expect(reviewer.getByText(/attach/i)).toHaveCount(0);

  await reviewer.getByLabel(/^Message to/).fill('Hello from Grab');
  await reviewer.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(reviewer.getByText('Hello from Grab')).toBeVisible();
  await reviewer.getByLabel('New note').fill('For staff only');
  await reviewer.getByRole('button', { name: 'Add note' }).click();
  await expect(reviewer.getByText('For staff only')).toBeVisible();
  await reviewer.getByRole('link', { name: 'Question list' }).click();
  await reviewer.getByLabel('Question 1').fill('How many guests?');
  await reviewer.getByRole('button', { name: 'Send questions' }).click();
  await expect(reviewer.getByText('How many guests?')).toBeVisible();

  /* The tab counts what is not read, until the discussion was open */
  await organizer.goto(`/organizer/proposals/${id}`);
  await organizer.getByRole('link', { name: 'Discussion 2 unread' }).click();
  await expect(organizer.getByText('Hello from Grab')).toBeVisible();
  await expect(organizer.getByText('For staff only')).toHaveCount(0);
  await organizer.getByLabel('How many guests?').fill('About 300');
  await organizer.getByRole('button', { name: 'Send answers' }).click();
  await expect(organizer.getByText('About 300')).toBeVisible();

  await organizer.waitForLoadState('networkidle');
  await organizer.goto(`/organizer/proposals/${id}`);
  await expect(
    organizer.getByRole('link', { name: 'Discussion', exact: true }),
  ).toBeVisible();

  await reviewer.goto(`/reviewer/proposals/${id}`);
  await reviewer.getByRole('link', { name: 'Discussion 1 unread' }).click();
  await expect(reviewer.getByText('About 300')).toBeVisible();
  await reviewer.goto(`/reviewer/proposals/${id}/offer`);
  await sendRideOffer(reviewer, 1000);
  expect(problems).toEqual([]);
});
