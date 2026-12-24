// Everything the game remembers, under one key. Other sites share this origin, so nothing else in storage is touched.
import { useSyncExternalStore } from 'react';
import type { Kind } from './engine/content';
import type { State } from './engine';
import type { Pick } from './play/stage';

const KEY = 'geese:v1';
/** Raise this when the shape of a saved game changes. Unfinished games are dropped, and everything earned is kept. */
const SHAPE = 1;

export const textSizes = [100, 115, 130, 150] as const;
export type Settings = {
  readonly sound: boolean;
  readonly volume: number;
  readonly text: (typeof textSizes)[number];
  /** Null means whatever the device says. */
  readonly lessMotion: boolean | null;
  readonly quickTools: boolean;
};

/** What was earned. It outlives a story that is started again. */
export type Earned = {
  readonly met: boolean;
  /** How far the pointing hand got on the first report: claim, bathtub, stamps, finished. */
  readonly taught: 0 | 1 | 2 | 3;
  readonly daysDone: number;
  readonly seen: readonly Kind[];
  /** Finished shifts: the shift number, and a d or a g for each report. */
  readonly shifts: Readonly<Record<string, string>>;
  readonly bestOvertime: number;
};
export type Games = {
  readonly story: State | null;
  readonly today: State | null;
  readonly overtime: State | null;
  readonly friend: State | null;
};
export type Save = {
  readonly shape: number;
  readonly settings: Settings;
  readonly earned: Earned;
  readonly games: Games;
  readonly picks: Readonly<Partial<Record<keyof Games, Pick>>>;
  /** The player is at work, so the first screen is the desk and not the front desk. */
  readonly atWork: boolean;
};

export const isMuted = ({ sound, volume }: Settings) => !sound || volume === 0;
export const NORMAL_VOLUME = 0.6;

const noGames: Games = { story: null, today: null, overtime: null, friend: null };
const fresh: Save = {
  shape: SHAPE,
  settings: { sound: true, volume: NORMAL_VOLUME, text: 100, lessMotion: null, quickTools: false },
  earned: { met: false, taught: 0, daysDone: 0, seen: [], shifts: {}, bestOvertime: 0 },
  games: noGames,
  picks: {},
  atWork: false,
};

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

function read(): Save {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!isObject(saved)) return fresh;
    const known = saved as Partial<Save>;
    const sameShape = known.shape === SHAPE;
    return {
      shape: SHAPE,
      settings: { ...fresh.settings, ...known.settings },
      earned: { ...fresh.earned, ...known.earned },
      games: sameShape ? { ...noGames, ...known.games } : noGames,
      picks: sameShape ? { ...known.picks } : {},
      atWork: sameShape && known.atWork === true,
    };
  } catch (error) {
    // Storage is blocked, or what's in it isn't ours. Either way, start fresh.
    if (error instanceof DOMException || error instanceof SyntaxError) return fresh;
    throw error;
  }
}

let save = read();
const listeners = new Set<() => void>();

function write() {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch (error) {
    // Blocked or full. The game carries on and just won't remember.
    if (!(error instanceof DOMException)) throw error;
  }
}

export const getSave = () => save;
export function change(next: Partial<Save>) {
  save = { ...save, ...next };
  write();
  for (const listener of listeners) listener();
}
export const changeSettings = (next: Partial<Settings>) => change({ settings: { ...save.settings, ...next } });
export const earn = (next: Partial<Earned>) => change({ earned: { ...save.earned, ...next } });
/** Forgets the story and everything learned in it. Settings and finished shifts stay. */
export const startAgain = () =>
  change({ games: noGames, picks: {}, atWork: false, earned: { ...fresh.earned, shifts: save.earned.shifts, bestOvertime: save.earned.bestOvertime } });

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const useSave = () => useSyncExternalStore(subscribe, getSave);
