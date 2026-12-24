import { useSyncExternalStore } from 'react';
import { change } from './save';

export type Route =
  | { readonly name: 'home' | 'today' | 'write' | 'overtime' | 'guide' | 'settings' | 'sounds' }
  | { readonly name: 'from'; readonly code: string }
  /** Not linked anywhere: jumps to a story day, for testing. */
  | { readonly name: 'day'; readonly day: number; readonly geese: number };

const plain = ['today', 'write', 'overtime', 'guide', 'settings', 'sounds'] as const;
const whole = (text: string | null | undefined, least: number, most: number) => Math.min(most, Math.max(least, Math.trunc(Number(text)) || least));

export function readRoute(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#\/?/, '').split('?');
  const [name = '', detail] = path.split('/');
  const known = plain.find((route) => route === name);
  if (known) return { name: known };
  if (name === 'from') return { name, code: detail ?? '' };
  if (name === 'day') return { name, day: whole(detail, 1, 15), geese: whole(new URLSearchParams(query).get('geese'), 0, 9) };
  return { name: 'home' };
}

const subscribe = (listener: () => void) => {
  addEventListener('hashchange', listener);
  return () => removeEventListener('hashchange', listener);
};
export const useHash = () => useSyncExternalStore(subscribe, () => location.hash);
export const go = (path: string) => {
  location.hash = `#/${path}`;
};
/** For every button that says "Front desk". Home is the story desk while the player is at work, so work has to stop first. */
export const toFrontDesk = () => {
  change(() => ({ atWork: false }));
  go('');
};
