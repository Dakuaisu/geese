import { expect, test, type Page } from '@playwright/test';
import { button, claim, remember, save, startDayOne, startWork, watch } from './helpers';
import { claimAbout } from './stories';

type Heard = { started: number; asked: number };
const heard = (page: Page) => page.evaluate(() => (globalThis as unknown as { heard: Heard }).heard);
const saved = (page: Page) => page.evaluate(() => (JSON.parse(localStorage.getItem('geese:v1') ?? '{}') as { settings: { sound: boolean; volume: number } }).settings);

/** Counts the sounds that are started. Machines that run tests often have no speakers, so nothing here listens to them. */
test.beforeEach(({ page }) => page.addInitScript(() => {
  const counts = { started: 0, asked: 0 };
  Object.assign(globalThis, { heard: counts });
  for (const { prototype } of [OscillatorNode, AudioBufferSourceNode]) {
    const start = prototype.start;
    prototype.start = function (this: AudioScheduledSourceNode, ...when: []) {
      counts.started++;
      start.apply(this, when);
    };
  }
}));

/** Sound is asleep, as it is on a phone during a call, and asking it to wake up gets no answer. */
const putToSleep = (page: Page) => page.addInitScript(() => {
  const { heard: counts } = globalThis as unknown as { heard: Heard };
  globalThis.AudioContext = class extends AudioContext {
    constructor() {
      super();
      void this.suspend();
    }
    override resume() {
      counts.asked++;
      return new Promise<void>(() => {});
    }
  };
});

test('sound that was switched off by a stray M says so after a refresh, and one tap brings it back', async ({ page, baseURL }) => {
  const isFine = watch(page, baseURL);
  await startDayOne(page);
  await expect(button(page, 'Unmute')).toHaveCount(0);
  await page.keyboard.press('m');
  await page.reload();

  await expect(claim(page, 1)).toBeVisible();
  await button(page, 'LGTM').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Report from Todd Mini');
  expect((await heard(page)).started).toBe(0);

  await button(page, 'Unmute').click();
  await expect(button(page, 'Unmute')).toHaveCount(0);
  expect((await heard(page)).started).toBeGreaterThan(0);
  expect((await saved(page)).sound).toBe(true);
  isFine();
});

test('volume turned all the way down can be brought back the same way', async ({ page }) => {
  await startDayOne(page);
  await page.goto('./#/settings');
  await page.getByRole('slider', { name: 'Volume' }).fill('0');
  await button(page, 'Front desk').click();
  await button(page, 'Unmute').click();
  await expect(button(page, 'Unmute')).toHaveCount(0);
  expect(await saved(page)).toMatchObject({ sound: true, volume: 0.6 });
});

test('holding M down only switches sound once', async ({ page }) => {
  await page.goto('./#/settings');
  const sound = page.getByRole('switch', { name: /^Sound/ });
  await expect(sound).toBeChecked();
  for (let i = 0; i < 4; i++) await page.keyboard.down('m');
  await page.keyboard.up('m');
  await expect(sound).not.toBeChecked();
});

test('a phone that put sound to sleep and didn’t answer is asked again on the next tap', async ({ page }) => {
  await putToSleep(page);
  await page.goto('./');
  await button(page, 'Skip').click();
  const { asked } = await heard(page);
  expect(asked).toBeGreaterThan(0);
  await startWork(page);
  expect((await heard(page)).asked).toBeGreaterThan(asked);
});

test('sounds asked for while it’s asleep don’t pile up and come out all at once', async ({ page }) => {
  await putToSleep(page);
  await page.goto('./#/sounds');
  await page.getByRole('heading', { level: 1 }).click();
  const honk = page.getByRole('button', { name: /^Honk/ });
  await honk.click();
  const { started } = await heard(page);
  expect(started).toBeGreaterThan(0);
  for (let i = 0; i < 5; i++) await honk.click();
  expect((await heard(page)).started).toBe(started);
});

test.describe('toys', () => {
  test.skip(({ viewport }) => viewport?.width !== 1440, 'Only needs to run once');
  type Note = { readonly hertz: number; readonly at: number };
  const notes = (page: Page) => page.evaluate(() => (globalThis as unknown as { notes: Note[] }).notes);
  /** Pretends there's a speaker, so every sound is asked for, and writes down when each one was. */
  const listen = (page: Page) => page.addInitScript(() => {
    const all: { hertz: number; at: number }[] = [];
    Object.assign(globalThis, { notes: all, hushed: 0 });
    Object.defineProperty(AudioContext.prototype, 'state', { get: () => 'running' });
    for (const { prototype } of [OscillatorNode, AudioBufferSourceNode]) {
      const start = prototype.start;
      prototype.start = function (this: AudioScheduledSourceNode, when: number, ...rest: []) {
        all.push({ hertz: this instanceof OscillatorNode ? this.frequency.value : 0, at: performance.now() + (when - this.context.currentTime) * 1000 });
        start.call(this, when, ...rest);
      };
    }
    const hush = AudioParam.prototype.setTargetAtTime;
    AudioParam.prototype.setTargetAtTime = function (this: AudioParam, target: number, start: number, constant: number) {
      if (target === 0) (globalThis as unknown as { hushed: number }).hushed++;
      return hush.call(this, target, start, constant);
    };
  });
  const takeOut = async (page: Page, tool: string, id: string, lessMotion: boolean) => {
    const { story, number } = claimAbout(id);
    await listen(page);
    await remember(page, save({ atWork: true, games: { story }, settings: { lessMotion } }));
    await page.goto('./');
    await claim(page, number).click();
    await page.locator(`.tool[data-tool=${tool}]`).click();
    await page.waitForTimeout(300);
    await page.evaluate(() => { (globalThis as unknown as { notes: Note[] }).notes.length = 0; });
    await page.locator('.toy').press('Enter');
  };

  test('with less motion, a bath is one splash after another and not all at once', async ({ page }) => {
    await takeOut(page, 'tub', 'floats', true);
    await page.waitForTimeout(700);
    const [first, ...rest] = await notes(page);
    expect(rest.length).toBeGreaterThan(0);
    expect(rest.filter((note) => note.at - (first?.at ?? 0) < 100)).toEqual([]);
  });

  test('with less motion, the phone still rings', async ({ page }) => {
    await takeOut(page, 'phone', 'called', true);
    await page.waitForTimeout(100);
    expect((await notes(page)).length).toBeGreaterThan(0);
  });

  test('skipping a toy stops its sound', async ({ page }) => {
    await takeOut(page, 'phone', 'called', false);
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => (globalThis as unknown as { hushed: number }).hushed)).toBe(0);
    await page.mouse.click(10, 10);
    await expect(page.locator('.toy-panel')).toHaveCount(0);
    expect(await page.evaluate(() => (globalThis as unknown as { hushed: number }).hushed)).toBeGreaterThan(0);
  });
});

test('Chip only talks once his bubble is there', async ({ page }) => {
  await page.addInitScript(() => {
    const start = OscillatorNode.prototype.start;
    Object.assign(globalThis, { early: 0 });
    OscillatorNode.prototype.start = function (this: OscillatorNode, ...when: []) {
      const bubble = document.querySelector('.speech');
      if (bubble && Number(getComputedStyle(bubble).opacity) === 0) (globalThis as unknown as { early: number }).early++;
      start.apply(this, when);
    };
  });
  await page.goto('./');
  await button(page, 'Skip').click();
  await page.waitForTimeout(900);
  expect(await page.evaluate(() => (globalThis as unknown as { early: number }).early)).toBe(0);
});
