// Moments in a story, made with the real engine, so a test can start right there.
import { goose, workers } from '../../src/engine/content';
import type { WorkerId } from '../../src/engine/content';
import { act, fits, jump, lied, onDesk, toolsToday, type Job, type Slot, type State } from '../../src/engine';

export const workday = (day: number, geese = 0, seed = 'browser'): State => act(jump(seed, day, geese), { type: 'next' }).state;

/** Puts one report on the desk, wherever it was in the tray. */
export const bring = (state: State, index: number): State => ({ ...state, tray: [index, ...state.tray.filter((other) => other !== index)] });

const wordsAbout = (job: Job) => job.claims.filter((claim) => claim.lie).map((claim) => goose.why(job.worker === 'chip' ? 'Chip' : workers[job.worker].name, claim.say, Object.values(claim.checks)[0]?.text ?? '')).join('');

/** A report with two lies on the desk, and the longest slip out of a hundred stories. */
export function twoLies(day = 12): State {
  const all = Array.from({ length: 100 }, (_, seed) => workday(day, 0, `two-${seed}`)).flatMap((state) => state.pile.flatMap((job, index) => (job.claims.filter((claim) => claim.lie).length === 2 ? [{ state, index, length: wordsAbout(job).length }] : [])));
  const [longest] = all.sort((a, b) => b.length - a.length);
  if (!longest) throw new Error('Nobody told two lies');
  return bring(longest.state, longest.index);
}

/** A report on the desk with this claim in it, and nothing in the way. `number` is its place on the report. */
export function claimAbout(id: string, lie = false, day = 8): { readonly story: State; readonly number: number } {
  for (let seed = 0; seed < 400; seed++) {
    const state = workday(day, 0, `about-${seed}`);
    const index = state.pile.findIndex((job) => job.claims.some((claim) => claim.id === id && claim.lie === lie));
    const slot = state.pile[index]?.claims.findIndex((claim) => claim.id === id) ?? -1;
    if (slot >= 0) return { story: bring({ ...state, sitting: {} }, index), number: slot + 1 };
  }
  throw new Error(`Nobody said ${id}`);
}

/** Two honest reports from Todd, one after the other. */
export function toddTwice(): State {
  for (let seed = 0; seed < 200; seed++) {
    const state = workday(7, 0, `todd-${seed}`);
    const his = state.tray.filter((index) => state.pile[index]?.worker === 'todd' && !lied(state.pile[index]));
    if (his.length > 1) return { ...state, tray: [...his, ...state.tray.filter((index) => !his.includes(index))] };
  }
  throw new Error('Todd was never honest twice');
}

/** Four geese are in, so one of them has the chair, and this worker sits on it. */
export function onAGoose(who: WorkerId): State {
  for (let seed = 0; seed < 100; seed++) {
    const state = workday(12, 4, `goose-${seed}`);
    const index = state.pile.findIndex((job) => job.worker === who);
    if (index >= 0) return bring(state, index);
  }
  throw new Error(`${who} never came in`);
}

/** Every claim on the first report has a slip stuck to it. */
export function checkedAll(): State {
  let state: State = { ...workday(8), sitting: {} };
  for (const claim of [0, 1, 2] as const satisfies readonly Slot[]) {
    const job = onDesk(state);
    const tool = job && toolsToday(state).find((id) => fits(job, claim, id));
    if (tool) state = act({ ...state, clock: 0 }, { type: 'check', claim, tool }).state;
  }
  return { ...state, clock: 10 * 60 };
}

/** The honest reports come first, so nothing interrupts the stamping. */
export function honestFirst(day: number): State {
  const state = workday(day);
  return { ...state, tray: [...state.tray].sort((a, b) => Number(lied(state.pile[a] as Job)) - Number(lied(state.pile[b] as Job))) };
}

/** One report left, and every way of checking it takes 40 minutes or more. */
export function slowToCheck(): State {
  const quick = ['scale', 'tub', 'lens', 'test'];
  for (let seed = 0; seed < 200; seed++) {
    const state = workday(8, 0, `slow-${seed}`);
    const index = state.pile.findIndex((job) => job.claims.every((claim) => Object.keys(claim.checks).every((tool) => !quick.includes(tool))));
    if (index >= 0) return { ...state, tray: [index] };
  }
  throw new Error('Every report has something quick in it');
}

/** The evening of a day when every report was signed. */
export function signedEverything(day: number): State {
  let state = workday(day);
  while (state.phase === 'work') state = act(state, { type: 'approve' }).state;
  return state;
}

/** The report about the player, at the very end. */
export const chipsReport = () => act(signedEverything(15), { type: 'next' }).state;

/** Only one report left, and it's honest or it isn't. */
export function lastReport(day: number, lying: boolean): State {
  const state = workday(day);
  const index = state.pile.findIndex((job) => lied(job) === lying);
  return { ...state, tray: [index] };
}
