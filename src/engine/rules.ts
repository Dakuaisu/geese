// Questions about a state. The engine and the screen both ask these, so they can't disagree.
import {
  DAY_END, DAY_START, SHOO_MINUTES, daily, days, items, lastReport, rulesOn, signOff, toolIds, tools,
  type Item, type ItemId, type ToolId,
} from './content';
import type { Job, Mode, Slot, State } from './types';

export const FRIEND_MINUTES = 60;
export const STOREROOM_MINUTES = 60;
export const SUSAN_HELPS_MINUTES = 60;
export const MANY_GEESE = 7;

const KETTLE_MINUTES = 30;
const LAMP_END = 17 * 60 + 30;
const QUICK_CHECK_MINUTES = 30;
const MAX_SITTING = 3;
const GEESE_PER_SEAT = 2;

const has = (state: State, item: ItemId) => state.items.includes(item);
const planFor = (day: number) => days[day - 1];

export const onDesk = (state: State): Job | null => {
  const index = state.tray[0];
  return index === undefined ? null : (state.pile[index] ?? null);
};

export const minutesLeft = (state: State) => (state.closing === 'door' ? 0 : Math.max(0, state.end - state.clock));

export function hours(mode: Mode, day: number, owned: readonly ItemId[]): { clock: number; end: number } {
  switch (mode) {
    case 'daily': return { clock: DAY_START, end: DAY_START + daily.minutes };
    case 'friend': return { clock: DAY_START, end: DAY_START + FRIEND_MINUTES };
    case 'overtime': return { clock: DAY_START, end: DAY_END };
    case 'story': return {
      clock: DAY_START - (owned.includes('kettle') ? KETTLE_MINUTES : 0),
      end: owned.includes('lamp') ? LAMP_END : (planFor(day)?.end ?? DAY_END),
    };
  }
}

export const toolsToday = (state: State): readonly ToolId[] =>
  state.mode === 'story' ? toolIds.filter((id) => tools[id].from <= state.day) : toolIds;

/** How many tools have a goose on them in the morning. */
export const seatsTaken = (state: State) =>
  state.mode === 'overtime' || (state.mode === 'story' && rulesOn(state.day).geeseSit)
    ? Math.min(MAX_SITTING, Math.floor(state.geese.length / GEESE_PER_SEAT))
    : 0;

export function price(state: State, tool: ToolId): number {
  if (state.phase === 'last') return lastReport.checkMinutes;
  if (tool === 'phone' && has(state, 'speeddial')) return QUICK_CHECK_MINUTES;
  if (tool === 'camera' && has(state, 'fastcamera')) return QUICK_CHECK_MINUTES;
  return tools[tool].minutes;
}

export const movePrice = (state: State) => (has(state, 'bread') && !state.breadUsed ? 0 : SHOO_MINUTES);
export const isBlocked = (state: State, tool: ToolId) => state.sitting[tool] !== undefined;
/** What it takes to use a tool right now, counting the goose that has to be moved first. */
export const fullPrice = (state: State, tool: ToolId) => price(state, tool) + (isBlocked(state, tool) ? movePrice(state) : 0);

/** The claim can be checked with this tool, and hasn't been yet. */
export const fits = (job: Job, slot: Slot, tool: ToolId) =>
  job.claims[slot]?.checks[tool] !== undefined && !job.slips.some((slip) => slip.claim === slot && slip.tool === tool);

const slots: readonly Slot[] = [0, 1, 2];

/** Is there a report in the tray, or on the desk, that one of these tools could still check? */
const anyFit = (state: State, among: readonly ToolId[]) => state.tray.some((index) => {
  const job = state.pile[index];
  return job !== undefined && slots.some((slot) => among.some((tool) => fits(job, slot, tool)));
});
export const canStillCheck = (state: State) => anyFit(state, toolsToday(state).filter((tool) => fullPrice(state, tool) <= minutesLeft(state)));
/** The same, however long it would take. */
export const hasUnchecked = (state: State) => anyFit(state, toolsToday(state));

export const provenLies = (job: Job) =>
  job.claims.filter((claim, slot) => claim.lie && job.slips.some((slip) => slip.claim === slot && !slip.answeredBy));

export const offer = (state: State): readonly Item[] =>
  state.mode === 'story' ? items.filter((item) => item.after === state.day && !has(state, item.id)) : [];

export const storeroomKnocks = (state: State) =>
  state.mode === 'story' && state.phase === 'work' && planFor(state.day)?.storeroom === true && !state.susanFreed;

/** Weekdays since the last goose got in. */
export const daysSinceGoose = (state: State) => state.day - state.lastGoose;

export const lied = (job: Job) => job.claims.some((claim) => claim.lie);

/** For a shared result: did each report go the right way, in the order they were dealt? */
export const marks = (state: State): readonly ('duck' | 'goose')[] =>
  state.pile.map((job) => (lied(job) && job.fate !== 'caught' ? 'goose' : 'duck'));

export function signOffLine(state: State): string {
  const { tally, day, geese } = state;
  const choose = (list: readonly string[]) => list[day % list.length] ?? '';
  if (geese.length >= MANY_GEESE) return choose(signOff.many);
  if (tally.arrived > 0) return choose(signOff.geese);
  // The first clean line says one goose went home, so it's only used when exactly one did.
  return tally.wentHome === 1 ? choose(signOff.clean) : (signOff.clean[1] ?? '');
}
