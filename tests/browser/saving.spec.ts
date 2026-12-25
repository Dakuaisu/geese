import { expect, test, type Page } from '@playwright/test';
import { start } from '../../src/engine';
import { button, claim, remember, report, save, savedNow, stampAll, startWork, title } from './helpers';
import { workday } from './stories';

const result = (page: Page) => button(page, /^(Share|Copy) result$/);

test('an older tab catches up when a shift is finished in another one', async ({ page, context }) => {
  await page.goto('./#/today');
  await button(page, 'Start the shift').click();
  const older = await context.newPage();
  await older.goto('./#/today');
  await expect(report(older)).toBeVisible();

  await stampAll(page, 'LGTM', result(page));
  const finished = (await savedNow(page)).earned.shifts;
  expect(Object.values(finished)).toEqual([expect.stringMatching(/^[dg]{6}$/)]);
  await expect(title(older)).toHaveText('3 geese got in.');
  await older.reload();
  await expect(title(older)).toHaveText('3 geese got in.');
  expect((await savedNow(older)).earned.shifts).toEqual(finished);
});

test('a tab that slept through it can’t undo a finished shift either', async ({ page, context }) => {
  await page.goto('./#/today');
  await button(page, 'Start the shift').click();
  const older = await context.newPage();
  await older.addInitScript(() => addEventListener('storage', (event) => event.stopImmediatePropagation(), { capture: true }));
  await older.goto('./#/today');
  await expect(report(older)).toBeVisible();

  await stampAll(page, 'LGTM', result(page));
  const finished = (await savedNow(page)).earned.shifts;
  await claim(older, 1).click();
  expect((await savedNow(older)).earned.shifts).toEqual(finished);
  await older.reload();
  await expect(title(older)).toHaveText('3 geese got in.');
});

const linkFrom = (name: string, seed: string) => `./#/from/${Buffer.from(JSON.stringify([1, 'gary', ['total', 'floats', 'study'], 'total', seed, name])).toString('base64url')}`;

test('“Front desk” goes to the front desk, even with a story left in the middle of a day', async ({ page }) => {
  await page.addInitScript((text) => localStorage.setItem('geese:v1', text), JSON.stringify(save({ atWork: true, games: { story: workday(4) } })));
  for (const [visit, link] of ['./#/today', './#/overtime', './#/settings', linkFrom('Sam', 'x')].entries()) {
    await page.goto(link.replace('./', `./?${visit}`));
    if (link.endsWith('today')) await button(page, 'Start the shift').click();
    await button(page, 'Front desk').first().click();
    await expect(title(page)).toHaveText('Geese in Production');
    await expect(button(page, /^Go to work/)).toContainText('Thursday, day 4');
  }
});

test('“Start again” keeps an unfinished shift and an overtime run', async ({ page }) => {
  const shift = await page.evaluate(() => Math.max(1, Math.round((Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) - Date.UTC(2026, 11, 24)) / 86_400_000) + 1));
  const today = start('daily', String(shift));
  const overtime = { ...start('overtime', 'ot'), day: 3 };
  await remember(page, save({ games: { story: workday(6), today, overtime } }));
  await page.goto('./#/settings');
  await button(page, 'Start again').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Start again' }).click();
  await button(page, 'Skip').click();
  await button(page, 'Front desk').click();
  await expect(button(page, /^Go to work/)).toContainText('Monday, day 1');
  await expect(button(page, /^Today’s shift/)).toContainText(`Shift ${shift}. 6 left.`);
  await button(page, /^Overtime/).click();
  await expect(report(page)).toBeVisible();
  expect((await savedNow(page)).games.overtime?.day).toBe(3);
});

test('each friend’s link is only played once, even after opening another', async ({ page }) => {
  for (const [name, seed] of [['Sam', 'one'], ['Ann', 'two']] as const) {
    await page.goto(linkFrom(name, seed));
    await button(page, 'Read it').click();
    await stampAll(page, 'LGTM', button(page, 'Send one back'));
    await expect(title(page)).toHaveText(`${name} got a goose past you.`);
  }
  await page.goto(linkFrom('Sam', 'one'));
  await expect(title(page)).toHaveText('Sam got a goose past you.');
  await expect(button(page, 'Read it')).toHaveCount(0);
});

test('a friend’s report saved by an older version of the game is still there', async ({ page }) => {
  const link = linkFrom('Sam', 'old');
  await remember(page, save({ games: { story: null, today: null, overtime: null, friend: start('friend', link.split('/').at(-1) ?? '') } }));
  await page.goto(link);
  await expect(report(page)).toBeVisible();
});

test('the front desk talks about the shift it will open', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-05T00:20:00'));
  const yesterday = { ...start('daily', '12'), tray: [2, 3, 4] };
  await remember(page, save({ games: { today: yesterday } }));
  await page.goto('./');
  await expect(button(page, /^Today’s shift/)).toContainText('Shift 12. 3 left.');
  await button(page, /^Today’s shift/).click();
  await expect(page.getByText(/12/).first()).toBeAttached();
  expect((await savedNow(page)).games.today?.day).toBe(12);
});

test('a goose can be moved before the day starts', async ({ page }) => {
  await page.goto('./#/day/7?geese=4');
  const blocked = page.locator('.tool[data-goose]');
  await expect(blocked).toHaveCount(2);
  await blocked.first().click();
  await button(page, 'Move it').click();
  await expect(blocked).toHaveCount(1);
  await startWork(page);
  await expect(page.locator('.time')).toContainText('9:20');
});

test('the front desk notices a new day when the player comes back to it', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-05T23:50:00') });
  await remember(page, save());
  await page.goto('./');
  await expect(button(page, /^Today’s shift/)).toContainText('Shift 13. 6 reports.');
  await page.clock.setFixedTime(new Date('2027-01-06T00:10:00'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(button(page, /^Today’s shift/)).toContainText('Shift 14. 6 reports.');
});
