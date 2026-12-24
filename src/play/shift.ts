import { marks, type State } from '../engine';
import type { Save } from '../save';
import { count } from '../screens/dayNames';

/** The day the game went live, in the player's own calendar. That was shift 1. */
const FIRST_DAY = Date.UTC(2026, 11, 24);
const DAY_MS = 24 * 60 * 60 * 1000;

/** The shift for a date. Everyone with the same date gets the same one, whatever their time zone. */
export const shiftOn = (date: Date) =>
  Math.max(1, Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - FIRST_DAY) / DAY_MS) + 1);

/** The shift that's still waiting. One that was started just before midnight can be finished after it, and anything older has gone. */
export function unfinishedShift({ games: { today: saved }, earned }: Save, today: number): State | null {
  if (saved?.phase !== 'work' || earned.shifts[saved.day]) return null;
  return saved.day === today || saved.day === today - 1 ? saved : null;
}

export const HOME = 'https://dakuaisu.github.io/geese/';

/** One letter per report, in the order they were dealt: d for a right call, g for a lie that got in. */
export const marksOf = (state: State) => marks(state).map((mark) => mark[0]).join('');
export const geeseIn = (marked: string) => [...marked].filter((mark) => mark === 'g').length;

export const gotIn = (geese: number) => (geese === 0 ? 'No geese got in.' : `${count(geese, 'goose', 'geese')} got in.`);

const DUCK = '\u{1F986}';
const GOOSE = '\u{1FABF}';
export function resultText(shift: number, marked: string): string {
  const geese = geeseIn(marked);
  return [`Geese in Production, shift ${shift}`, [...marked].map((mark) => (mark === 'g' ? GOOSE : DUCK)).join(''), gotIn(geese), `${HOME}r/${geese}/`].join('\n');
}
