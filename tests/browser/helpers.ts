import { expect, type Locator, type Page } from '@playwright/test';
import type { State } from '../../src/engine';

/** Fails the test if the page breaks, or asks another site for anything. */
export function watch(page: Page, baseURL: string | undefined) {
  const problems: string[] = [];
  const home = new URL(baseURL ?? 'http://localhost').origin;
  page.on('console', (message) => { if (message.type() === 'error' || message.type() === 'warning') problems.push(`console: ${message.text()}`); });
  page.on('pageerror', (error) => problems.push(`error: ${error.message}`));
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith('http') && url.origin !== home) problems.push(`request: ${request.url()}`);
  });
  return () => expect(problems).toEqual([]);
}

export const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });
export const report = (page: Page) => page.getByRole('article');
export const claim = (page: Page, number: number) => report(page).getByRole('listitem').nth(number - 1).getByRole('button');
export const title = (page: Page) => page.getByRole('heading', { level: 1 });

const settings = { sound: true, volume: 0.6, text: 100, lessMotion: true, quickTools: false };
/** What somebody who has played a while has saved. */
export const save = ({ settings: chosen, ...more }: { readonly settings?: Partial<typeof settings> | undefined; readonly [part: string]: unknown } = {}) => ({
  shape: 1, atWork: false, picks: {}, games: {},
  earned: { met: true, taught: 3, daysDone: 6, seen: ['count', 'people', 'place'], shifts: {}, bestOvertime: 4 },
  ...more,
  settings: { ...settings, ...chosen },
});
/** Puts a save in place before the game first opens. */
export const remember = (page: Page, saved: object) => page.addInitScript((text) => { if (!localStorage.getItem('geese:v1')) localStorage.setItem('geese:v1', text); }, JSON.stringify(saved));

type Saved = { readonly atWork: boolean; readonly games: { readonly story: State; readonly today: State | null; readonly overtime: State | null }; readonly earned: { readonly taught: number; readonly shifts: Readonly<Record<string, string>> } };
export const savedNow = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('geese:v1') ?? '{}') as Saved);
export const savedStory = async (page: Page) => (await savedNow(page)).games.story;

/** Past the four lines, Chip and the first rule, to the first report. */
export async function startDayOne(page: Page) {
  await page.goto('./');
  await button(page, 'Skip').click();
  await startWork(page);
}
export async function startWork(page: Page) {
  await button(page, 'Thanks, Chip').click();
  await button(page, 'Start work').click();
  await expect(report(page)).toBeVisible();
}

export async function noSidewaysScrolling(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}

/**
 * Presses one stamp on everything until the day, or the story, is over. Closes slips as they come up.
 * Taps skip whatever is moving, so this is quick.
 */
export async function stampAll(page: Page, stamp: 'LGTM' | 'Send back', until: Locator) {
  await expect(async () => {
    if (await until.isVisible()) return;
    const ok = button(page, 'OK');
    if (await ok.isVisible()) await ok.click({ timeout: 1000 });
    else if (await button(page, stamp).isVisible()) await button(page, stamp).click({ timeout: 1000 });
    expect(await until.isVisible()).toBe(true);
  }).toPass({ intervals: [120], timeout: 50_000 });
}
