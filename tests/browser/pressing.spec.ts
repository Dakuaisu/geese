import { expect, test, type Page } from '@playwright/test';
import { button, claim, remember, report, save, savedNow, savedStory, startDayOne, title } from './helpers';
import { chipsReport, honestFirst, lastReport, twoLies, workday } from './stories';

const atWork = (story: object, more: object = {}) => save({ atWork: true, games: { story }, settings: { lessMotion: false }, ...more });
const slip = (page: Page) => page.getByRole('dialog', { name: 'A goose got in' });
const hold = async (page: Page, key: string) => {
  for (let i = 0; i < 25; i++) {
    await page.keyboard.down(key);
    await page.waitForTimeout(33);
  }
  await page.keyboard.up(key);
};

test('Enter hurries a goose along, but doesn’t close its slip', async ({ page }) => {
  await remember(page, atWork(twoLies()));
  await page.goto('./');
  await button(page, 'LGTM').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter');
  await expect(slip(page)).toBeVisible();
  await page.waitForTimeout(700);
  await expect(slip(page)).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(slip(page)).toBeHidden();
});

test('hurrying the last report along doesn’t skip the evening', async ({ page, hasTouch }) => {
  await remember(page, atWork(lastReport(4, false)));
  await page.goto('./');
  const lgtm = button(page, 'LGTM');
  if (hasTouch) {
    // The second tap is in the same place, where the evening's own button turns up on a phone.
    const box = await lgtm.boundingBox();
    if (!box) throw new Error('No stamp to tap');
    const tap = () => page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await tap();
    await page.waitForTimeout(400);
    await tap();
  } else {
    await lgtm.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);
    await page.keyboard.press('Enter');
  }
  await expect(title(page)).toHaveText('Thursday, day 4');
  await expect(button(page, 'Start Friday')).toBeVisible();
  await page.waitForTimeout(500);
  expect((await savedStory(page)).phase).toBe('evening');
  await button(page, 'Start Friday').click();
  await expect(button(page, 'Thanks, Chip')).toBeVisible();
});

test('hurrying the very last stamp along doesn’t skip the ending', async ({ page }) => {
  await remember(page, atWork(chipsReport()));
  await page.goto('./');
  await button(page, 'LGTM').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  await page.keyboard.press('Enter');
  await expect(title(page)).toHaveText(/Days since last human/);
  await page.waitForTimeout(500);
  await expect(title(page)).toHaveText(/Days since last human/);
});

test('holding Enter on a stamp only stamps one report', async ({ page }) => {
  await remember(page, atWork(honestFirst(7)));
  await page.goto('./');
  await button(page, 'LGTM').focus();
  await hold(page, 'Enter');
  expect((await savedStory(page)).record.stamped).toBe(1);
});

test('pressing Enter twice, or holding it, doesn’t forget the story', async ({ page }) => {
  await remember(page, save({ games: { story: workday(12) } }));
  await page.goto('./#/settings');
  const again = button(page, 'Start again');
  await again.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeHidden();
  await again.focus();
  await hold(page, 'Enter');
  expect((await savedStory(page)).day).toBe(12);
});

test('a friend’s link doesn’t use up the pointing hand', async ({ page }) => {
  const friend = Buffer.from(JSON.stringify([1, 'gary', ['total', 'floats', 'study'], 'total', 'x', 'Sam'])).toString('base64url');
  await page.goto(`./#/from/${friend}`);
  await button(page, 'Read it').click();
  await claim(page, 1).click();
  await button(page, /^Bathtub/).click();
  await button(page, 'LGTM').click();
  await expect(slip(page)).toBeVisible({ timeout: 10_000 });
  await slip(page).getByRole('button', { name: 'OK' }).click();
  await expect(title(page)).toHaveText('Sam got a goose past you.');
  expect((await savedNow(page)).earned.taught).toBe(0);

  await startDayOne(page);
  await expect(report(page).locator('.pointing-hand')).toBeVisible();
});
