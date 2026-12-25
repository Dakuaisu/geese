import { useSyncExternalStore } from 'react';
import { getSave } from '../save';

export type Layout = 'wide' | 'mid' | 'phone';

/** A phone held sideways. It's wide, but there's no height to spare, so it has the phone's small wall. */
const isSideways = () => innerHeight < 480 && innerWidth > innerHeight * 1.3;

/** Larger text needs more room, so it counts as a narrower window. */
function measure(): Layout {
  const room = innerWidth / (getSave().settings.text / 100);
  if (room <= 760 || isSideways()) return 'phone';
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
  root.toggleAttribute('data-sideways', isSideways());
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
/** For a phone held sideways, where the tools don't scroll. */
export const useSideways = () => useSyncExternalStore(subscribe, isSideways);
export const useCalm = () => useSyncExternalStore(subscribe, isCalm);
