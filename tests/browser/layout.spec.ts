import { expect, test, type Page } from '@playwright/test';
import { button, claim, remember, report, save, startWork } from './helpers';
import { checkedAll, onAGoose, signedEverything, twoLies } from './stories';

// These pick their own sizes, so once is enough.
test.skip(({ viewport }) => viewport?.width !== 1440, 'Only needs to run once');

/** Pairs of things on screen that cover each other. */
const covering = (page: Page, these: string, those: string) => page.evaluate(([a, b]) => {
  const box = (element: Element) => ({ element, ...element.getBoundingClientRect().toJSON() as DOMRect });
  const [first, second] = [a, b].map((selector) => [...document.querySelectorAll(selector ?? '')].map(box));
  return (first ?? []).flatMap((one) => (second ?? []).filter((other) => !one.element.closest('.tool')?.contains(other.element)
    && Math.min(one.right, other.right) - Math.max(one.left, other.left) > 1 && Math.min(one.bottom, other.bottom) - Math.max(one.top, other.top) > 1)
    .map((other) => `${one.element.textContent?.slice(0, 20) || a} covers ${other.element.textContent?.slice(0, 20) || b}`));
}, [these, those]);

const story = twoLies();
const sizes = [[844, 390, 100], [667, 375, 100], [568, 320, 100], [390, 844, 130], [390, 844, 150], [375, 667, 130], [375, 667, 150], [768, 1024, 150], [1366, 625, 100], [1440, 900, 150]] as const;
for (const [width, height, text] of sizes) {
  test(`the slip about two lies can be read and closed at ${width}x${height}, text ${text}%`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await remember(page, save({ atWork: true, games: { story }, settings: { text } }));
    await page.goto('./');
    await button(page, 'LGTM').click();
    const slip = page.getByRole('dialog', { name: 'A goose got in' });
    const lines = slip.locator('p');
    await expect(lines).toHaveCount(2);
    await expect(slip.getByRole('button', { name: 'OK' })).toBeInViewport({ ratio: 1 });
    await expect(lines.first()).toBeInViewport();
    await lines.last().scrollIntoViewIfNeeded();
    await expect(lines.last()).toBeInViewport();
    await slip.getByRole('button', { name: 'OK' }).click();
    await expect(slip).toBeHidden();
  });
}

for (const [width, height] of [[932, 430], [844, 390], [750, 342], [667, 331], [568, 320]] as const) {
  test(`a phone held sideways has everything on one screen at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('./#/day/14?geese=7');
    await startWork(page);
    for (const name of ['LGTM', 'Send back', /^Scale/, /^Security camera/, /^Way out/]) await expect(button(page, name)).toBeInViewport({ ratio: 0.9 });
    await expect(claim(page, 1)).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
    expect(await covering(page, '.rule-card, .count, .time', '.storeroom, .bubble')).toEqual([]);

    // The report scrolls inside itself, and tools open over the whole screen.
    await claim(page, 3).click();
    await page.locator('.tool[data-look=lit]').first().click();
    if (await page.getByRole('dialog').isVisible()) {
      await button(page, 'Move it').click();
      await page.locator('.tool[data-look=lit]').first().click();
    }
    await expect(page.locator('.toy-claim')).toBeInViewport({ ratio: 1 });
    await expect(button(page, 'Put it back')).toBeInViewport({ ratio: 1 });
    await button(page, 'Put it back').click();
    await expect(report(page)).toBeVisible();
  });
}

for (const [width, height, text] of [[768, 1024, 100], [820, 1180, 100], [834, 1112, 100], [1024, 768, 100], [1080, 810, 100], [1112, 834, 100], [900, 600, 100], [1024, 1366, 130], [1440, 900, 130]] as const) {
  test(`today’s rule covers nothing, and nothing covers it, at ${width}x${height}, text ${text}%`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await remember(page, save({ settings: { text } }));
    await page.goto('./#/day/14?geese=7');
    await startWork(page);
    expect(await covering(page, '.rule-card', '.storeroom, .door, .clock, .time, .sign, .bubble')).toEqual([]);
    const cut = await page.evaluate(() => (document.querySelector('.rule-card')?.getBoundingClientRect().bottom ?? 0) - (document.querySelector('.wall')?.getBoundingClientRect().bottom ?? 0));
    // The last 10 pixels of the card are empty.
    expect(cut).toBeLessThanOrEqual(8);
  });
}

test('geese sitting on tools never cover the words on the others', async ({ page }) => {
  for (const [width, height] of [[1366, 625], [1280, 600], [1440, 900], [1024, 768], [390, 844]] as const) {
    await page.setViewportSize({ width, height });
    for (let morning = 0; morning < 6; morning++) {
      await page.goto(`./?${morning}#/day/14?geese=9`);
      await expect(page.locator('.sitter')).toHaveCount(3);
      expect(await covering(page, '.sitter', '.tool b, .tool small'), `${width}x${height}`).toEqual([]);
    }
  }
});

test('typing a name on a phone doesn’t turn the key labels on, and they never cover a claim', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#/write');
  await button(page, /Gary Turbo/).click();
  for (const number of [0, 1, 2]) await page.locator('.choices button').nth(number).click();
  await button(page, 'Next').click();
  await page.locator('.choices button').first().click();
  await button(page, 'Next').click();
  await page.getByLabel('Your name, if you like').click();
  await page.keyboard.type('Sam m');
  await expect(page.getByLabel('Your name, if you like')).toHaveValue('Sam m');
  await expect(page.locator('html')).not.toHaveAttribute('data-keys');
  await page.goto('./#/day/3');
  await startWork(page);
  await expect(page.locator('.claims .key').first()).toBeHidden();
  await page.keyboard.press('1');
  await expect(page.locator('.claims .key').first()).toBeVisible();
  expect(await covering(page, '.claims .key', '.claims .say')).toEqual([]);
});

test('nobody misses Susan leaving, however many lies got in', async ({ page }) => {
  await remember(page, save({ atWork: true, games: { story: signedEverything(10) } }));
  for (const [width, height] of [[1440, 900], [1366, 625], [768, 1024], [390, 844], [375, 667], [844, 390], [667, 331]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(`./?${width}`);
    await expect(page.locator('.missed-list li').nth(1)).toBeAttached();
    for (const line of ['Susan was wheeled out at five.', 'She said sorry to the door.']) await expect(page.getByText(line)).toBeInViewport({ ratio: 1 });
  }
});

test('workers sitting on a goose fit under the ceiling', async ({ page }) => {
  const tall = (['kevin', 'nigel', 'gary'] as const).map((who) => onAGoose(who));
  for (const [width, height] of [[1440, 900], [1920, 1080], [1366, 625], [1280, 720], [1024, 768], [900, 600], [768, 1024], [390, 844], [375, 667], [844, 390], [667, 331]] as const) {
    await page.setViewportSize({ width, height });
    for (const [i, story] of tall.entries()) {
      await page.goto('./#/settings');
      await page.evaluate((text) => localStorage.setItem('geese:v1', text), JSON.stringify(save({ atWork: true, games: { story } })));
      await page.goto(`./?${width}.${i}`);
      const top = await page.locator('.worker .body').evaluate((body) => body.getBoundingClientRect().top);
      expect(top, `${story.pile[story.tray[0] ?? 0]?.worker} at ${width}x${height}`).toBeGreaterThanOrEqual(2);
    }
  }
});

test('tools can be told apart in a low window', async ({ page }) => {
  for (const [width, height] of [[1366, 768], [1366, 625], [1280, 720], [1280, 600], [1024, 768], [900, 600]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(`./?${width}.${height}#/day/14`);
    const heights = await page.locator('.tool svg').evaluateAll((all) => all.map((picture) => picture.getBoundingClientRect().height));
    expect(heights).toHaveLength(8);
    expect(Math.min(...heights), `${width}x${height}`).toBeGreaterThanOrEqual(38);
    const cut = await page.locator('.tool').evaluateAll((all) => all.filter((tool) => tool.scrollWidth > tool.clientWidth + 1 || tool.scrollHeight > tool.clientHeight + 2).map((tool) => tool.textContent));
    expect(cut, `${width}x${height}`).toEqual([]);
  }
});

test('a report that goes on says so', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await remember(page, save({ atWork: true, games: { story: checkedAll() } }));
  await page.goto('./');
  const paper = page.locator('.paper');
  await expect(paper).toHaveAttribute('data-more');
  await page.locator('.paper-text').evaluate((text) => { text.scrollTop = text.scrollHeight; });
  await expect(paper).not.toHaveAttribute('data-more');
});

test('with less motion, somebody can still be seen knocking', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#/day/14');
  await startWork(page);
  await expect(page.locator('.knocks')).toBeVisible();
  expect(await page.locator('.knocks').evaluate((marks) => getComputedStyle(marks).opacity)).toBe('1');
});
