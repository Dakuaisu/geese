// Which shift is waiting to be finished. The front desk and the shift itself both ask, so they can't disagree.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { start, type State } from '../../src/engine';
import type { Save } from '../../src/save';

let unfinishedShift: (save: Save, today: number) => State | null;
beforeAll(async () => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} });
  ({ unfinishedShift } = await import('../../src/play/shift'));
});
const saved = (today: State, shifts: Record<string, string> = {}) => ({ games: { today }, earned: { shifts } }) as unknown as Save;

describe('an unfinished shift', () => {
  const five = start('daily', '5');
  it('can be finished on its own day, and the day after', () => {
    expect([4, 5, 6, 7].map((today) => unfinishedShift(saved(five), today)?.day)).toEqual([undefined, 5, 5, undefined]);
  });
  it('isn’t unfinished once it has a result', () => {
    expect(unfinishedShift(saved(five, { 5: 'dddggg' }), 5)).toBeNull();
    expect(unfinishedShift(saved({ ...five, phase: 'done' }), 5)).toBeNull();
  });
});
