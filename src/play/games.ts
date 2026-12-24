// Opens the game for each mode, and keeps it saved.
import type { Kind } from '../engine/content';
import { jump, marks, start, type GameEvent, type State } from '../engine';
import { change, getSave, type Earned, type Games } from '../save';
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

const sessions = new Map<keyof Games, Session>();

function open(game: keyof Games, wanted: (saved: State) => boolean, fresh: () => State): Session {
  const running = sessions.get(game);
  if (running && wanted(running.state())) return running;
  const saved = getSave().games[game];
  const resumes = saved !== null && wanted(saved);
  const session = createSession(resumes ? saved : fresh(), {
    tempo,
    picked: (resumes && getSave().picks[game]) || nothingPicked,
    keepPick: (pick) => change({ picks: { ...getSave().picks, [game]: pick } }),
    keep(state, events) {
      const { games, earned } = getSave();
      change({ games: { ...games, [game]: state }, earned: earnedFrom(earned, state, events) });
    },
  });
  const { games } = getSave();
  if (games[game] !== session.state()) change({ games: { ...games, [game]: session.state() } });
  sessions.set(game, session);
  return session;
}

export const openStory = () => open('story', () => true, () => start('story', newSeed()));
export const openOvertime = () => open('overtime', () => true, () => start('overtime', newSeed()));
export const openShift = (shift: number) => open('today', (state) => state.day === shift, () => start('daily', String(shift)));
export const openFriend = (code: string) => open('friend', (state) => state.seed === code, () => start('friend', code));
/** For testing. Nothing about it is saved. */
export const openTestDay = (day: number, geese: number) => createSession(jump(`test-${newSeed()}`, day, geese), { tempo, picked: nothingPicked, keep() {}, keepPick() {} });

/** Throws the game away, so the next one starts fresh. */
export function close(game: keyof Games) {
  sessions.delete(game);
  change({ games: { ...getSave().games, [game]: null } });
}
export const closeAll = () => sessions.clear();
