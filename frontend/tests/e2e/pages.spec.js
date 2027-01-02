import { expect, test } from '@playwright/test';
import { enter, pdf, pick, watch } from './helpers.js';

const PAGES = {
  organizer: [
    '/organizer/proposals',
    '/organizer/proposals/new',
    '/organizer/proposals/national-youth-festival',
    '/organizer/proposals/national-youth-festival/offer',
    '/organizer/proposals/riverside-music-weekend/discussion',
    '/organizer/account',
    '/organizer/how-it-works',
  ],
  reviewer: [
    '/reviewer',
    '/reviewer/proposals',
    '/reviewer/proposals/tech-startup-summit',
    '/reviewer/proposals/tech-startup-summit/analysis',
    '/reviewer/proposals/tech-startup-summit/offer',
    '/reviewer/proposals/tech-startup-summit/discussion?write=questions',
    '/reviewer/proposals/tech-startup-summit/decline',
    '/reviewer/people',
    '/reviewer/help',
    '/reviewer/account',
  ],
};

for (const role of ['organizer', 'reviewer']) {
  test(`${role}: every page opens from its own address and fits 320 px`, async ({
    page,
  }) => {
    const problems = watch(page);
    await page.setViewportSize({ width: 320, height: 700 });
    await enter(page, role);
    for (const path of PAGES[role]) {
      await page.goto(path);
      await expect(page.locator('h1')).toBeVisible();
      await expect(page).toHaveURL(path);
      const extra = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(extra, path).toBe(0);
    }
    expect(problems).toEqual([]);
  });
}

test('a direct link asks for the sign-in first and then opens', async ({
  page,
}) => {
  const path = '/reviewer/proposals/tech-startup-summit/analysis';
  await page.goto(path);
  await expect(page).toHaveURL(/\/sign-in/);
  await page.getByLabel('Email').fill('dara.k@example.com');
  await page.getByLabel('Password').fill('anything');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(path);
});

test('other roles, other owners and wrong addresses get no case', async ({
  page,
}) => {
  await enter(page, 'organizer', '/reviewer/proposals/tech-startup-summit');
  await expect(
    page.getByRole('heading', { name: /for reviewers/i }),
  ).toBeVisible();
  await expect(page.locator('.gauge, .decide')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText('Tech Startup Summit');
  for (const path of [
    '/organizer/proposals/street-food-evening',
    '/organizer/proposals/nothing-here',
  ]) {
    await page.goto(path);
    await expect(page.getByText(/not found/i).first()).toBeVisible();
  }
});

test('the summary has the live layout, filled with sample data', async ({
  page,
}) => {
  const problems = watch(page);
  await enter(page, 'reviewer', '/reviewer/proposals/tech-startup-summit');
  const main = page.locator('main');
  await expect(main).toContainText('This proposal is ready for review');
  await expect(main.locator('.stages li')).toHaveCount(4);
  for (const name of ['History', /^Details/, 'AI Evaluation'])
    await expect(main.getByRole('heading', { name })).toBeVisible();
  await expect(main.locator('.ai-ring-num')).toHaveText('65');
  await expect(main.locator('.ai-row')).toHaveCount(4);
  await main.getByRole('button', { name: /Audience fit/ }).click();
  await expect(main.locator('.ai-row-open .ai-check').first()).toBeVisible();

  /* No recorded result: the card says so, and the button explains it */
  await page.goto('/reviewer/proposals/riverside-music-weekend');
  await main.getByRole('button', { name: 'Run AI evaluation' }).click();
  await expect(main).toContainText('The demo has no AI');
  expect(problems).toEqual([]);
});

test('the filters of the queue live in the address', async ({ page }) => {
  await enter(page, 'reviewer', '/reviewer/proposals');
  const count = page.locator('.pager p');
  await expect(count).toHaveText(/of 46\sproposals/);
  await page.goto('/reviewer/proposals?stage=new');
  await expect(count).toHaveText(/of 12\sproposals/);
  await page.reload();
  await expect(count).toHaveText(/of 12\sproposals/);
  await page.goto('/reviewer/proposals?stage=new&mine=1');
  await expect(count).toBeVisible();
  await expect(count).not.toHaveText(/of 12\sproposals/);
  await page.goBack();
  await expect(count).toHaveText(/of 12\sproposals/);
});

test('the table has pages, and a new filter starts at the first', async ({
  page,
}) => {
  await enter(page, 'reviewer', '/reviewer/proposals');
  const rows = page.locator('tbody tr');
  const pages = page.getByRole('navigation', { name: 'Pages' });
  await expect(rows).toHaveCount(10);
  const first = await rows.first().textContent();
  await pages.getByRole('link', { name: 'Next page' }).click();
  await expect(page).toHaveURL('/reviewer/proposals?page=2');
  await expect(rows.first()).not.toHaveText(first);
  await expect(rows.first()).toBeInViewport();
  await expect(page.locator('.queue')).toBeFocused();
  await rows.first().getByRole('link').click();
  await page.locator('a.back').click();
  await expect(page).toHaveURL('/reviewer/proposals?page=2');
  await pages.getByRole('link', { name: 'Page 5' }).click();
  await expect(rows).toHaveCount(6);
  await expect(pages.getByRole('link', { name: 'Next page' })).toHaveCount(0);
  await pick(page, 'Event date', 'Next 90 days');
  await expect(page).toHaveURL('/reviewer/proposals?when=90');
  await page.goto('/reviewer/proposals?page=99');
  await expect(rows).toHaveCount(6);
});

test('the table of an organizer has the same filters, and keeps its place', async ({
  page,
}) => {
  const problems = watch(page);
  await enter(page, 'organizer', '/organizer/proposals');
  const rows = page.locator('tbody tr');
  await expect(rows).toHaveCount(6);
  await page.getByLabel('Search in the table').fill('startup');
  await expect(rows).toHaveCount(1);
  await expect(page).toHaveURL('/organizer/proposals?q=startup');
  await expect(page.getByLabel('AI score')).toHaveCount(0);
  await rows.first().getByRole('link').click();
  await page.locator('a.back').click();
  await expect(page).toHaveURL('/organizer/proposals?q=startup');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await page
    .getByRole('navigation', { name: 'Status' })
    .getByRole('link', { name: /In review/ })
    .click();
  await expect(page).toHaveURL('/organizer/proposals?stage=new,replied');
  for (const row of await rows.all())
    await expect(row).toContainText('In review');
  expect(problems).toEqual([]);
});

test('a draft is the first row of the table until a filter is on', async ({
  page,
}) => {
  await enter(page, 'organizer', '/organizer/proposals/new');
  await page.locator('#pdf').setInputFiles(pdf('River_Fair.pdf'));
  await expect(page.locator('.upload')).toContainText('River_Fair.pdf');
  await page.goto('/organizer/proposals');
  const rows = page.locator('tbody tr');
  await expect(rows).toHaveCount(7);
  await expect(rows.first()).toContainText('River Fair');
  await expect(rows.first()).toContainText('Draft');
  await page.getByLabel('Search in the table').fill('summit');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Tech Startup Summit');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(rows).toHaveCount(7);
  await rows.first().getByRole('link').click();
  await expect(page).toHaveURL('/organizer/proposals/new');
});

test('a skipped step stays in line with the others', async ({ page }) => {
  await enter(page, 'organizer', '/organizer/proposals/night-market-festival');
  const steps = page.locator('.stages li');
  await expect(steps).toHaveCount(4);
  await expect(steps.nth(2)).toContainText('skipped');
  const tops = await steps.evaluateAll((all) =>
    all.map((step) => step.getBoundingClientRect().top),
  );
  expect(new Set(tops).size).toBe(1);
  await expect(steps.nth(2)).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(steps.nth(3)).toHaveCSS('color', 'rgb(180, 35, 24)');
  await expect(page.locator('.stub .corner svg')).toHaveCSS(
    'color',
    'rgb(180, 35, 24)',
  );
  await expect(page.locator('.title .tag')).toHaveCSS(
    'color',
    'rgb(180, 35, 24)',
  );
  await page.goto('/organizer/proposals/night-market-festival/discussion');
  const signs = page.locator('main :is(.corner, .moment) .lucide-circle-x');
  await expect(signs).toHaveCount(2);
  for (const sign of await signs.all())
    await expect(sign).toHaveCSS('color', 'rgb(180, 35, 24)');
});

test('an organizer can view the PDF of a sent proposal', async ({ page }) => {
  const problems = watch(page);
  await enter(page, 'organizer', '/organizer/proposals/tech-startup-summit');
  await page
    .getByRole('button', { name: 'View Tech_Startup_Summit.pdf' })
    .click();
  const dialog = page.getByRole('dialog', { name: 'Tech_Startup_Summit.pdf' });
  await expect(dialog.locator('.page').first()).toBeVisible();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
  expect(problems).toEqual([]);
});

test('keyboard: skip link, tabs with arrow keys, dialog gives the focus back', async ({
  page,
}) => {
  await enter(
    page,
    'reviewer',
    '/reviewer/proposals/tech-startup-summit/analysis',
  );
  await expect(page.locator('.gauge')).toContainText('65');
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveText(/skip/i);
  await page.getByRole('tab', { name: 'Score breakdown' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Risks' })).toBeFocused();
  await expect(page.getByRole('tab', { name: 'Risks' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  expect(
    await page
      .locator(':focus')
      .evaluate((node) => getComputedStyle(node).outlineStyle),
  ).not.toBe('none');
  await page.keyboard.press('End');
  await expect(
    page.getByRole('tab', { name: 'Suggested offer' }),
  ).toBeFocused();

  await page.goto('/reviewer/proposals/tech-startup-summit/offer');
  const check = page.getByRole('button', { name: 'Check and send' });
  await check.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(check).toBeFocused();
});

test('phone: the PDF is folded away and a quote opens it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enter(
    page,
    'reviewer',
    '/reviewer/proposals/tech-startup-summit/analysis',
  );
  const viewer = page.locator('.analysis-document');
  await expect(viewer).not.toHaveAttribute('open');
  await page.locator('.reasons .src').first().click();
  await expect(viewer).toHaveAttribute('open');
  await expect(page.locator('mark.on')).toBeInViewport();
});

test('the gauge moves, and with reduced motion it does not', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.started = [];
    addEventListener(
      'animationstart',
      (event) => window.started.push(event.animationName),
      true,
    );
  });
  await enter(
    page,
    'reviewer',
    '/reviewer/proposals/tech-startup-summit/analysis',
  );
  await expect(page.locator('.gauge')).toContainText('65');
  await expect
    .poll(() => page.evaluate(() => window.started.length))
    .toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(page.locator('.gauge')).toContainText('65');
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.started)).toEqual([]);
});

test('paper gets the letter only', async ({ page }) => {
  await page.addInitScript(() => {
    window.print = () => {
      window.printed = true;
    };
  });
  await enter(
    page,
    'organizer',
    '/organizer/proposals/national-youth-festival/offer',
  );
  await page.emulateMedia({ media: 'print' });
  await page.emulateMedia({ media: null });
  await page.getByRole('button', { name: 'Print or save' }).click();
  await expect.poll(() => page.evaluate(() => window.printed)).toBe(true);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.on-paper')).toBeVisible();
  await expect(page.locator('.on-paper')).toContainText('Dear Sari Vong');
  await expect(page.locator('.sidebar')).toBeHidden();
  await expect(page.locator('.answer')).toBeHidden();
});

test('start over brings the sample data back', async ({ page }) => {
  await enter(
    page,
    'organizer',
    '/organizer/proposals/national-youth-festival/offer',
  );
  await page.getByRole('button', { name: 'Accept offer' }).click();
  await page.waitForTimeout(450);
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Accept offer' })
    .click();
  await expect(page.getByText(/Accepted on/).first()).toBeVisible();
  await page.goto('/');
  await page.getByRole('button', { name: 'Start over' }).click();
  await expect(page.getByText('Everything is back to the start')).toBeVisible();
  await enter(
    page,
    'organizer',
    '/organizer/proposals/national-youth-festival/offer',
  );
  await expect(
    page.getByRole('button', { name: 'Accept offer' }),
  ).toBeVisible();
});

test('the phone menu closes with every navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enter(page, 'reviewer');
  const main = page.locator('#main');
  const menu = page.getByRole('button', { name: /menu/i });
  await menu.click();
  await expect(main).toHaveAttribute('inert');
  await page.getByRole('link', { name: 'People' }).click();
  await expect(page).toHaveURL('/reviewer/people');
  await expect(main).not.toHaveAttribute('inert');
  await page.goBack();
  await expect(page).toHaveURL('/reviewer');
  await expect(main).not.toHaveAttribute('inert');
});

test('the table can be searched and filtered, and the filters can be cleared', async ({
  page,
}) => {
  const problems = watch(page);
  await enter(page, 'reviewer', '/reviewer/proposals');
  const rows = page.locator('tbody tr');
  const count = page.locator('.pager p');
  const search = page.getByLabel('Search in the table');
  await search.pressSequentially('tech startup');
  await expect(rows).toHaveCount(1);
  await expect(search).toHaveValue('tech startup');
  await expect(page).toHaveURL(/q=tech(\+|%20)startup/);
  await page.reload();
  await expect(search).toHaveValue('tech startup');
  await expect(rows).toHaveCount(1);
  await pick(page, 'AI score', 'No score');
  await expect(page.getByText('No proposal matches the filters')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).last().click();
  await expect(count).toHaveText(/of 46\sproposals/);
  await expect(search).toHaveValue('');
  await pick(page, 'Event date', 'Choose dates');
  await page.getByLabel('From').fill('2027-01-01');
  await page.getByLabel('To', { exact: true }).fill('2027-01-31');
  await expect(page).toHaveURL(/from=2027-01-01&to=2027-01-31/);
  await expect(count).not.toHaveText(/of 46\sproposals/);
  const found = await count.textContent();
  await page.getByRole('link', { name: 'AI score' }).click();
  await expect(page.locator('th[aria-sort]')).toHaveText('AI score');
  await expect(count).toHaveText(found);
  expect(problems).toEqual([]);
});

test('links to the queue keep the order and Only mine', async ({ page }) => {
  await enter(page, 'reviewer', '/reviewer/proposals');
  await page.getByRole('button', { name: 'Only mine' }).click();
  await pick(page, 'Order', 'Highest score');
  await page.locator('tbody a').first().click();
  await page.locator('a.back').click();
  await expect(page).toHaveURL('/reviewer/proposals?mine=1&sort=score');
  await page.getByRole('button', { name: 'Only mine' }).click();
  await expect(page).toHaveURL('/reviewer/proposals?sort=score');
});

test('the sidebar stays as the person left it, on every page and after a reload', async ({
  page,
}) => {
  const width = () => page.locator('#sidebar').evaluate((el) => el.offsetWidth);
  const overflow = () =>
    page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
  const button = page.getByRole('button', { name: 'Sidebar', exact: true });
  const CASE = '/reviewer/proposals/riverside-music-weekend';
  const pages = ['/reviewer', CASE, `${CASE}/analysis`, `${CASE}/offer`];
  await page.setViewportSize({ width: 1024, height: 800 });
  await enter(page, 'reviewer', '/reviewer');
  for (const open of [true, false]) {
    if (!open) await button.click();
    for (const address of pages) {
      await page.goto(address);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(button).toHaveAttribute('aria-expanded', String(open));
      expect(await width()).toBe(open ? 240 : 72);
      expect(await overflow()).toBe(0);
    }
  }
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect.poll(width).toBe(240);
  /* Open or closed, the page fills a wide window, with 96px on each side */
  await page.setViewportSize({ width: 1920, height: 1000 });
  for (const address of ['/reviewer', CASE, `${CASE}/offer`]) {
    await page.goto(address);
    const head = page.locator('.head').first();
    const side = () =>
      head.evaluate(
        (el) =>
          el.getBoundingClientRect().left -
          document.querySelector('#sidebar').getBoundingClientRect().right,
      );
    await expect(head).toBeVisible();
    await expect.poll(width).toBe(240);
    await expect.poll(side).toBe(96);
    expect(await overflow()).toBe(0);
    await button.click();
    await expect.poll(width).toBe(72);
    await expect.poll(side).toBe(96);
    expect(await overflow()).toBe(0);
    await button.click();
  }
});

test('a dropdown works with the keyboard, and closes without a choice', async ({
  page,
}) => {
  const problems = watch(page);
  await enter(page, 'reviewer', '/reviewer/proposals');
  const order = page.getByRole('combobox', { name: 'Order' });
  const list = page.getByRole('listbox');
  const active = page.locator('[role="option"][data-highlighted]');
  await order.focus();
  await page.keyboard.press('ArrowDown');
  await expect(active).toHaveText('Longest waiting');
  await page.keyboard.press('End');
  await expect(active).toHaveText('Next event');
  await page.keyboard.press('Escape');
  await expect(list).toHaveCount(0);
  await expect(order).toHaveText('Longest waiting');
  await expect(order).toBeFocused();
  /* In the open list a typed letter finds the option */
  await page.keyboard.press('Enter');
  await page.keyboard.press('n');
  await expect(active).toHaveText('Next event');
  await page.keyboard.press('Enter');
  await expect(order).toHaveText('Next event');
  await expect(page).toHaveURL('/reviewer/proposals?sort=date');
  await order.click();
  await expect(page.getByRole('option', { selected: true })).toHaveText(
    'Next event',
  );
  /* The page behind an open list takes no clicks, so this one only closes it */
  await page.mouse.click(700, 100);
  await expect(list).toHaveCount(0);
  await order.click();
  await page.keyboard.press('Tab');
  await expect(list).toHaveCount(0);
  /* On a small, low screen the whole list stays in the window */
  await page.setViewportSize({ width: 390, height: 500 });
  await page.getByRole('combobox', { name: 'Reviewer' }).click();
  await expect(list).toBeInViewport({ ratio: 1 });
  expect(problems).toEqual([]);
});
