// One test for each thing the player can pick for their desk.
import { describe, expect, it } from 'vitest';
import { SHOO_MINUTES, itemIds, items, tools, type ItemId, type ToolId } from '../../src/engine/content';
import { act, jump, movePrice, offer, price, start, type State } from '../../src/engine';
import { bringHonest, bringLie, desk, finishDay, flock, honestTool, lieSlot, play, workday } from './helpers';

const owning = (state: State, ...owned: readonly ItemId[]): State => ({ ...state, items: owned });
/** Finishes a day, picks an item and starts the next one. */
const pick = (day: number, id: ItemId, geese = 0): State =>
  play(finishDay({ ...workday(day), geese: flock(geese), sitting: {} }, { catching: true }), { type: 'next' }, { type: 'pickItem', id });

describe('desk items', () => {
  it('come after days 3, 6, 9 and 12, one of two', () => {
    for (const day of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]) {
      const evening = finishDay(workday(day), { catching: true });
      const wanted = items.filter((item) => item.after === day).map((item) => item.id);
      expect(offer(evening).map((item) => item.id)).toEqual(wanted);
      expect(play(evening, { type: 'next' }).phase).toBe(wanted.length ? 'item' : 'morning');
    }
  });

  it('can only be picked from what is on offer', () => {
    const choosing = play(finishDay(workday(3), { catching: true }), { type: 'next' });
    expect(act(choosing, { type: 'pickItem', id: 'whistle' }).state).toBe(choosing);
    expect(play(choosing, { type: 'pickItem', id: 'bread' })).toMatchObject({ day: 4, items: ['bread'], phase: 'morning' });
  });

  it('kettle: days start at 8:30', () => {
    expect(pick(3, 'kettle').clock).toBe(8 * 60 + 30);
    expect(pick(3, 'bread').clock).toBe(9 * 60);
  });

  it('bag of bread: the first goose moved each day is free', () => {
    const state = owning({ ...workday(4), sitting: { scale: 1, tub: 2 } }, 'bread');
    const once = play(state, { type: 'moveGoose', tool: 'scale' });
    expect(once.clock).toBe(state.clock);
    expect(play(once, { type: 'moveGoose', tool: 'tub' }).clock).toBe(state.clock + SHOO_MINUTES);
    expect(movePrice(play(finishDay(once, { catching: true }), { type: 'next' }))).toBe(0);
  });

  it.each<[string, ItemId, ToolId]>([['speed dial', 'speeddial', 'phone'], ['fast-forward button', 'fastcamera', 'camera']])('%s: costs 30 minutes', (_, item, tool) => {
    expect(price(workday(8), tool)).toBe(tools[tool].minutes);
    expect(price(owning(workday(8), item), tool)).toBe(30);
  });

  it('notebook: counts the lies each worker was caught in or got past the player', () => {
    const state = bringLie(workday(3));
    const job = desk(state);
    const slot = lieSlot(job);
    const kind = job.claims[slot]?.kind ?? 'count';
    expect(play(state, { type: 'approve' }).notebook).toEqual({ [job.worker]: { [kind]: 1 } });
    const caught = play(state, { type: 'check', claim: slot, tool: honestTool(job, slot) }, { type: 'sendBack' });
    expect(caught.notebook).toEqual({ [job.worker]: { [kind]: 1 } });
    expect(act(bringHonest(workday(3)), { type: 'approve' }).state.notebook).toEqual({});
  });

  it('door chain: the first goose each week can’t get in', () => {
    const wednesday = pick(9, 'doorbell');
    expect(wednesday).toMatchObject({ day: 10, chainOn: true });
    const working = play(wednesday, { type: 'next' });
    const { state: once, events } = act(bringLie(working), { type: 'approve' });
    expect(events[1]).toMatchObject({ type: 'gooseStopped', missed: { stopped: true } });
    expect(once.geese).toEqual([]);
    expect(once.record.letIn).toBe(0);
    expect(play(bringLie(once), { type: 'approve' }).geese).toHaveLength(1);
    const monday = play(finishDay(once, { catching: true }), { type: 'next' });
    expect(monday).toMatchObject({ day: 11, chainOn: true });
  });

  it('desk lamp: every day ends at 17:30, even the short ones', () => {
    const thirteen = pick(12, 'lamp');
    expect(thirteen.end).toBe(17 * 60 + 30);
    const fifteen = play(finishDay({ ...workday(14), items: ['lamp'] }, { catching: true }), { type: 'next' });
    expect(fifteen).toMatchObject({ day: 15, end: 17 * 60 + 30 });
    expect(jump('x', 15, 0).end).toBe(15 * 60);
  });

  it('goose whistle: one goose goes home every evening', () => {
    const state = finishDay(owning({ ...workday(13), geese: flock(5), sitting: {} }, 'whistle'), { catching: true });
    expect(state.geese).toHaveLength(3);
    expect(state.tally.wentHome).toBe(2);
  });

  it('has a test above for every item', () => {
    expect(items.map((item) => item.id).sort()).toEqual([...itemIds].sort());
    expect(start('story', 'x').items).toEqual([]);
  });
});
