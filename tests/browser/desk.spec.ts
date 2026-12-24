import { expect, test } from '@playwright/test';
import { button, claim, remember, report, save, savedStory, startWork, title } from './helpers';
import { honestFirst, slowToCheck, workday } from './stories';

test('a stamp works while a tool is out', async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) <= 760, 'The tool covers the stamps on a phone');
  await remember(page, save({ atWork: true, games: { story: honestFirst(7) } }));
  await page.goto('./');
  for (const press of [() => button(page, 'LGTM').click(), () => page.keyboard.press('l')]) {
    const before = (await savedStory(page)).record.stamped;
    await claim(page, 1).click();
    await page.locator('.tool[data-look=lit]').first().click();
    await expect(page.locator('.toy')).toBeVisible();
    await press();
    await expect(page.locator('.toy')).toHaveCount(0);
    expect((await savedStory(page)).record.stamped).toBe(before + 1);
    await expect(claim(page, 1)).toBeVisible();
    await expect(page.locator('.mark')).toHaveCount(0);
  }
});

test('the right mouse button never uses a tool', async ({ page }) => {
  await page.goto('./#/day/8');
  await startWork(page);
  const open = async (tool: string) => {
    for (const number of [1, 2, 3]) {
      if (await claim(page, number).getAttribute('aria-pressed') !== 'true') await claim(page, number).click();
      const lit = page.locator(`.tool[data-tool=${tool}][data-look=lit]`);
      if (await lit.isVisible()) {
        await lit.click();
        return true;
      }
    }
    return false;
  };
  let tried = 0;
  for (const tool of ['scale', 'tub', 'phone', 'lens', 'receipts', 'cards', 'test', 'camera']) {
    if (!await open(tool)) continue;
    tried++;
    await page.locator('.toy').click({ button: 'right' });
    await page.locator('.toy').click({ button: 'middle' });
    await expect(button(page, 'Put it back')).toBeVisible();
    await button(page, 'Put it back').click();
  }
  expect(tried).toBeGreaterThan(0);
  await expect(page.locator('.slip')).toHaveCount(0);
});

for (const phase of ['morning', 'work', 'evening'] as const) {
  test(`every goose is somewhere on screen: ${phase}`, async ({ page }) => {
    const story = { ...workday(7, 6), phase, ...(phase === 'evening' && { tray: [], sitting: {} }) };
    await remember(page, save({ atWork: true, games: { story }, settings: { lessMotion: false } }));
    await page.clock.install();
    await page.goto('./');
    // They pick something new every 6 to 15 seconds, so in a minute they'll have tried most things.
    for (let seconds = 0; seconds < 60; seconds += 1.5) {
      await page.clock.runFor(1500);
      const seen = await page.evaluate(() => document.querySelectorAll('.bird:not([data-going]), .on-clock, .tray .goose, .tool .guest, .tool .sitter, .crossing .goose, .worker use[href="#goose-body"]').length);
      expect(seen, `after ${seconds} seconds`).toBe(6);
    }
  });
}

test('with less motion, the gosling stays where it is', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#/day/14');
  const gosling = page.locator('.gosling');
  const before = await gosling.boundingBox();
  await page.mouse.move(40, 200);
  await page.mouse.move(300, 220);
  expect(await gosling.boundingBox()).toEqual(before);
});

test('the slip from the magnifier prints like the others, and all of it is in view', async ({ page }) => {
  const story = workday(12);
  const index = story.pile.findIndex((job) => job.claims[2]?.checks.lens);
  await remember(page, save({ atWork: true, games: { story: { ...story, tray: [index, ...story.tray.filter((other) => other !== index)], sitting: {} } }, settings: { lessMotion: false } }));
  await page.goto('./');
  await claim(page, 3).click();
  await button(page, /^Magnifier/).click();
  await page.locator('.toy').press('Enter');
  await expect(page.locator('.slip[data-printing]')).toBeVisible();
  const cut = await page.locator('.slip').evaluate((slip) => {
    const paper = slip.closest('.paper')?.getBoundingClientRect() ?? new DOMRect();
    const { top, bottom } = slip.getBoundingClientRect();
    return Math.max(paper.top - top, bottom - paper.bottom);
  });
  expect(cut).toBeLessThanOrEqual(0);
});

test('the note says “no time” when there are checks left that take too long', async ({ page }) => {
  const day = slowToCheck();
  await remember(page, save({ atWork: true, games: { story: { ...day, clock: day.end - 35, closing: 'time' } } }));
  await page.goto('./');
  await expect(report(page).getByRole('status')).toHaveText('There’s no time to check anything else. Stamp this one.');
  await expect(title(page)).toHaveText(/^Report from/);
});
