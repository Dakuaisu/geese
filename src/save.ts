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
  /** 3 once the first report is stamped, and then the pointing hand is never needed again. Older versions also counted the steps before that. */
  readonly taught: 0 | 1 | 2 | 3;
  readonly daysDone: number;
  readonly seen: readonly Kind[];
  /** Finished shifts: the shift number, and a d or a g for each report. */
  readonly shifts: Readonly<Record<string, string>>;
  readonly bestOvertime: number;
};
/** A friend's report is kept under the code in its link, so every link has a place of its own. */
export type GameId = 'story' | 'today' | 'overtime' | `from/${string}`;
export type Games = { readonly [game in GameId]?: State | null };
export type Save = {
  readonly shape: number;
  readonly settings: Settings;
  readonly earned: Earned;
  readonly games: Games;
  readonly picks: { readonly [game in GameId]?: Pick };
  /** The player is at work, so the first screen is the desk and not the front desk. */
  readonly atWork: boolean;
};

export const isMuted = ({ sound, volume }: Settings) => !sound || volume === 0;
export const NORMAL_VOLUME = 0.6;

const fresh: Save = {
  shape: SHAPE,
  settings: { sound: true, volume: NORMAL_VOLUME, text: 100, lessMotion: null, quickTools: false },
  earned: { met: false, taught: 0, daysDone: 0, seen: [], shifts: {}, bestOvertime: 0 },
  games: {},
  picks: {},
  atWork: false,
};

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** There used to be one place for all friends' reports. */
const eachInItsPlace = ({ friend, ...games }: Games & { readonly friend?: State | null }): Games => (friend ? { ...games, [`from/${friend.seed}`]: friend } : games);

function parse(text: string | null): Save {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? 'null');
  } catch (error) {
    if (error instanceof SyntaxError) return fresh;
    throw error;
  }
  if (!isObject(saved)) return fresh;
  const known = saved as Partial<Save>;
  const sameShape = known.shape === SHAPE;
  return {
    shape: SHAPE,
    settings: { ...fresh.settings, ...known.settings },
    earned: { ...fresh.earned, ...known.earned },
    games: sameShape ? eachInItsPlace({ ...known.games }) : {},
    picks: sameShape ? { ...known.picks } : {},
    atWork: sameShape && known.atWork === true,
  };
}

function inStorage(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch (error) {
    // Blocked. The game carries on and just won't remember.
    if (error instanceof DOMException) return null;
    throw error;
  }
}

/** What this tab last read or wrote. If there's something else in storage, another tab has played on. */
let lastSeen = inStorage();
let save = parse(lastSeen);
let catchUps = 0;
const listeners = new Set<() => void>();
const tellEveryone = () => { for (const listener of listeners) listener(); };

function write() {
  const text = JSON.stringify(save);
  try {
    localStorage.setItem(KEY, text);
    lastSeen = text;
  } catch (error) {
    // Blocked or full.
    if (!(error instanceof DOMException)) throw error;
  }
}

function catchUp(): boolean {
  const text = inStorage();
  // An empty place isn't news. Another site on this address may have wiped it, and this tab still remembers.
  if (text === null || text === lastSeen) return false;
  lastSeen = text;
  save = parse(text);
  catchUps++;
  return true;
}

/** Tabs share one save. This hears about changes made in another one, and looks again after this one was asleep. */
export function watchOtherTabs(onCatchUp: () => void) {
  const look = () => {
    if (!catchUp()) return;
    onCatchUp();
    tellEveryone();
  };
  addEventListener('storage', look);
  addEventListener('pageshow', look);
  document.addEventListener('visibilitychange', look);
}

export const getSave = () => save;
export function change(update: (save: Save) => Partial<Save>) {
  catchUp();
  save = { ...save, ...update(save) };
  write();
  tellEveryone();
}
export const changeSettings = (next: Partial<Settings>) => change(({ settings }) => ({ settings: { ...settings, ...next } }));
export const earn = (next: Partial<Earned>) => change(({ earned }) => ({ earned: { ...earned, ...next } }));
/** Forgets the story and everything learned in it. Settings, shifts, overtime and friends' reports stay. */
export const startAgain = () => change(({ games, picks: { story: _, ...picks }, earned: { shifts, bestOvertime } }) => (
  { games: { ...games, story: null }, picks, atWork: false, earned: { ...fresh.earned, shifts, bestOvertime } }
));
/** For when a saved game can't be read. Nobody knows which one it was, so they all go. */
export const dropGames = () => change(() => ({ games: {}, picks: {} }));

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const useSave = () => useSyncExternalStore(subscribe, getSave);
/** Goes up when another tab has played on. A screen with a game in it uses this as its key, so it opens again where that tab got to. */
export const useCatchUps = () => useSyncExternalStore(subscribe, () => catchUps);
