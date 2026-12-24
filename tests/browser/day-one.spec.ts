import { expect, test } from '@playwright/test';
import { button, claim, noSidewaysScrolling, report, savedStory, startDayOne, title, watch } from './helpers';

test('day 1 can be finished with only the keyboard', async ({ page, baseURL }) => {
  const isFine = watch(page, baseURL);
  await page.goto('./');
  for (let line = 0; line < 4; line++) await page.keyboard.press('Enter');
  await expect(page.getByText('Hi, human!').first()).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(title(page)).toHaveText('Monday, day 1');
  await page.keyboard.press('Enter');

  await expect(title(page)).toHaveText('Report from Susan (Legacy)');
  await page.keyboard.press('1');
  await page.keyboard.press('w');
  await page.keyboard.press('Enter');
  await expect(report(page).getByText('20 in the water. 20 floating.')).toBeVisible();
  await expect(page.locator('kbd').first()).toBeVisible();
  await page.keyboard.press('l');

  await expect(title(page)).toHaveText('Report from Todd Mini');
  await page.keyboard.press('1');
  await page.keyboard.press('q');
  await page.keyboard.press('Enter');
  await expect(report(page).getByText('20 ducks weigh 1 kg.')).toBeVisible();
  await page.keyboard.press('b');

  await expect(claim(page, 1)).toHaveText(/Every box is full/);
  await page.keyboard.press('l');
  await expect(title(page)).toHaveText('Monday, day 1');
  await expect(page.getByText('A quiet day. Chip is worried.')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Meet Brenda.').first()).toBeVisible();
  isFine();
});

test('day 1 can be finished with only taps', async ({ page, baseURL, hasTouch }) => {
  test.skip(!hasTouch, 'This screen has no touch');
  const isFine = watch(page, baseURL);
  await page.goto('./');
  for (let line = 0; line < 4; line++) await page.locator('.intro-next').tap();
  await button(page, 'Thanks, Chip').tap();
  await button(page, 'Start work').tap();
  await claim(page, 1).tap();
  await button(page, /^Bathtub/).tap();
  await button(page, /^Tip them in the bath/).tap();
  await expect(report(page).getByText('20 in the water. 20 floating.')).toBeVisible();
  await button(page, 'LGTM').tap();
  await expect(title(page)).toHaveText('Report from Todd Mini');
  await claim(page, 1).tap();
  await button(page, /^Scale/).tap();
  await button(page, /^Put it on the scale/).tap();
  await expect(report(page).getByText('20 ducks weigh 1 kg.')).toBeVisible();
  await button(page, 'Send back').tap();
  await expect(claim(page, 1)).toHaveText(/Every box is full/);
  await button(page, 'LGTM').tap();
  await expect(page.getByText('Geese in the building')).toBeVisible();
  await noSidewaysScrolling(page);
  isFine();
});

test('signing Todd’s first report lets in a goose, and the slip says why', async ({ page, baseURL }) => {
  const isFine = watch(page, baseURL);
  await startDayOne(page);
  await button(page, 'LGTM').click();
  await expect(title(page)).toHaveText('Report from Todd Mini');
  const said = await claim(page, 1).innerText();
  await button(page, 'LGTM').click();
  const slip = page.getByRole('dialog', { name: 'A goose got in' });
  await expect(slip).toBeVisible({ timeout: 10_000 });
  await expect(slip).toContainText(`Todd Mini said “${said.replace(/^1\s*/, '').trim()}” It wasn’t true:`);
  await expect(page.locator('.bird')).toHaveCount(1);
  await slip.getByRole('button', { name: 'OK' }).click();
  await expect(slip).toBeHidden();
  await expect(page.getByText(/1 of 10 geese|1 goose in the building/)).toBeVisible();
  isFine();
});

test('a reload in the middle of a report changes nothing', async ({ page }) => {
  await startDayOne(page);
  await claim(page, 1).click();
  await button(page, /^Bathtub/).click();
  await button(page, /^Tip them in the bath/).click();
  await expect(report(page).getByText('20 in the water. 20 floating.')).toBeVisible();
  await expect(page.locator('[data-printing]')).toHaveCount(0);
  await expect(page.locator('.bubble .unsaid')).toHaveText('');
  const look = async () => ({ report: await report(page).innerText(), time: await page.locator('.time').innerText(), says: await page.locator('.bubble').innerText(), picked: await claim(page, 1).getAttribute('aria-pressed'), story: await savedStory(page) });
  const before = await look();
  await page.reload();
  await expect(report(page)).toBeVisible();
  expect(await look()).toEqual(before);
});
