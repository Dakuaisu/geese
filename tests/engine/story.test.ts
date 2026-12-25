// Rules that arrive during the story, the last report and the endings.
import { describe, expect, it } from 'vitest';
import { claims, dealStory, endingTitle, guide, kinds, lastReport, signOff } from '../../src/engine/content';
import { act, daysSinceGoose, jump, signOffLine, start, storeroomKnocks, type State } from '../../src/engine';
import { bring, bringLie, desk, eventsOf, finishDay, flock, play, slots, workday } from './helpers';

const seeds = Array.from({ length: 120 }, (_, i) => `s${i}`);
const claimsOn = (day: number) => seeds.flatMap((seed) => (dealStory(seed)[day - 1] ?? []).flatMap((report) => report.claims));
const share = (list: readonly { readonly sticker: boolean }[]) => list.filter((claim) => claim.sticker).length / list.length;

const lastDay = (geese = 0, susanFreed = false): State =>
  play({ ...finishDay({ ...workday(15), geese: flock(geese), sitting: {} }, { catching: true }), susanFreed }, { type: 'next' });

describe('rules that arrive during the story', () => {
  it('day 9: stickers are half as likely on a lie, until day 11', () => {
    expect(share(claimsOn(8))).toBe(0);
    const early = [...claimsOn(9), ...claimsOn(10)];
    expect(share(early.filter((claim) => claim.lie))).toBeCloseTo(0.15, 1);
    expect(share(early.filter((claim) => !claim.lie))).toBeCloseTo(0.3, 1);
    const late = claimsOn(12);
    expect(share(late.filter((claim) => claim.lie))).toBeCloseTo(0.3, 1);
  });

  it('day 11: a report can have two lies', () => {
    const most = (day: number) => Math.max(...seeds.flatMap((seed) => (dealStory(seed)[day - 1] ?? []).map((report) => report.claims.filter((claim) => claim.lie).length)));
    expect([most(10), most(11), most(14)]).toEqual([1, 2, 2]);
  });

  it('day 13: Brenda answers the phone, always agrees, and is never proof', () => {
    const story = seeds.map((seed) => workday(13, 0, seed)).find((state) => state.pile.some((job) => job.claims.some((claim) => claim.lie && claim.checks.phone)));
    if (!story) throw new Error('No lie the phone could check');
    const state = bring(story, (job) => job.claims.some((claim) => claim.lie && claim.checks.phone));
    const slot = slots.find((index) => desk(state).claims[index]?.lie && desk(state).claims[index]?.checks.phone) ?? 0;
    const called = play(state, { type: 'check', claim: slot, tool: 'phone' });
    expect(desk(called).slips[0]).toMatchObject({ tool: 'phone', answeredBy: 'brenda' });
    expect(eventsOf(called, { type: 'sendBack' })[0]).toBe('noProof');
    expect(Object.keys(desk(state).claims[slot]?.checks ?? {}).length).toBeGreaterThan(1);
  });

  it('day 14: the storeroom takes an hour and has Susan in it', () => {
    const state = workday(14);
    expect(storeroomKnocks(state)).toBe(true);
    const { state: opened, events } = act(state, { type: 'openStoreroom' });
    expect(events).toEqual([{ type: 'susanFreed' }]);
    expect(opened).toMatchObject({ susanFreed: true, clock: state.clock + 60 });
    expect(storeroomKnocks(opened)).toBe(false);
    expect(act({ ...state, clock: state.end - 59 }, { type: 'openStoreroom' }).events).toEqual([]);
    for (const day of [13, 15]) expect(act(workday(day), { type: 'openStoreroom' }).events).toEqual([]);
  });

  it('a gosling arrives between days 6 and 12, stays, and is not a goose', () => {
    const arrivals = seeds.map((seed) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].find((day) => jump(seed, day, 0).gosling) ?? 0);
    expect(Math.min(...arrivals)).toBe(6);
    expect(Math.max(...arrivals)).toBe(12);
    const state = finishDay(jump('s1', 12, 0), { catching: true });
    expect(state).toMatchObject({ gosling: true, geese: [] });
    const lost = { ...workday(12), geese: flock(9) };
    expect(play(bringLie(lost), { type: 'approve' }, { type: 'next' })).toMatchObject({ day: 11, gosling: true });
  });
});

describe('the last report', () => {
  it('comes after day 15, has its own two hours, and each check costs one', () => {
    const state = lastDay();
    expect(state).toMatchObject({ phase: 'last', clock: 15 * 60, end: 17 * 60 });
    expect(desk(state)).toMatchObject({ worker: 'chip', job: lastReport.job });
    const checked = play(state, { type: 'check', claim: 0, tool: 'lens' });
    expect(checked.clock - state.clock).toBe(60);
    expect(act(play(checked, { type: 'check', claim: 1, tool: 'test' }), { type: 'check', claim: 2, tool: 'camera' }).events).toEqual([]);
  });

  it('gives an extra hour if Susan was freed', () => {
    const state = lastDay(0, true);
    expect(state.end - state.clock).toBe(180);
    expect(act({ ...finishDay(workday(15), { catching: true }), susanFreed: true }, { type: 'next' }).events).toEqual([{ type: 'lastReport', susanHelps: true }]);
  });

  it('uses what the player really did, and leaves out what Chip signed', () => {
    let state = play(workday(13), { type: 'approve' }, { type: 'approve' });
    const mine = state.tally.letIn;
    state = play(state, { type: 'goHome' }, { type: 'approve' });
    expect(state.tally.arrived).toBeGreaterThan(state.record.letIn);
    expect(state.record).toMatchObject({ stamped: 3, minutes: 0 });
    expect(state.record.letIn).toBeGreaterThanOrEqual(mine);

    const end = play({ ...finishDay(workday(15), { catching: true }), record: { letIn: 4, minutes: 1000, stamped: 30 } }, { type: 'next' });
    expect(desk(end).claims.map((claim) => Object.values(claim.checks)[0]?.text)).toEqual(lastReport.claims({ letIn: 4, averageMinutes: 33 }).map((claim) => claim.result));
  });

  it('always has its lie in the third claim, whatever the player did', () => {
    for (const letIn of [0, 1, 40]) {
      const evening = finishDay(workday(15), { catching: true });
      const state = play({ ...evening, record: { letIn, minutes: 0, stamped: 0 } }, { type: 'next' });
      expect(desk(state).claims.map((claim) => claim.lie)).toEqual([false, false, true]);
    }
  });

  it('comes straight back if there’s no proof, and the clock doesn’t reset', () => {
    const checked = play(lastDay(), { type: 'check', claim: 0, tool: 'lens' });
    const { state, events } = act(checked, { type: 'sendBack' });
    expect(events).toEqual([{ type: 'noProof', report: 0, says: lastReport.noProof, stays: true }]);
    expect(state).toMatchObject({ phase: 'last', clock: checked.clock });
    expect(desk(state).slips).toHaveLength(1);
  });

  it('has no geese in the way, even with nine in the building', () => {
    expect(lastDay(9)).toMatchObject({ phase: 'last', sitting: {} });
  });
});

describe('endings', () => {
  it('keep: sent back with proof', () => {
    expect(play(lastDay(), { type: 'check', claim: 2, tool: 'camera' }, { type: 'sendBack' })).toMatchObject({ phase: 'ending', ending: 'keep' });
  });
  it('replaced: LGTM', () => {
    expect(play(lastDay(), { type: 'approve' })).toMatchObject({ phase: 'ending', ending: 'replaced' });
  });
  it('left: the door', () => {
    expect(play(lastDay(), { type: 'goHome' })).toMatchObject({ phase: 'ending', ending: 'left' });
  });
  it('left: says what the clock says', () => {
    const at = (state: State) => endingTitle('left', play(state, { type: 'goHome' }).clock);
    expect(at(lastDay())).toBe('You went home at three');
    expect(at(play(lastDay(), { type: 'check', claim: 0, tool: 'lens' }))).toBe('You went home at four');
    const lamp = play({ ...finishDay({ ...workday(15), items: ['lamp'], end: 17 * 60 + 30 }, { catching: true }) }, { type: 'next' });
    expect(at(lamp)).toBe('You went home at half past five');
  });
  it('takeover: ten geese', () => {
    expect(play(bringLie({ ...workday(7), geese: flock(9) }), { type: 'approve' })).toMatchObject({ phase: 'takeover', ending: 'takeover' });
  });
  it('nothing happens after the end', () => {
    const end = play(lastDay(), { type: 'approve' });
    for (const type of ['approve', 'sendBack', 'goHome', 'next', 'openStoreroom'] as const) expect(act(end, { type }).state).toBe(end);
  });
});

describe('the evening', () => {
  it('has a line that is true', () => {
    const quiet = finishDay(workday(1), { catching: true });
    expect(signOffLine(quiet)).toBe(signOff.clean[1]);
    expect(signOff.clean).toContain(signOffLine(finishDay({ ...workday(4), geese: flock(2), sitting: {} }, { catching: true })));
    expect(signOff.geese).toContain(signOffLine(finishDay(workday(3), { catching: false })));
    expect(signOff.many).toContain(signOffLine(finishDay({ ...workday(4), geese: flock(7), sitting: {} }, { catching: false })));
  });

  it('doesn’t say one goose went home when two did', () => {
    // On even days the first clean line comes up.
    const whistled = finishDay({ ...workday(14), items: ['whistle'], geese: flock(5), sitting: {} }, { catching: true });
    expect(whistled.tally).toMatchObject({ arrived: 0, wentHome: 2 });
    expect(signOffLine(whistled)).toBe(signOff.clean[1]);
    expect(signOffLine(finishDay({ ...workday(14), geese: flock(5), sitting: {} }, { catching: true }))).toBe(signOff.clean[0]);
  });

  it('counts the days since the last goose', () => {
    expect(daysSinceGoose(start('story', 'x'))).toBe(1);
    const day2 = play(finishDay(play(start('story', 'x'), { type: 'next' }), { catching: true }), { type: 'next' });
    expect(daysSinceGoose(day2)).toBe(2);
    expect(daysSinceGoose(play(bringLie(play(day2, { type: 'next' })), { type: 'approve' }))).toBe(0);
  });
});

it('the content and the engine agree on the kinds of lie', () => {
  expect([...new Set(claims.map((claim) => claim.kind))].sort()).toEqual([...kinds].sort());
  expect(guide.map((page) => page.kind).sort()).toEqual([...kinds].sort());
});
