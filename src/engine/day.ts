// Mornings, closing time, evenings, and what comes after them.
import {
  dealDaily, dealFriend, dealOvertime, dealStory, kinds, lastReport, lines, random, weekendAfter,
  type Report, type ToolId,
} from './content';
import { readLink } from './link';
import { SUSAN_HELPS_MINUTES, hours, lied, offer, seatsTaken, toolsToday } from './rules';
import { changeJob, letLieIn, say, set, takeover, type Turn } from './turn';
import type { Goose, Job, Mode, State, Tally } from './types';

const DAYS_IN_WEEK = 5;
const LAST_DAY = 15;

const quietDay: Tally = { caught: 0, letIn: 0, signedByChip: 0, arrived: 0, missed: [], wentHome: 0, weekend: 0 };

const blank = (mode: Mode, seed: string): State => ({
  mode, seed, restarts: 0, phase: 'work', day: 1, clock: 0, end: 0,
  pile: [], tray: [], closing: null, says: null,
  geese: [], nextGoose: 1, sitting: {}, lastGoose: 0,
  items: [], breadUsed: false, chainOn: false,
  monday: { geese: [], items: [], chainOn: false, lastGoose: 0 },
  gosling: false, susanFreed: false,
  record: { letIn: 0, minutes: 0, stamped: 0 }, notebook: {}, tally: quietDay,
  ending: null, said: {},
});

export class BadLink extends Error {
  override readonly name = 'BadLink';
}

// The whole story is dealt at once, so it's kept until a different one is needed.
let story: { readonly seed: string; readonly days: readonly (readonly Report[])[] } | null = null;
function dealStoryDay(seed: string, day: number): readonly Report[] {
  if (story?.seed !== seed) story = { seed, days: dealStory(seed) };
  return story.days[day - 1] ?? [];
}

function dealReports(state: State): readonly Report[] {
  switch (state.mode) {
    case 'story': return dealStoryDay(`${state.seed}.${state.restarts}`, state.day);
    case 'daily': return dealDaily(state.day);
    case 'overtime': return dealOvertime(state.day, state.seed);
    case 'friend': {
      const friend = readLink(state.seed);
      if (!friend) throw new BadLink('Check a link with readLink before starting it');
      return [dealFriend(friend)];
    }
  }
}

function sitDown(state: State): Partial<Record<ToolId, number>> {
  const seats = seatsTaken(state);
  if (seats === 0) return {};
  const r = random(`sit:${state.seed}.${state.restarts}:${state.day}`);
  const geese = r.shuffle(state.geese);
  const sitting: Partial<Record<ToolId, number>> = {};
  r.shuffle(toolsToday(state)).slice(0, seats).forEach((tool, i) => {
    const goose = geese[i];
    if (goose) sitting[tool] = goose.id;
  });
  return sitting;
}

const goslingDay = (seed: string) => random(`gosling:${seed}`).int(6, 12);

function openDay(base: State, day: number): State {
  const isStory = base.mode === 'story';
  const isMonday = day % DAYS_IN_WEEK === 1;
  const { geese, items, chainOn, lastGoose } = base;
  const state: State = {
    ...base,
    ...hours(base.mode, day, items),
    day,
    phase: isStory ? 'morning' : 'work',
    closing: null, says: null, ending: null, breadUsed: false, tally: quietDay,
    monday: isStory && isMonday ? { geese, items, chainOn, lastGoose } : base.monday,
    gosling: base.gosling || (isStory && day >= goslingDay(base.seed)),
  };
  const pile: readonly Job[] = dealReports(state).map((report) => ({ ...report, slips: [], returns: 0, fate: null }));
  return { ...state, pile, tray: pile.map((_, index) => index), sitting: sitDown(state) };
}

/** The next report lands on the desk. */
export function arrive(turn: Turn) {
  const report = turn.state.tray[0];
  const job = report === undefined ? undefined : turn.state.pile[report];
  if (report === undefined || !job || job.worker === 'chip') return;
  const says = say(turn, `${job.worker} arrives`, lines[job.worker].arrive);
  set(turn, { says });
  turn.events.push({ type: 'arrive', report, says });
}

const opened = (state: State): State => {
  if (state.phase !== 'work') return state;
  const turn: Turn = { state, events: [] };
  arrive(turn);
  return turn.state;
};

/**
 * `seed` is any text for a story or overtime, the shift number for today's shift,
 * and the code from the link for a friend's report.
 */
export function start(mode: Mode, seed: string): State {
  return opened(openDay(blank(mode, seed), mode === 'daily' ? Number(seed) : 1));
}

/** For testing: a story day with some geese already in the building. */
export function jump(seed: string, day: number, count: number): State {
  const geese: Goose[] = Array.from({ length: count }, (_, i) => ({ id: i + 1, kind: kinds[i % kinds.length] ?? 'count' }));
  const base: State = { ...blank('story', seed), geese, nextGoose: count + 1, lastGoose: day - 1 };
  return openDay({ ...base, monday: { ...base.monday, geese, lastGoose: day - 1 } }, day);
}

/** One goose goes home, or several. The ones that have been here longest leave first. */
function leave(turn: Turn, count: number, why: 'clean' | 'whistle' | 'weekend') {
  const leaving = turn.state.geese.slice(0, count);
  const { tally } = turn.state;
  set(turn, {
    geese: turn.state.geese.slice(count),
    tally: why === 'weekend' ? { ...tally, weekend: tally.weekend + leaving.length } : { ...tally, wentHome: tally.wentHome + leaving.length },
  });
  for (const goose of leaving) turn.events.push({ type: 'gooseLeaves', goose, why });
}

/** The bell rings, Chip signs whatever is left, and the evening begins. */
export function closeDay(turn: Turn) {
  turn.events.push({ type: 'bell' });
  for (const report of turn.state.tray) {
    const job = turn.state.pile[report];
    if (!job) continue;
    changeJob(turn, report, { fate: 'chip' });
    set(turn, { tally: { ...turn.state.tally, signedByChip: turn.state.tally.signedByChip + 1 } });
    const { goose, missed } = lied(job) ? letLieIn(turn, job, 'chip') : { goose: null, missed: null };
    turn.events.push({ type: 'chipSigns', report, goose, missed });
    if (takeover(turn)) return;
  }
  set(turn, { tray: [], says: null });

  const { mode, day, items, tally } = turn.state;
  if (mode === 'daily' || mode === 'friend') {
    set(turn, { phase: 'done' });
    turn.events.push({ type: 'done' });
    return;
  }
  if (tally.arrived === 0) leave(turn, 1, 'clean');
  if (items.includes('whistle')) leave(turn, 1, 'whistle');
  if (mode === 'story' && weekendAfter.includes(day)) {
    leave(turn, Math.ceil(turn.state.geese.length / 2), 'weekend');
    set(turn, { chainOn: items.includes('doorbell') });
  }
  set(turn, { phase: 'evening', sitting: {} });
  turn.events.push({ type: 'evening' });
}

export function openNextDay(turn: Turn) {
  const hadGosling = turn.state.gosling;
  const state = openDay(turn.state, turn.state.day + 1);
  turn.state = state;
  if (state.phase === 'work') arrive(turn);
  else turn.events.push({ type: 'morning', gosling: state.gosling && !hadGosling });
}

export function afterEvening(turn: Turn) {
  const { state } = turn;
  if (offer(state).length > 0) {
    set(turn, { phase: 'item' });
    turn.events.push({ type: 'offer' });
  } else if (state.mode === 'story' && state.day === LAST_DAY) openLastReport(turn);
  else openNextDay(turn);
}

/** The week starts again: Monday's geese and desk items, and new reports. */
export function backToMonday(turn: Turn) {
  const { state } = turn;
  const monday = state.day - ((state.day - 1) % DAYS_IN_WEEK);
  turn.state = openDay({ ...state, ...state.monday, restarts: state.restarts + 1, susanFreed: false }, monday);
  turn.events.push({ type: 'morning', gosling: false });
}

/** Chip's report about the player. It has its own clock, and no goose is in the way. */
function openLastReport(turn: Turn) {
  const { record, end, susanFreed } = turn.state;
  const averageMinutes = record.stamped === 0 ? 0 : Math.round(record.minutes / record.stamped);
  const report: Job = {
    worker: 'chip',
    job: lastReport.job,
    claims: lastReport.claims({ letIn: record.letIn, averageMinutes }).map((claim, i) => ({
      id: `last-${i + 1}`, kind: 'boast', say: claim.say, lie: claim.lie, sticker: false, checks: { [claim.tool]: { text: claim.result } },
    })),
    slips: [], returns: 0, fate: null,
  };
  set(turn, {
    phase: 'last', pile: [report], tray: [0], closing: null, says: null, sitting: {},
    clock: end, end: end + lastReport.minutes + (susanFreed ? SUSAN_HELPS_MINUTES : 0),
  });
  turn.events.push({ type: 'lastReport', susanHelps: susanFreed });
}
