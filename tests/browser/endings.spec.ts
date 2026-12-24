import { expect, test, type Page } from '@playwright/test';
import { button, claim, noSidewaysScrolling, report, stampAll, startWork, title, watch } from './helpers';

async function toTheLastReport(page: Page) {
  await page.goto('./#/day/15');
  await startWork(page);
  const next = button(page, 'See what Chip wants');
  await stampAll(page, 'LGTM', next);
  await next.click();
  await expect(title(page)).toHaveText('Report from Chip');
  await expect(report(page).getByText('Job: decide if we still need a human.')).toBeVisible();
}

test('keep: Chip’s report is sent back with proof', async ({ page, baseURL }) => {
  const isFine = watch(page, baseURL);
  await toTheLastReport(page);

  // Without proof, the same report comes straight back.
  await button(page, 'Send back').click();
  await expect(page.getByText('You’re absolutely right! Here it is again.').first()).toBeVisible();
  await expect(title(page)).toHaveText('Report from Chip');

  await claim(page, 3).click();
  await button(page, /^Security camera/).click();
  await page.locator('.toy').click();
  await expect(report(page).getByText('The door was held open by Chip.')).toBeVisible();
  await button(page, 'Send back').click();
  await expect(title(page)).toHaveText(/Days since last goose/);
  await expect(page.getByText('You still get to sign it.')).toBeVisible();
  await noSidewaysScrolling(page);
  isFine();
});

test('replaced: Chip’s report is approved', async ({ page, baseURL }) => {
  const isFine = watch(page, baseURL);
  await toTheLastReport(page);
  await button(page, 'LGTM').click();
  await expect(title(page)).toHaveText(/Days since last human/);
  await noSidewaysScrolling(page);
  isFine();
});

test('left: the player goes home', async ({ page, baseURL }) => {
  const isFine = watch(page, baseURL);
  await toTheLastReport(page);
  await button(page, /^Way out/).click();
  await button(page, 'Go home').click();
  await expect(title(page)).toHaveText('You went home at three');
  isFine();
});

test('takeover: ten geese, and then it’s Monday again', async ({ page, baseURL }) => {
  const isFine = watch(page, baseURL);
  await page.goto('./#/day/7?geese=9');
  await startWork(page);
  const again = button(page, 'Go back to Monday');
  await stampAll(page, 'LGTM', again);
  await expect(title(page)).toHaveText('The geese are in charge now');
  await noSidewaysScrolling(page);
  await again.click();
  await button(page, 'Thanks, Chip').click();
  await expect(title(page)).toHaveText('Monday, day 6');
  isFine();
});
