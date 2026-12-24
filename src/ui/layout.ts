import { useSyncExternalStore } from 'react';
import { getSave } from '../save';

export type Layout = 'wide' | 'mid' | 'phone';

/** Larger text needs more room, so it counts as a narrower window. */
function measure(): Layout {
  const room = innerWidth / (getSave().settings.text / 100);
  if (room <= 760) return 'phone';
  return room < 1180 ? 'mid' : 'wide';
}

const calmly = matchMedia('(prefers-reduced-motion: reduce)');
export const isCalm = () => getSave().settings.lessMotion ?? calmly.matches;

let layout = measure();
const listeners = new Set<() => void>();

export function applyLayout() {
  layout = measure();
  const root = document.documentElement;
  root.dataset['layout'] = layout;
  root.style.setProperty('--text', String(getSave().settings.text / 100));
  if (isCalm()) root.dataset['calm'] = '';
  else delete root.dataset['calm'];
  for (const listener of listeners) listener();
}
export function watchLayout() {
  applyLayout();
  addEventListener('resize', applyLayout);
  calmly.addEventListener('change', applyLayout);
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const useLayout = () => useSyncExternalStore(subscribe, () => layout);
export const useCalm = () => useSyncExternalStore(subscribe, isCalm);
