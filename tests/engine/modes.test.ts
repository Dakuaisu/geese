// Today's shift, a friend's report and overtime.
import { describe, expect, it } from 'vitest';
import { DAY_START, VERSION, claims, dealDaily, dealFriend, dealOvertime, random, toolIds } from '../../src/engine/content';
import { act, fits, lied, marks, readLink, sayAlone, seedFor, start, writeLink, type State } from '../../src/engine';
import { bringLie, desk, finishDay, flock, play, prove, slots } from './helpers';

describe('Today’s shift', () => {
  it('is six reports, three lies and five hours, with every tool and no geese', () => {
    const state = start('daily', '12');
    expect(state).toMatchObject({ day: 12, phase: 'work', clock: DAY_START, end: DAY_START + 300, geese: [], sitting: {} });
    expect(state.pile).toHaveLength(6);
    expect(state.pile.filter(lied)).toHaveLength(3);
    expect(state.pile.flatMap((job) => job.claims).some((claim) => claim.sticker || Object.values(claim.checks).some((result) => result.answeredBy))).toBe(false);
  });

  it('is the same for everyone with the same number', () => {
    expect(start('daily', '12')).toEqual(start('daily', '12'));
    expect(start('daily', '12').pile.map((job) => job.claims)).toEqual(dealDaily(12).map((report) => report.claims));
    expect(start('daily', '13').pile).not.toEqual(start('daily', '12').pile);
  });

  it('gives one mark per report, in the order they were dealt', () => {
    const signed = finishDay(start('daily', '5'), { catching: false });
    expect(signed.phase).toBe('done');
    expect(marks(signed)).toEqual(dealDaily(5).map((report) => (report.claims.some((claim) => claim.lie) ? 'goose' : 'duck')));
    expect(marks(finishDay(start('daily', '5'), { catching: true })).every((mark) => mark === 'duck')).toBe(true);
    const gone = play(start('daily', '5'), { type: 'goHome' }, { type: 'approve' });
    expect(marks(gone).filter((mark) => mark === 'goose')).toHaveLength(3);
  });
});

const friend = { worker: 'todd', claimIds: ['packed', 'thanks', 'tests'], lie: 'tests', seed: 'x1', name: 'Sam' } as const;

describe('a friend’s report', () => {
  it('has every tool and one hour', () => {
    const state = start('friend', writeLink(friend));
    expect(state).toMatchObject({ phase: 'work', end: state.clock + 60 });
    expect(desk(state).claims.map((claim) => [claim.id, claim.lie])).toEqual([['packed', false], ['thanks', false], ['tests', true]]);
  });

  it('can be caught or can get past the player', () => {
    const state = start('friend', writeLink(friend));
    expect(play(prove(state), { type: 'sendBack' })).toMatchObject({ phase: 'done', geese: [], pile: [{ fate: 'caught' }] });
    expect(play(state, { type: 'approve' })).toMatchObject({ phase: 'done', geese: [{ kind: 'code' }], pile: [{ fate: 'approved' }] });
    expect(play(state, { type: 'sendBack' })).toMatchObject({ phase: 'work', tray: [0] });
  });

  it('says exactly what was picked, whatever order it was picked in', () => {
    const r = random('writing');
    for (let i = 0; i < 400; i++) {
      const claimIds = r.shuffle(claims).slice(0, 3).map((claim) => claim.id);
      const picked = claimIds.map((id) => sayAlone('todd', id, `w${i}`));
      const seed = seedFor('todd', claimIds, `w${i}`);
      expect(dealFriend({ worker: 'todd', claimIds, lie: claimIds[1] ?? '', seed }).claims.map((claim) => claim.say)).toEqual(picked);
      expect(readLink(writeLink({ worker: 'todd', claimIds, lie: claimIds[1] ?? '', seed, name: '' }))?.seed).toBe(seed);
    }
  });

  it('survives the trip through a link', () => {
    for (const name of ['', 'Sam', 'Zoë 🪿', 'sixteen letters!', '李雷']) expect(readLink(writeLink({ ...friend, name }))).toEqual({ ...friend, name });
    expect(writeLink(friend)).toMatch(/^[\w-]+$/);
  });

  const pack = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const { worker, claimIds, lie, seed, name } = friend;
  it.each([
    ['nothing', ''],
    ['not base64', '***'],
    ['not JSON', Buffer.from('hello').toString('base64url')],
    ['not UTF-8', Buffer.from([0x5b, 0x22, 0xff, 0x22, 0x5d]).toString('base64url')],
    ['not a list', pack({ worker })],
    ['too short', pack([VERSION, worker, claimIds, lie, seed])],
    ['another version', pack([VERSION + 1, worker, claimIds, lie, seed, name])],
    ['an unknown worker', pack([VERSION, 'clippy', claimIds, lie, seed, name])],
    ['a report from Susan, who never lies', pack([VERSION, 'susan', claimIds, lie, seed, name])],
    ['a worker called toString', pack([VERSION, 'toString', claimIds, lie, seed, name])],
    ['two claims', pack([VERSION, worker, ['packed', 'tests'], lie, seed, name])],
    ['the same claim twice', pack([VERSION, worker, ['packed', 'tests', 'tests'], lie, seed, name])],
    ['an unknown claim', pack([VERSION, worker, ['packed', 'tests', 'moon'], lie, seed, name])],
    ['a lie that isn’t in the report', pack([VERSION, worker, claimIds, 'floats', seed, name])],
    ['a long name', pack([VERSION, worker, claimIds, lie, seed, 'seventeen letters'])],
    ['a name that isn’t text', pack([VERSION, worker, claimIds, lie, seed, { toString: 1 }])],
    ['no seed', pack([VERSION, worker, claimIds, lie, null, name])],
    ['far too much', 'A'.repeat(5000)],
  ])('gets lost in the post with %s', (_, code) => {
    expect(readLink(code)).toBeNull();
  });
});

describe('overtime', () => {
  it('is one full day after another, and the geese sit on things from the start', () => {
    const state = start('overtime', 'ot');
    expect(state).toMatchObject({ day: 1, phase: 'work', clock: 9 * 60, end: 17 * 60, items: [] });
    expect(state.pile.map((job) => job.claims)).toEqual(dealOvertime(1, 'ot').map((report) => report.claims));
    const evening = finishDay({ ...state, geese: flock(5) }, { catching: true });
    expect(evening).toMatchObject({ phase: 'evening', geese: { length: 4 } });
    const second = play(evening, { type: 'next' });
    expect(second).toMatchObject({ day: 2, phase: 'work' });
    expect(Object.keys(second.sitting)).toHaveLength(2);
    expect(toolIds.some((tool) => slots.some((slot) => fits(desk(second), slot, tool)))).toBe(true);
  });

  it('has no weekends and no desk items', () => {
    for (const day of [3, 5, 6, 10]) {
      const evening = finishDay({ ...start('overtime', 'ot'), day, geese: flock(8) }, { catching: true });
      expect(evening.geese).toHaveLength(7);
      expect(play(evening, { type: 'next' })).toMatchObject({ phase: 'work', day: day + 1 });
    }
  });

  it('ends at ten geese', () => {
    const state: State = { ...start('overtime', 'ot'), day: 4, geese: flock(9) };
    const over = play(bringLie(state), { type: 'approve' });
    expect(over).toMatchObject({ phase: 'takeover', day: 4 });
    expect(act(over, { type: 'next' }).state).toBe(over);
  });
});
