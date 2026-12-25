// How it feels to play: walking, dragging, waiting and reading.
import { expect, test, type Page } from '@playwright/test';
import type { State } from '../../src/engine';
import { button, claim, remember, save, savedStory, startDayOne, startWork } from './helpers';
import { chipsReport, claimAbout, lastReport, toddTwice, workday } from './stories';

const atWork = (story: State, settings: object = {}) => save({ atWork: true, games: { story }, settings: { lessMotion: false, ...settings } });
const once = () => test.skip(({ viewport }) => viewport?.width !== 1440, 'Only needs to run once');

/** From here on, time only passes when a test says so. */
async function stopTheClock(page: Page) {
  await page.clock.pauseAt(new Date('2027-01-05T12:00:00'));
}
/** The browser has drawn everything that just happened. */
const drawn = (page: Page) => page.evaluate(() => new Promise((resolve) => { requestAnimationFrame(() => requestAnimationFrame(resolve)); }));

async function takeOut(page: Page, tool: string, id: string, lie = false) {
  const { story, number } = claimAbout(id, lie);
  await remember(page, atWork(story));
  await page.goto('./');
  await claim(page, number).click();
  await page.locator(`.tool[data-tool=${tool}]`).click();
  // It grows as it opens, and nothing can be measured until it's done.
  await page.locator('.toy-panel').evaluate((panel) => Promise.all(panel.getAnimations().map((animation) => animation.finished)));
}
/** Adds up how long something is true, frame by frame. */
const timeSpent = (page: Page, is: string, ms: number) => page.evaluate(([source, length]) => new Promise<number>((resolve) => {
  const now = new Function(`return ${source}`) as () => boolean;
  const start = performance.now();
  let before = start;
  let total = 0;
  requestAnimationFrame(function look(time) {
    if (now()) total += time - before;
    before = time;
    if (time - start < Number(length)) requestAnimationFrame(look);
    else resolve(total);
  });
}), [is, ms] as const);

test.describe('walking', () => {
  once();
  test('a goose waddles all the way in, facing where it’s going', async ({ page }) => {
    await remember(page, atWork(lastReport(3, true)));
    await page.goto('./');
    const [waddled, backwards] = [timeSpent(page, `Boolean(document.querySelector('.bird[data-walking]'))`, 8000), timeSpent(page, `Boolean(document.querySelector('.bird .turn[data-flip]'))`, 8000)];
    await button(page, 'LGTM').click();
    expect(await waddled).toBeGreaterThan(2100);
    expect(await backwards).toBe(0);
  });
  test('so does the gosling', async ({ page }) => {
    await remember(page, atWork(workday(13)));
    await page.goto('./');
    await page.mouse.move(1300, 200);
    await page.waitForTimeout(2500);
    const waddled = timeSpent(page, `Boolean(document.querySelector('.gosling[data-walking]'))`, 3500);
    await page.mouse.move(200, 200);
    expect(await waddled).toBeGreaterThan(1900);
  });
});

test.describe('geese keep to themselves', () => {
  once();
  for (const [where, random, goose] of [['on the clock', 0.55, '.on-clock'], ['asleep on the tray', 0.85, '.tray .goose']] as const) {
    test(`they honk back ${where}`, async ({ page }) => {
      await page.addInitScript((value) => { Math.random = () => value; }, random);
      await remember(page, atWork(workday(7, 1)));
      await page.clock.install({ time: new Date('2027-01-05T11:59:00') });
      await page.goto('./');
      await expect(page.locator('.report')).toBeVisible();
      await stopTheClock(page);
      for (let i = 0; i < 60 && (await page.locator(goose).count()) === 0; i++) await page.clock.runFor(250);
      await page.locator(goose).dispatchEvent('pointerdown');
      await expect(page.locator(`${goose}[data-pose=honk]`)).toHaveCount(1);
    });
  }
  test('they honk back from the chair', async ({ page }) => {
    await remember(page, atWork(workday(7, 4)));
    await page.goto('./');
    await page.locator('.worker .under').dispatchEvent('pointerdown');
    await expect(page.locator('.worker use[href="#goose-honk"]')).toHaveCount(1);
  });
  test('a new goose stays on the floor until its slip is read', async ({ page }) => {
    await page.addInitScript(() => { Math.random = () => 0.85; });
    await remember(page, atWork(lastReport(3, true)));
    await page.clock.install({ time: new Date('2027-01-05T11:59:00') });
    await page.goto('./');
    await expect(page.locator('.report')).toBeVisible();
    await stopTheClock(page);
    await button(page, 'LGTM').click();
    const slip = page.getByRole('dialog', { name: 'A goose got in' });
    for (let i = 0; i < 40 && (await slip.count()) === 0; i++) await page.clock.runFor(250);
    await expect(slip).toBeVisible();
    for (let i = 0; i < 32; i++) {
      await expect(page.locator('.bird'), `after ${i * 500}ms`).toHaveCount(1);
      await expect(page.locator('.honk-text'), `after ${i * 500}ms`).toBeVisible();
      await page.clock.runFor(500);
    }
  });
});

test.describe('toys', () => {
  once();
  /** Plays a toy with the clock stopped, a little at a time, and notes when things first happen. */
  async function play(page: Page, moments: Readonly<Record<string, string>>) {
    await stopTheClock(page);
    await page.locator('.toy').press('Enter');
    const at: Record<string, number> = {};
    for (let time = 0; time <= 2400 && at['slip'] === undefined; time += 25) {
      const now = await page.evaluate((all) => Object.entries(all).filter(([, is]) => (new Function(`return ${is}`) as () => boolean)()).map(([name]) => name), { ...moments, gone: `!document.querySelector('.toy-panel')`, slip: `Boolean(document.querySelector('.slip'))` });
      for (const name of now) at[name] ??= time;
      await page.clock.runFor(25);
    }
    return at;
  }
  for (const [tool, id, shown] of [
    ['scale', 'weight', `document.querySelector('.reading')?.textContent === '50 g'`], ['scale', 'bigger', `document.querySelector('.reading')?.textContent === '100 g'`],
    ['tub', 'floats', `Boolean(document.querySelector('.bath-duck'))`], ['tub', 'melt', `Boolean(document.querySelector('.bath-duck'))`],
    ['phone', 'called', `document.querySelector('.reply .unsaid')?.textContent === ''`], ['lens', 'labels', `Boolean(document.querySelector('.toy-lens[data-playing]'))`],
    ['receipts', 'paid', `document.querySelectorAll('.receipt').length === 1`], ['receipts', 'total', `document.querySelectorAll('.receipt').length === 3`],
    ['cards', 'best', `Boolean(document.querySelector('.found-card'))`], ['test', 'tests', `Boolean(document.querySelector('.toy-test[data-playing]'))`],
    ['camera', 'yard', `Boolean(document.querySelector('.toy-camera[data-playing] .screen:not([data-running])'))`],
  ] as const) {
    test(`${tool}, ${id}: there’s time to look, and the slip prints within two seconds`, async ({ page }) => {
      await page.clock.install({ time: new Date('2027-01-05T10:00:00') });
      await takeOut(page, tool, id);
      const { shown: seen = Infinity, slip = Infinity } = await play(page, { shown });
      expect(slip).toBeLessThanOrEqual(2000);
      expect(slip - seen).toBeGreaterThanOrEqual(600);
    });
  }
  test('a short one doesn’t keep anybody waiting', async ({ page }) => {
    await page.clock.install({ time: new Date('2027-01-05T10:00:00') });
    await takeOut(page, 'receipts', 'paid');
    expect((await play(page, {}))['slip']).toBeLessThanOrEqual(1300);
  });
  test('the clock moves when the tool is used, not when the slip prints', async ({ page }) => {
    await takeOut(page, 'scale', 'weight');
    await expect(page.locator('.time')).toContainText('9:00');
    await page.locator('.toy').press('Enter');
    await expect(page.locator('.time')).toContainText('9:30');
    await expect(page.locator('.toy')).toHaveAttribute('data-playing');
  });

  for (const [tool, id, part] of [['scale', 'weight', '.load'], ['tub', 'floats', '.tipping']] as const) {
    test(`what’s dragged to the ${tool} plays from where it’s let go`, async ({ page }) => {
      await takeOut(page, tool, id);
      const box = await page.locator('.toy-art').boundingBox();
      if (!box) throw new Error('Nothing to drag');
      await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.35);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.45, { steps: 4 });
      const place = (rewind: boolean) => page.locator(part).evaluate((element, back) => {
        const [first] = element.getAnimations();
        if (back && first) {
          first.pause();
          first.currentTime = 0;
        }
        const { e, f } = new DOMMatrix(getComputedStyle(element).transform);
        return [Math.round(e), Math.round(f)] as const;
      }, rewind);
      await drawn(page);
      const [x, y] = await place(false);
      await page.mouse.up();
      const [fromX, fromY] = await place(true);
      expect(Math.hypot(fromX - x, fromY - y)).toBeLessThan(6);
    });
  }
  test('the picture doesn’t move when a toy starts', async ({ page }) => {
    await takeOut(page, 'scale', 'weight');
    const before = await page.locator('.toy-art').boundingBox();
    await page.locator('.toy').press('Enter');
    await expect(page.locator('.toy')).toHaveAttribute('data-playing');
    expect(await page.locator('.toy-art').boundingBox()).toEqual(before);
  });
  test('the camera’s dial turns with the finger', async ({ page }) => {
    await takeOut(page, 'camera', 'yard');
    const dial = await page.locator('.dial').boundingBox();
    if (!dial) throw new Error('No dial');
    const [x, y] = [dial.x + dial.width / 2, dial.y + dial.height / 2];
    await page.mouse.move(x, y - 60);
    await page.mouse.down();
    await page.mouse.move(x + 60, y, { steps: 6 });
    await drawn(page);
    const angle = await page.locator('.dial').evaluate((element) => {
      const { a, b } = new DOMMatrix(getComputedStyle(element).transform);
      return (Math.atan2(b, a) * 180) / Math.PI;
    });
    expect(Math.abs(angle - 90)).toBeLessThan(8);
    await page.mouse.up();
  });
  test('the camera’s dial doesn’t wrap round on the left side', async ({ page }) => {
    await takeOut(page, 'camera', 'yard');
    const dial = await page.locator('.dial').boundingBox();
    if (!dial) throw new Error('No dial');
    const [x, y] = [dial.x + dial.width / 2, dial.y + dial.height / 2];
    await page.mouse.move(x - 60, y + 10);
    await page.mouse.down();
    await page.mouse.move(x - 60, y - 10, { steps: 4 });
    await drawn(page);
    const turn = await page.locator('.dial').evaluate((element) => Number.parseFloat((element as SVGElement).style.getPropertyValue('--turn')));
    expect(turn).toBeGreaterThan(0);
    expect(turn).toBeLessThan(40);
    await page.mouse.up();
  });
  test('after a week of toys, they can be skipped for good', async ({ page }) => {
    const { story, number } = claimAbout('weight');
    await remember(page, { ...atWork(story), earned: { met: true, taught: 3, daysDone: 8, seen: [], shifts: {}, bestOvertime: 0 } });
    await page.goto('./');
    await claim(page, number).click();
    await page.locator('.tool[data-tool=scale]').click();
    await page.locator('.toy-panel').evaluate((panel) => Promise.all(panel.getAnimations().map((animation) => animation.finished)));
    const back = await button(page, 'Put it back').boundingBox();
    const skip = await button(page, 'Always skip to the slip').boundingBox();
    if (!back || !skip) throw new Error('Missing toy footer buttons');
    expect(Math.abs(skip.y - back.y)).toBeLessThan(4);
    expect(skip.x - (back.x + back.width)).toBeGreaterThanOrEqual(10);
    await button(page, 'Always skip to the slip').click();
    await expect(page.locator('.slip')).toHaveText(/50 g/);
    await expect(page.locator('.toy')).toHaveCount(0);
    expect(await page.evaluate(() => (JSON.parse(localStorage.getItem('geese:v1') ?? '{}') as { settings: { quickTools: boolean } }).settings.quickTools)).toBe(true);
  });
  test('nothing can be dragged out of the picture', async ({ page }) => {
    await takeOut(page, 'scale', 'weight');
    const box = await page.locator('.toy-art').boundingBox();
    if (!box) throw new Error('Nothing to drag');
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.4);
    await page.mouse.down();
    for (const [x, y] of [[-900, 0], [1900, 0], [0, -900], [0, 1900]] as const) {
      await page.mouse.move(box.x + x, box.y + y);
      await drawn(page);
      const load = await page.locator('.load').boundingBox();
      expect(load && load.x + load.width / 2 > box.x && load.x + load.width / 2 < box.x + box.width && load.y + load.height / 2 > box.y && load.y + load.height / 2 < box.y + box.height).toBe(true);
    }
    await page.mouse.up();
  });
  test('the drawer flicks while it’s dragged', async ({ page }) => {
    await takeOut(page, 'cards', 'best');
    const box = await page.locator('.toy-art').boundingBox();
    if (!box) throw new Error('Nothing to drag');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.7);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.35, { steps: 5 });
    await drawn(page);
    expect(await page.locator('.index-card[data-down]').count()).toBeGreaterThan(0);
    await expect(page.locator('.toy')).not.toHaveAttribute('data-playing');
    await page.mouse.up();
  });
  test('the drawer carries on straight away from the cards already flicked', async ({ page }) => {
    await page.clock.install({ time: new Date('2027-01-05T10:00:00') });
    await takeOut(page, 'cards', 'best');
    const box = await page.locator('.toy-art').boundingBox();
    if (!box) throw new Error('Nothing to drag');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.85);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.1, { steps: 6 });
    await drawn(page);
    expect(await page.locator('.index-card[data-down]').count()).toBe(5);
    await stopTheClock(page);
    await page.mouse.up();
    await page.clock.runFor(200);
    await expect(page.locator('.found-card')).toBeVisible();
  });
  test('with less motion, toys close straight away', async ({ page }) => {
    const { story, number } = claimAbout('weight');
    await page.clock.install({ time: new Date('2027-01-05T10:00:00') });
    await remember(page, atWork(story, { lessMotion: true }));
    await page.goto('./');
    await claim(page, number).click();
    await page.locator('.tool[data-tool=scale]').click();
    await stopTheClock(page);
    await button(page, 'Put it back').click();
    await expect(page.locator('.toy-panel')).toHaveCount(0);
    await page.locator('.tool[data-tool=scale]').click();
    await page.locator('.toy').press('Enter');
    await page.clock.runFor(900);
    await expect(page.locator('.slip')).toBeVisible();
  });
});

test.describe('the magnifier', () => {
  once();
  const lens = (page: Page) => page.locator('.toy clipPath circle').evaluate((circle) => ({ x: Number(circle.getAttribute('cx')), y: Number(circle.getAttribute('cy')) }));
  /** Takes it out with the clock stopped. `point` turns a place in the picture into a place on the screen. */
  async function pickUp(page: Page) {
    await page.clock.install({ time: new Date('2027-01-05T10:00:00') });
    await takeOut(page, 'lens', 'labels');
    await stopTheClock(page);
    const box = await page.locator('.toy-art').boundingBox();
    if (!box) throw new Error('No picture');
    const scale = Math.min(box.width / 340, box.height / 300);
    return (x: number, y: number) => [box.x + (box.width - 340 * scale) / 2 + x * scale, box.y + (box.height - 300 * scale) / 2 + y * scale] as const;
  }

  test('a wobble doesn’t set it off', async ({ page }) => {
    const point = await pickUp(page);
    await page.mouse.move(...point(60, 250));
    await page.mouse.down();
    await page.mouse.move(...point(61, 251));
    await expect(page.locator('.toy')).not.toHaveAttribute('data-playing');
  });
  test('it stays the way it was picked up', async ({ page }) => {
    const point = await pickUp(page);
    const before = await lens(page);
    await page.mouse.move(...point(before.x + 40, before.y));
    await page.mouse.down();
    await page.mouse.move(...point(before.x + 20, before.y), { steps: 3 });
    for (let i = 0; i < 14; i++) await page.clock.runFor(16);
    const after = await lens(page);
    expect(Math.hypot(after.x - (before.x - 20), after.y - before.y)).toBeLessThan(4);
  });
  test('it goes just as fast on a faster screen', async ({ page }) => {
    await pickUp(page);
    await page.locator('.toy').press('Enter');
    const before = await lens(page);
    // One long frame, or several short ones: it's the time that counts.
    await page.clock.runFor(16);
    const early = await lens(page);
    for (let i = 0; i < 3; i++) await page.clock.runFor(16);
    const later = await lens(page);
    const goal = { x: 210, y: 150 };
    const left = (at: { x: number; y: number }) => Math.hypot(at.x - goal.x, at.y - goal.y);
    expect(left(later)).toBeLessThan(left(early));
    expect(left(early)).toBeLessThan(left(before));
  });
  test('it can be picked up again while it’s searching', async ({ page }) => {
    const point = await pickUp(page);
    await page.mouse.move(...point(262, 236));
    await page.mouse.down();
    await page.mouse.move(...point(262, 40), { steps: 4 });
    await page.clock.runFor(100);
    await page.mouse.up();
    await page.mouse.down();
    await page.clock.runFor(50);
    await expect(page.locator('.toy')).toHaveAttribute('data-playing');
    await expect(page.locator('.slip')).toHaveCount(0);
  });
});

test.describe('tools on a phone', () => {
  once();
  test('the ones that fit slide into view', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const { story, number } = claimAbout('weight');
    await remember(page, atWork(story));
    await page.goto('./');
    await page.locator('.shelf').evaluate((shelf) => { shelf.scrollLeft = 9999; });
    await claim(page, number).click();
    await expect(page.locator('.tool[data-look=lit]')).toBeInViewport({ ratio: 0.9 });
  });
  test('on a sideways one they all stay where they are', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    const { story, number } = claimAbout('total');
    await remember(page, atWork(story));
    await page.goto('./');
    const order = () => page.locator('.tool b').allInnerTexts();
    const before = await order();
    await claim(page, number).click();
    await expect(page.locator('.tool[data-look=lit]')).toHaveCount(1);
    expect(await order()).toEqual(before);
  });
});

test.describe('what people say', () => {
  test('Chip’s report comes back with the line said again', async ({ page }) => {
    await remember(page, atWork(chipsReport()));
    await page.clock.install({ time: new Date('2027-01-05T11:59:00') });
    await page.goto('./');
    await expect(page.locator('.report')).toBeVisible();
    await stopTheClock(page);
    const again = page.locator('.bubble', { hasText: 'Here it is again.' });
    for (let time = 0; time < 2; time++) {
      await button(page, 'Send back').click();
      await expect(page.locator('.mark')).toHaveCount(1);
      await expect(again).toHaveCount(0);
      await page.clock.runFor(400);
      await expect(again).toHaveCount(1);
      await page.clock.runFor(2000);
    }
  });
  test('only the line from before a reload is there straight away', async ({ page, viewport }) => {
    test.skip(viewport?.width !== 1440, 'Only needs to run once');
    // Todd says "Done!", and so will the Todd after him.
    await remember(page, atWork({ ...toddTwice(), says: 'Done!', said: { 'todd arrives': 4 } }));
    await page.clock.install({ time: new Date('2027-01-05T10:00:00') });
    await page.goto('./');
    const unsaid = () => page.evaluate(() => document.querySelector('.bubble .unsaid')?.textContent ?? null);
    expect(await unsaid()).toBe('');
    await stopTheClock(page);
    await button(page, 'LGTM').click();
    const said: (string | null)[] = [];
    for (let time = 0; time < 3500; time += 17) {
      await page.clock.runFor(17);
      const { says } = await savedStory(page);
      expect(says).toBe('Done!');
      said.push(await unsaid());
    }
    expect(said.slice(said.lastIndexOf(null))).toContain('ne!');
  });
});

test.describe('before the day starts', () => {
  test('tools and stamps rest, and the clock is on the wall', async ({ page, hasTouch }) => {
    await page.goto('./');
    await button(page, 'Skip').click();
    await page.locator('.tool').first().dispatchEvent('click');
    expect(await page.evaluate(() => (JSON.parse(localStorage.getItem('geese:v1') ?? '{}') as { picks: object }).picks)).toEqual({});
    await expect(button(page, 'LGTM')).toHaveAttribute('aria-disabled', 'true');
    if (!hasTouch) {
      await button(page, 'LGTM').hover();
      await page.waitForTimeout(200);
      expect(await page.locator('.stamp svg').first().evaluate((stamp) => getComputedStyle(stamp).transform)).toBe('none');
    }
    await expect(page.locator('.time')).toContainText('9:00');
    await startWork(page);
    await expect(button(page, 'LGTM')).not.toHaveAttribute('aria-disabled');
  });
});

test('the pointing hand follows what’s been done, in any order', async ({ page }) => {
  const at = async (place: string) => {
    await expect(page.locator('.pointing-hand')).toHaveCount(1);
    await expect(page.locator(`${place} .pointing-hand`)).toHaveCount(1);
  };
  await startDayOne(page);
  await at('.claims');
  await button(page, /^Bathtub/).click();
  await at('.claims');
  await claim(page, 1).click();
  // Nothing's been checked yet, so there's no reason to go on to the stamps.
  await button(page, 'Put it back').click();
  await at('.tool');
  await button(page, /^Bathtub/).click();
  await button(page, /^Tip them in the bath/).press('Enter');
  await at('.stamps');
  await button(page, 'LGTM').click();
  await expect(page.locator('.pointing-hand')).toHaveCount(0);
  expect((await savedStory(page)).record.stamped).toBe(1);
});

test('the clock doesn’t show a cost nobody can pay', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'There’s nothing to point with');
  const story = workday(8);
  await remember(page, atWork({ ...story, clock: story.end - 35, sitting: {} }));
  await page.goto('./');
  const slice = page.locator('.clock path[fill="#e39a12"]');
  await page.locator('.tool[data-tool=scale]').hover();
  await expect(slice).toHaveCount(1);
  await page.locator('.tool[data-tool=phone]').hover();
  await expect(slice).toHaveCount(0);
});
