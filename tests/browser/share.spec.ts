import { expect, test, type Page } from '@playwright/test';
import { button, claim, noSidewaysScrolling, report, stampAll, title, watch } from './helpers';

/** Catches whatever the page copies, and hides the share sheet some browsers have. */
async function catchCopies(page: Page) {
  await page.addInitScript(() => {
    const copied: string[] = [];
    Object.assign(globalThis, { copied });
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: (text: string) => Promise.resolve(void copied.push(text)) }, configurable: true });
  });
}
const lastCopied = (page: Page) => page.evaluate(() => (globalThis as unknown as { copied: string[] }).copied.at(-1) ?? '');

test('Today’s shift: finish it, copy the result, and there’s no second go', async ({ page, baseURL }) => {
  const isFine = watch(page, baseURL);
  await catchCopies(page);
  await page.goto('./#/today');
  await expect(page.getByText('Tap a claim. Tap a tool. If it isn’t true, send it back.')).toBeVisible();
  await button(page, 'Start the shift').click();
  await stampAll(page, 'LGTM', button(page, 'Copy result'));

  // Everything was signed, so all three lies got in.
  await expect(title(page)).toHaveText('3 geese got in.');
  await button(page, 'Copy result').click();
  await expect(page.getByText('Copied')).toBeVisible();
  const [first, symbols = '', third, link] = (await lastCopied(page)).split('\n');
  expect(first).toMatch(/^Geese in Production, shift \d+$/);
  expect([...symbols].sort()).toEqual([...'\u{1F986}\u{1F986}\u{1F986}\u{1FABF}\u{1FABF}\u{1FABF}']);
  expect(third).toBe('3 geese got in.');
  expect(link).toBe('https://dakuaisu.github.io/geese/r/3/');
  await noSidewaysScrolling(page);

  await page.reload();
  await expect(title(page)).toHaveText('3 geese got in.');
  await expect(page.getByText(/^Shift \d+ starts at midnight\.$/)).toBeVisible();
  await expect(button(page, 'Start the shift')).toHaveCount(0);
  isFine();
});

test('Today’s shift can be left in the middle', async ({ page }) => {
  await page.goto('./#/today');
  await button(page, 'Start the shift').click();
  await expect(report(page)).toBeVisible();
  const first = await report(page).innerText();
  await page.reload();
  await expect(report(page)).toBeVisible();
  expect(await report(page).innerText()).toBe(first);
});

test('a phone with a share sheet uses it', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'This screen has no touch');
  await page.addInitScript(() => {
    const shared: string[] = [];
    Object.assign(globalThis, { copied: shared });
    Object.defineProperty(navigator, 'share', { value: ({ text }: { text: string }) => Promise.resolve(void shared.push(text)), configurable: true });
  });
  await page.goto('./#/today');
  await button(page, 'Start the shift').click();
  await stampAll(page, 'LGTM', button(page, /^(Share|Copy) result$/));
  test.skip(await button(page, 'Copy result').isVisible(), 'This browser says it has a mouse');
  await button(page, 'Share result').click();
  await expect.poll(() => lastCopied(page)).toContain('/geese/r/3/');
});

test('a report written for a friend can be opened in a clean browser and caught', async ({ page, browser, baseURL }) => {
  const isFine = watch(page, baseURL);
  await catchCopies(page);
  await page.goto('./#/write');
  await button(page, /Kevin Pro Max/).click();
  await button(page, 'I packed all 100 ducks.').or(page.getByRole('button', { name: /^I packed all/ })).first().click();
  await button(page, 'All green.').click();
  await button(page, 'All the tests pass.').click();
  await button(page, 'The Buy button works.').click();
  await button(page, 'Next').click();
  await button(page, 'All the tests pass.').click();
  await button(page, 'Next').click();
  await page.getByLabel('Your name, if you like').fill('Sam');
  await button(page, 'Copy link').click();
  await expect(page.getByText('Copied. Send it to someone who trusts you.')).toBeVisible();
  const link = await lastCopied(page);
  expect(link).toMatch(/^https:\/\/dakuaisu\.github\.io\/geese\/#\/from\/[\w-]+$/);
  isFine();

  const clean = await browser.newContext({ viewport: page.viewportSize(), ...(baseURL && { baseURL }) });
  const friend = await clean.newPage();
  const isFineToo = watch(friend, baseURL);
  await friend.goto(link.replace('https://dakuaisu.github.io/geese/', './'));
  await expect(title(friend)).toHaveText('Sam sent you a report');
  await button(friend, 'Read it').click();
  await expect(title(friend)).toHaveText('Report from Kevin Pro Max');
  await expect(claim(friend, 2)).toHaveText(/All the tests pass\./);
  await claim(friend, 2).click();
  await button(friend, /^Test button/).click();
  await button(friend, /^Press it/).click();
  await expect(report(friend).getByText('0 tests ran. 0 failed.')).toBeVisible();
  await button(friend, 'Send back').click();
  await expect(title(friend)).toHaveText('You caught Sam’s goose.');
  await noSidewaysScrolling(friend);
  await button(friend, 'Send one back').click();
  await expect(title(friend)).toHaveText('Who are you today?');
  isFineToo();
  await clean.close();
});

test('a report says what was picked, and “Copied” only means this one', async ({ page }) => {
  await catchCopies(page);
  await page.goto('./#/write');
  await button(page, /Gary Turbo/).click();
  // The numbers in these depend on what comes before them.
  for (const [kind, words] of [['It’s finished.', /^I packed all/], ['It’s huge.', /^Sales are up/], ['It adds up.', /^She got her/]] as const) {
    await button(page, kind).click();
    await page.getByRole('button', { name: words }).click();
  }
  const picked = [];
  for (const kind of ['It’s finished.', 'It’s huge.', 'It adds up.']) {
    await button(page, kind).click();
    picked.push((await page.locator('.choices [aria-pressed=true]').innerText()).replace(/^\d\s*/, ''));
  }
  await button(page, 'Next').click();
  await expect(page.locator('.choices button')).toHaveText(picked);
  await page.locator('.choices button').first().click();
  await button(page, 'Next').click();
  await expect(page.locator('.written li')).toHaveText(picked);

  const name = page.getByLabel('Your name, if you like');
  await name.fill('Bartholomew Cubbins the Third');
  await expect(name).toHaveValue('Bartholomew Cubb');
  await button(page, 'Copy link').click();
  await expect(page.getByText('Copied. Send it to someone who trusts you.')).toBeVisible();
  const first = await lastCopied(page);
  await name.fill('Bart');
  await expect(page.getByText(/^Copied/)).toBeHidden();
  await button(page, 'Copy link').click();
  await expect(page.getByText(/^Copied/)).toBeVisible();
  expect(await lastCopied(page)).not.toBe(first);
  await page.goto((await lastCopied(page)).replace('https://dakuaisu.github.io/geese/', './'));
  await button(page, 'Read it').click();
  await expect(report(page).locator('.say')).toHaveText(picked);
});

test('picked claims stay in sight, can be taken out, and say what could catch them', async ({ page }) => {
  await page.goto('./#/write');
  await button(page, /Gary Turbo/).click();
  await button(page, 'All green.').click();
  await button(page, 'All the tests pass.').click();
  await button(page, 'It works.').click();
  await button(page, 'Every duck floats.').click();
  await button(page, 'It’s finished.').click();
  const picked = page.locator('.picked button');
  await expect(picked).toHaveText(['All the tests pass.', 'Every duck floats.']);
  await expect(picked.first()).toBeInViewport();
  await picked.first().click();
  await expect(picked).toHaveText(['Every duck floats.']);
  await button(page, 'Every box is full.').click();
  await button(page, 'I was there.').click();
  await button(page, 'I locked the back door.').click();
  await button(page, 'Next').click();
  await expect(page.locator('.choices li small')).toHaveText(['Bathtub, 30 min', 'Scale, 30 min', 'Security camera, 60 min']);
});

test('broken links end up in the post', async ({ page, baseURL }) => {
  const isFine = watch(page, baseURL);
  const pack = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const broken = ['', 'nonsense', '%E0%A4%A', pack(null), pack([1, 'todd', ['packed', 'tests', 'thanks'], 'floats', 'x', 'Sam']), pack([1, 'todd', ['packed', 'tests', 'thanks'], 'tests', 'x', '<img src=x onerror=alert(1)>'])];
  for (const code of broken) {
    await page.goto(`./#/from/${code}`);
    await expect(title(page)).toHaveText('This report got lost in the post.');
  }
  await button(page, 'Play the game').click();
  await expect(page.getByText('Welcome to Puddle.')).toBeVisible();
  isFine();
});

test('a name is only ever plain text', async ({ page }) => {
  const code = Buffer.from(JSON.stringify([1, 'todd', ['packed', 'tests', 'thanks'], 'tests', 'x', '<b>Sam</b>'])).toString('base64url');
  await page.goto(`./#/from/${code}`);
  await expect(title(page)).toHaveText('<b>Sam</b> sent you a report');
});

for (const geese of [0, 1, 2, 3]) {
  test(`result page ${geese} has its own picture and sends people on`, async ({ page, request, baseURL }) => {
    const html = await (await request.get(`r/${geese}/`)).text();
    const tag = (property: string) => new RegExp(`property="${property}" content="([^"]+)"`).exec(html)?.[1];
    expect(tag('og:image')).toBe(`https://dakuaisu.github.io/geese/r/${geese}/picture.png`);
    expect(tag('og:url')).toBe(`https://dakuaisu.github.io/geese/r/${geese}/`);
    expect(tag('og:title')).toMatch(geese === 0 ? /^No geese got in$/ : new RegExp(`^${geese} g`));
    const picture = await request.get(`r/${geese}/picture.png`);
    expect(picture.headers()['content-type']).toBe('image/png');
    const bytes = await picture.body();
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
    await page.goto(`./r/${geese}/`);
    await expect(page).toHaveURL(`${baseURL}#/today`);
  });
}
