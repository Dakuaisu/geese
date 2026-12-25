import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LASTS_MS, roam, type Doing } from '../../src/room/roam';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

const ideas = Object.keys(LASTS_MS) as readonly Doing[];
const HOUR = 60 * 60 * 1000;

it('lets every goose finish what it’s doing before it does something else', () => {
  const doing = new Map<number, { readonly what: Doing; readonly since: number }>();
  const starts: number[] = [];
  const stop = roam([1, 2, 3], {
    idea: () => ideas[Math.floor(Math.random() * ideas.length)],
    begin(id, what) {
      expect(doing.has(id)).toBe(false);
      doing.set(id, { what, since: Date.now() });
      if (id === 1) starts.push(Date.now());
    },
    end(id) {
      const was = doing.get(id);
      expect(was && Date.now() - was.since).toBe(was && LASTS_MS[was.what]);
      doing.delete(id);
    },
  });
  vi.advanceTimersByTime(HOUR);
  const waits = starts.slice(1).map((start, i) => start - (starts[i] ?? 0));
  expect(waits.length).toBeGreaterThan(200);
  expect(Math.min(...waits)).toBeGreaterThanOrEqual(6000);
  expect(Math.max(...waits)).toBeLessThanOrEqual(15_000);
  // However long they've been here, there's one timer for each.
  expect(vi.getTimerCount()).toBe(3);
  stop();
  expect(vi.getTimerCount()).toBe(0);
});

it('asks again later when a goose is busy', () => {
  const asked = vi.fn(() => undefined);
  const begin = vi.fn();
  roam([1], { idea: asked, begin, end() {} });
  vi.advanceTimersByTime(HOUR / 10);
  expect(asked.mock.calls.length).toBeGreaterThan(20);
  expect(begin).not.toHaveBeenCalled();
});
