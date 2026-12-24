import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { button, claim, noSidewaysScrolling, startWork, watch } from './helpers';

const save = (more: object = {}) => ({
  shape: 1, atWork: false, picks: {}, games: {},
  earned: { met: true, taught: 3, daysDone: 6, seen: ['count', 'people', 'place'], shifts: {}, bestOvertime: 4 },
  settings: { sound: true, volume: 0.6, text: 100, lessMotion: true, quickTools: false },
  ...more,
});
const remember = (page: Page, saved: object) => page.addInitScript((text) => { if (!localStorage.getItem('geese:v1')) localStorage.setItem('geese:v1', text); }, JSON.stringify(saved));

async function isWellMade(page: Page) {
  await noSidewaysScrolling(page);
  // Half-faded text has half the contrast, so let the fades finish.
  await page.evaluate(() => Promise.all(document.getAnimations().filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity).map((animation) => animation.finished)));
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter(({ impact }) => impact === 'serious' || impact === 'critical').map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.html).join(' | ')}`)).toEqual([]);
}

const friend = Buffer.from(JSON.stringify([1, 'gary', ['total', 'floats', 'study'], 'total', 'x', 'Sam'])).toString('base64url');
const screens = { 'the front desk': '', 'Today’s shift': 'today', 'Write a report': 'write', 'a friend’s report': `from/${friend}`, 'a lost report': 'from/lost', overtime: 'overtime', 'the field guide': 'guide', settings: 'settings', sounds: 'sounds' };

for (const [name, path] of Object.entries(screens)) {
  test(`${name} fits, works for everyone and asks nobody else for anything`, async ({ page, baseURL }) => {
    const isFine = watch(page, baseURL);
    await remember(page, save());
    await page.goto(`./#/${path}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await isWellMade(page);
    isFine();
  });
}

test('the first visit and the desk do too, in every state', async ({ page, baseURL }) => {
  const isFine = watch(page, baseURL);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await isWellMade(page);
  await page.goto('./#/day/14?geese=7');
  await expect(button(page, 'Thanks, Chip')).toBeVisible();
  await isWellMade(page);
  await startWork(page);
  await isWellMade(page);
  await claim(page, 1).click();
  await isWellMade(page);
  await page.locator('.tool[data-goose]').first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await isWellMade(page);
  await button(page, 'Move it').click();
  const lit = page.locator('.tool[data-look=lit]').first();
  if (await lit.isVisible()) {
    await lit.click();
    await isWellMade(page);
  }
  isFine();
});

test('three slips never cover a claim or each other', async ({ page }) => {
  await remember(page, save({ settings: { sound: false, volume: 0, text: 100, lessMotion: true, quickTools: true } }));
  await page.goto('./#/day/12');
  await startWork(page);
  for (const number of [1, 2, 3]) {
    if (await claim(page, number).getAttribute('aria-pressed') !== 'true') await claim(page, number).click();
    await page.locator('.tool[data-look=lit]').first().click();
    await expect(page.locator('.slip')).toHaveCount(number);
  }
  await expect(page.locator('[data-printing]')).toHaveCount(0);
  const overlaps = await page.evaluate(() => {
    const box = (element: Element | null) => element?.getBoundingClientRect() ?? new DOMRect();
    const hits = (a: DOMRect, b: DOMRect) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3;
    const words = [...document.querySelectorAll('.say, .sticker')].map(box);
    const slips = [...document.querySelectorAll('.slip')].map(box);
    return slips.flatMap((slip, i) => [...words.filter((word) => hits(slip, word)).map(() => `slip ${i + 1} covers words`), ...slips.slice(i + 1).filter((other) => hits({ ...slip, bottom: slip.bottom - 14 } as DOMRect, other)).map(() => `slip ${i + 1} covers the next one`)]);
  });
  expect(overlaps).toEqual([]);
});

test('everything still fits with the largest text', async ({ page }) => {
  await remember(page, save({ settings: { sound: false, volume: 0, text: 150, lessMotion: true, quickTools: true } }));
  for (const path of ['', 'today', 'write', 'guide', 'settings', 'day/11?geese=5']) {
    await page.goto(`./#/${path}`);
    await expect(page.locator('main')).toBeVisible();
    await noSidewaysScrolling(page);
  }
  await startWork(page);
  await noSidewaysScrolling(page);
  await expect(button(page, 'LGTM')).toBeInViewport();
  await expect(button(page, 'Send back')).toBeInViewport();
});

test('M mutes, and says so', async ({ page }) => {
  await remember(page, save());
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press('m');
  await expect(page.getByRole('status').getByText('Sound off')).toBeAttached();
  await page.goto('./#/settings');
  await expect(page.getByRole('switch', { name: /^Sound/ })).not.toBeChecked();
});

test('nothing can push the game sideways', async ({ page }) => {
  await remember(page, save());
  await page.goto('./#/day/14?geese=7');
  await startWork(page);
  await page.keyboard.press('1');
  for (let i = 0; i < 25; i++) await page.keyboard.press('Tab');
  expect(await page.evaluate(() => [document.scrollingElement, ...document.querySelectorAll('main, .wall, .desk')].map((element) => element?.scrollLeft ?? 0))).toEqual([0, 0, 0, 0]);
});

test('settings are kept, and the story can be started again', async ({ page }) => {
  await remember(page, save());
  await page.goto('./#/settings');
  await page.getByRole('radio', { name: '130%' }).check();
  await page.getByRole('switch', { name: /Quick tools/ }).check();
  await page.reload();
  await expect(page.getByRole('radio', { name: '130%' })).toBeChecked();
  await expect(page.getByRole('switch', { name: /Quick tools/ })).toBeChecked();
  expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--text'))).toBe('1.3');
  await button(page, 'Start again').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Start again' }).click();
  await expect(page.getByText('Welcome to Puddle.')).toBeVisible();
});

test('the game works when storage is blocked', async ({ page, baseURL }) => {
  const isFine = watch(page, baseURL);
  await page.addInitScript(() => {
    const blocked = () => { throw new DOMException('Blocked', 'SecurityError'); };
    Object.defineProperty(globalThis, 'localStorage', { get: blocked });
  });
  await page.goto('./');
  await button(page, 'Skip').click();
  await startWork(page);
  await button(page, 'LGTM').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Report from Todd Mini');
  isFine();
});

test('a saved game that can’t be read doesn’t lock the player out', async ({ page }) => {
  await remember(page, save({ atWork: true, games: { story: { phase: 'work', nonsense: true } } }));
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('That wasn’t you');
  await button(page, 'Start again').click();
  await expect(page.getByText('Welcome to Puddle.')).toBeVisible();
});

test('only one key is ever used in storage', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.setItem('someone-else', 'theirs'));
  await button(page, 'Skip').click();
  await startWork(page);
  expect(await page.evaluate(() => Object.keys(localStorage).sort())).toEqual(['geese:v1', 'someone-else']);
});

test('overtime opens after day 5 and counts shifts', async ({ page }) => {
  await remember(page, save({ earned: { met: true, taught: 3, daysDone: 4, seen: [], shifts: {}, bestOvertime: 0 } }));
  await page.goto('./#/overtime');
  await expect(page.getByText('It opens when you’ve finished day 5.')).toBeVisible();
  await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('geese:v1') ?? '{}') as { earned: { daysDone: number } };
    saved.earned.daysDone = 5;
    localStorage.setItem('geese:v1', JSON.stringify(saved));
  });
  await page.reload();
  await button(page, 'Start shift 1').click();
  await expect(page.getByRole('article')).toBeVisible();
});
