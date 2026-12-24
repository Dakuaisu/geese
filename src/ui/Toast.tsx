import { useSyncExternalStore } from 'react';

let shown: { readonly text: string; readonly id: number } | null = null;
const listeners = new Set<() => void>();

/** A word or two at the bottom of the screen, for things that can't be seen, like sound going off. */
export function toast(text: string) {
  shown = { text, id: (shown?.id ?? 0) + 1 };
  for (const listener of listeners) listener();
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function Toast() {
  const now = useSyncExternalStore(subscribe, () => shown);
  return <div role="status">{now && <p className="toast" key={now.id}>{now.text}</p>}</div>;
}
