// Opens the game for each mode, and keeps it saved.
import type { Kind } from '../engine/content';
import { jump, marks, start, type GameEvent, type State } from '../engine';
import { change, getSave, type Earned, type GameId } from '../save';
import { isCalm } from '../ui/layout';
import { createSession, type Session } from './session';
import { nothingPicked } from './stage';

const newSeed = () => Array.from(crypto.getRandomValues(new Uint32Array(2)), (part) => part.toString(36)).join('');
const tempo = () => ({ calm: isCalm(), quickTools: getSave().settings.quickTools });

function kindsMet(events: readonly GameEvent[]): readonly Kind[] {
  return events.flatMap((event) => {
    if (event.type === 'caught') return event.kinds;
    if (event.type === 'gooseIn' || event.type === 'gooseStopped' || event.type === 'chipSigns') return event.missed?.lies.map((lie) => lie.kind) ?? [];
    return [];
  });
}

/** What outlives the game being played: field guide pages, finished days and shifts. */
export function earnedFrom(earned: Earned, state: State, events: readonly GameEvent[]): Earned {
  const seen = [...new Set([...earned.seen, ...kindsMet(events)])];
  const evening = events.some((event) => event.type === 'evening');
  const done = events.some((event) => event.type === 'done');
  return {
    ...earned,
    seen: seen.length === earned.seen.length ? earned.seen : seen,
    daysDone: evening && state.mode === 'story' ? Math.max(earned.daysDone, state.day) : earned.daysDone,
    bestOvertime: evening && state.mode === 'overtime' ? Math.max(earned.bestOvertime, state.day) : earned.bestOvertime,
    shifts: done && state.mode === 'daily' ? { ...earned.shifts, [state.day]: marks(state).map((mark) => mark[0]).join('') } : earned.shifts,
  };
}

const sessions = new Map<GameId, Session>();

function open(game: GameId, wanted: (saved: State) => boolean, fresh: () => State): Session {
  const saved = getSave().games[game];
  const running = sessions.get(game);
  // A session is only good while it's what is saved. Another tab may have played on, or thrown the game away.
  if (running && running.state() === saved && wanted(saved)) return running;
  const resumes = saved && wanted(saved);
  let last = resumes ? saved : fresh();
  const session = createSession(last, {
    tempo,
    picked: (resumes && getSave().picks[game]) || nothingPicked,
    keepPick: (pick) => change(({ picks }) => ({ picks: { ...picks, [game]: pick } })),
    keep: (state, events) => change(({ games, earned }) => {
      // Another tab has played on, and what's saved wins. This screen is about to catch up with it.
      if (games[game] !== last) return {};
      last = state;
      return { games: { ...games, [game]: state }, earned: earnedFrom(earned, state, events) };
    }),
  });
  if (!resumes) change(({ games }) => ({ games: { ...games, [game]: last } }));
  sessions.set(game, session);
  return session;
}

export const openStory = () => open('story', () => true, () => start('story', newSeed()));
export const openOvertime = () => open('overtime', () => true, () => start('overtime', newSeed()));
export const openShift = (shift: number) => open('today', (state) => state.day === shift, () => start('daily', String(shift)));
export const openFriend = (code: string) => open(`from/${code}`, () => true, () => start('friend', code));
/** For testing. Nothing about it is saved. */
export const openTestDay = (day: number, geese: number) => createSession(jump(`test-${newSeed()}`, day, geese), { tempo, picked: nothingPicked, keep() {}, keepPick() {} });

/** Throws the game away, so the next one starts fresh. */
export const close = (game: GameId) => change(({ games }) => ({ games: { ...games, [game]: null } }));
