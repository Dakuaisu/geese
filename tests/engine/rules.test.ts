// One test, or a few, for each numbered rule in the design.
import { describe, expect, it } from 'vitest';
import { DAY_END, DAY_START, SHOO_MINUTES, TAKEOVER, dealStory, lines, noProof, toolIds, tools } from '../../src/engine/content';
import { act, canStillCheck, fits, hasUnchecked, jump, lied, start, type Job, type State } from '../../src/engine';
import { bring, bringHonest, bringLie, desk, eventsOf, finishDay, firstDay, flock, honestTool, lieSlot, play, prove, slots, workday } from './helpers';

describe('a day', () => {
  it('1. starts at 9:00 and stops at 17:00, unless the day is shorter', () => {
    expect(firstDay()).toMatchObject({ clock: DAY_START, end: DAY_END });
    expect(jump('x', 12, 0).end).toBe(16 * 60);
    expect(jump('x', 15, 0).end).toBe(15 * 60);
  });

  it('2. only moves the clock for tools and geese', () => {
    const state = workday(5, 4);
    const blocked = toolIds.find((id) => state.sitting[id] !== undefined) ?? 'scale';
    expect(play(state, { type: 'moveGoose', tool: blocked }).clock).toBe(state.clock + SHOO_MINUTES);
    expect(play(state, { type: 'approve' }).clock).toBe(state.clock);
    expect(play(state, { type: 'sendBack' }).clock).toBe(state.clock);
    const job = desk(firstDay());
    const tool = honestTool(job, 0);
    expect(play(firstDay(), { type: 'check', claim: 0, tool }).clock).toBe(DAY_START + tools[tool].minutes);
  });

  it('3. deals every day of the story from the seed, in order', () => {
    const dealt = dealStory('abc.0');
    for (const day of [1, 7, 15]) {
      const state = jump('abc', day, 0);
      expect(state.pile.map(({ worker, job, claims }) => ({ worker, job, claims }))).toEqual(dealt[day - 1]);
      expect(state.tray).toEqual(state.pile.map((_, i) => i));
    }
  });
});

describe('checking a claim', () => {
  it('4. knows which tools can check which claim', () => {
    const job = desk(firstDay());
    expect(job.claims.map((claim) => claim.id)).toEqual(['floats', 'weight', 'full']);
    expect(toolIds.filter((tool) => fits(job, 0, tool))).toEqual(['tub']);
    expect(toolIds.filter((tool) => fits(job, 1, tool))).toEqual(['scale']);
    expect(act(firstDay(), { type: 'check', claim: 0, tool: 'scale' }).events).toEqual([]);
  });

  it('5. charges for the tool and sticks a slip to the claim, which stays there', () => {
    const state = play(firstDay(), { type: 'check', claim: 0, tool: 'tub' });
    expect(desk(state).slips).toEqual([expect.objectContaining({ claim: 0, tool: 'tub', text: '20 in the water. 20 floating.' })]);
    const back = play(state, { type: 'sendBack' });
    expect(back.pile[0]?.slips).toHaveLength(1);
  });

  it('6. says only what was seen', () => {
    const { events } = act(firstDay(), { type: 'check', claim: 0, tool: 'tub' });
    const slip = events.find((event) => event.type === 'slip')?.slip;
    expect(Object.keys(slip ?? {}).filter((key) => key !== 'answeredBy').sort()).toEqual(['claim', 'text', 'tool']);
  });

  it('7. lets a claim be checked again, but only with a different tool', () => {
    const state = bring({ ...workday(8), clock: 0 }, (job) => slots.some((slot) => Object.keys(job.claims[slot]?.checks ?? {}).length > 1));
    const job = desk(state);
    const slot = slots.find((index) => Object.keys(job.claims[index]?.checks ?? {}).length > 1) ?? 0;
    const [first, second] = toolIds.filter((tool) => fits(job, slot, tool));
    if (!first || !second) throw new Error('Expected two tools');
    const once = play(state, { type: 'check', claim: slot, tool: first });
    expect(act(once, { type: 'check', claim: slot, tool: first }).state).toBe(once);
    expect(desk(play(once, { type: 'check', claim: slot, tool: second })).slips).toHaveLength(2);
  });

  it('8. refuses a tool that costs more than the time left', () => {
    const state: State = { ...firstDay(), clock: DAY_END - tools.tub.minutes + 1 };
    expect(act(state, { type: 'check', claim: 0, tool: 'tub' })).toEqual({ state, events: [] });
    expect(play({ ...state, clock: DAY_END - tools.tub.minutes }, { type: 'check', claim: 0, tool: 'tub' }).clock).toBe(DAY_END);
  });
});

describe('stamping', () => {
  it('LGTM on an honest report: the worker says thanks and leaves', () => {
    const state = bringHonest(workday(3));
    const { state: after, events } = act(state, { type: 'approve' });
    expect(events[0]).toMatchObject({ type: 'approved', says: expect.toBeOneOf([...lines[desk(state).worker as 'susan'].approved]) });
    expect(after.geese).toEqual([]);
    expect(events.map((event) => event.type)).toEqual(['approved', 'arrive']);
  });

  it('LGTM on a lie: a goose walks in, and the slip says what was really true', () => {
    const state = bringLie(workday(3));
    const lie = desk(state).claims[lieSlot(desk(state))];
    const { state: after, events } = act(state, { type: 'approve' });
    expect(events.map((event) => event.type)).toEqual(['approved', 'gooseIn', 'arrive']);
    const arrival = events.find((event) => event.type === 'gooseIn');
    expect(arrival?.missed.lies).toEqual([{ kind: lie?.kind, say: lie?.say, truth: Object.values(lie?.checks ?? {})[0]?.text }]);
    expect(after.geese).toEqual([{ id: 1, kind: lie?.kind }]);
  });

  it('Send back with proof: caught', () => {
    const { state, events } = act(prove(bringLie(workday(3))), { type: 'sendBack' });
    expect(events.map((event) => event.type)).toEqual(['caught', 'arrive']);
    expect(state.geese).toEqual([]);
    expect(state.tally.caught).toBe(1);
  });

  it('Send back without proof: the same report goes to the bottom of the tray', () => {
    const state = bring(workday(3), (job) => job.worker !== 'susan');
    const { state: after, events } = act(state, { type: 'sendBack' });
    expect(events[0]).toMatchObject({ type: 'noProof', says: noProof[0], stays: false });
    expect(after.tray).toEqual([...state.tray.slice(1), state.tray[0]]);
    expect(after.tray).toHaveLength(state.tray.length);
  });

  it('Susan never says she fixed it', () => {
    const state = bring(workday(3), (job) => job.worker === 'susan');
    expect(act(state, { type: 'sendBack' }).events[0]).toMatchObject({ type: 'noProof', says: lines.susan.sentBack?.[0] });
  });

  it('a slip that supports a lie is not proof', () => {
    const state = bringLie(workday(3));
    const slot = lieSlot(desk(state));
    const other = slots.find((index) => index !== slot) ?? 0;
    const checked = play(state, { type: 'check', claim: other, tool: honestTool(desk(state), other) });
    expect(eventsOf(checked, { type: 'sendBack' })[0]).toBe('noProof');
  });

  it('9. lets in one goose per report, even with two lies', () => {
    const story = Array.from({ length: 40 }, (_, seed) => workday(11, 0, `two${seed}`)).find((day) => day.pile.some((job) => job.claims.filter((claim) => claim.lie).length === 2));
    if (!story) throw new Error('No report with two lies in 40 stories');
    const { state, events } = act(bring(story, (job) => job.claims.filter((claim) => claim.lie).length === 2), { type: 'approve' });
    expect(state.geese).toHaveLength(1);
    expect(events.find((event) => event.type === 'gooseIn')?.missed.lies).toHaveLength(2);
  });

  it('10. lets the player press LGTM even with proof on the report', () => {
    expect(play(prove(bringLie(workday(3))), { type: 'approve' }).geese).toHaveLength(1);
  });
});

describe('closing time', () => {
  it('11. ends the day when the tray is empty', () => {
    const state = play(firstDay(), { type: 'approve' }, { type: 'approve' });
    expect(state.phase).toBe('work');
    expect(eventsOf(state, { type: 'approve' })).toEqual(['approved', 'bell', 'evening']);
  });

  it('11. ends the day when nothing left could be checked in the time left', () => {
    const state: State = { ...firstDay(), clock: DAY_END - 50 };
    const { state: late, events } = act(state, { type: 'check', claim: 0, tool: 'tub' });
    expect(events.map((event) => event.type)).toEqual(['slip', 'closing']);
    expect(late.closing).toBe('time');
    expect(canStillCheck(late)).toBe(false);
    expect(play(late, { type: 'approve' })).toMatchObject({ phase: 'evening', tally: { signedByChip: 2 } });
  });

  it('11. knows the difference between no time left and nothing left', () => {
    const slow = (job: Job) => job.claims.every((claim) => Object.keys(claim.checks).every((tool) => !['scale', 'tub', 'lens', 'test'].includes(tool)));
    const story = Array.from({ length: 200 }, (_, seed) => workday(8, 0, `slow${seed}`)).find((day) => day.pile.some(slow));
    if (!story) throw new Error('Every report has something quick in it');
    const state = bring(story, slow);
    const late: State = { ...state, tray: state.tray.slice(0, 1), clock: state.end - 35 };
    expect([canStillCheck(late), hasUnchecked(late)]).toEqual([false, true]);
    const job = desk(late);
    const checked = slots.reduce((now, slot) => toolIds.filter((tool) => fits(job, slot, tool)).reduce((then, tool) => play({ ...then, clock: 0 }, { type: 'check', claim: slot, tool }), now), late);
    expect([canStillCheck(checked), hasUnchecked(checked)]).toEqual([false, false]);
  });

  it('11. ends the day when the player goes home', () => {
    const state = play(firstDay(), { type: 'goHome' });
    expect(state).toMatchObject({ closing: 'door', phase: 'work' });
    expect(act(state, { type: 'check', claim: 0, tool: 'tub' }).events).toEqual([]);
    expect(play(state, { type: 'approve' }).phase).toBe('evening');
  });

  it('12. lets the player stamp the report on the desk first', () => {
    const state = play(firstDay(), { type: 'goHome' });
    expect(desk(state)).toBe(state.pile[0]);
    expect(play(state, { type: 'approve' }).pile.map((job) => job.fate)).toEqual(['approved', 'chip', 'chip']);
  });

  it('12. with no time left, Send back only works with proof', () => {
    const late: State = { ...bringLie(firstDay()), closing: 'time' };
    const { state: refused, events } = act(late, { type: 'sendBack' });
    expect(events).toEqual([expect.objectContaining({ type: 'noProof', stays: true })]);
    expect(refused.tray).toEqual(late.tray);
    const proven: State = { ...prove(bringLie(firstDay())), closing: 'time' };
    expect(play(proven, { type: 'sendBack' })).toMatchObject({ phase: 'evening', tally: { caught: 1 } });
  });

  it('13. rings the bell, and Chip signs everything left. Each lie in there is a goose', () => {
    const state = play(bringHonest(workday(5)), { type: 'goHome' });
    const waiting = state.tray.slice(1).map((index) => state.pile[index]);
    const { state: evening, events } = act(state, { type: 'approve' });
    expect(events.filter((event) => event.type === 'chipSigns')).toHaveLength(waiting.length);
    expect(evening.tally).toMatchObject({ signedByChip: waiting.length, arrived: 3, letIn: 0 });
    expect(evening.tally.missed.every((missed) => missed.by === 'chip')).toBe(true);
  });
});

describe('geese', () => {
  it('14. take over at ten, and then the week starts again on Monday', () => {
    const monday = workday(6, 2);
    const signed = finishDay(monday, { catching: false });
    let state: State = { ...play(signed, { type: 'next' }, { type: 'pickItem', id: 'notebook' }, { type: 'next' }) };
    state = bringLie({ ...state, geese: flock(TAKEOVER - 1) });
    const { state: lost, events } = act(state, { type: 'approve' });
    expect(events.map((event) => event.type)).toEqual(['approved', 'gooseIn', 'takeover']);
    expect(lost).toMatchObject({ phase: 'takeover', ending: 'takeover' });

    const again = play(lost, { type: 'next' });
    expect(again).toMatchObject({ phase: 'morning', day: 6, restarts: 1, items: [], geese: monday.geese });
    expect(again.pile.map((job) => job.claims)).toEqual(dealStory('test.1')[5]?.map((report) => report.claims));
  });

  it('14. can also take over while Chip is signing', () => {
    const state: State = { ...play(bringHonest(workday(5)), { type: 'goHome' }), geese: flock(9) };
    expect(eventsOf(state, { type: 'approve' }).at(-1)).toBe('takeover');
    expect(play(state, { type: 'approve' }).geese).toHaveLength(TAKEOVER);
  });

  it('15. sit on one tool for every two geese, up to three, from day 4', () => {
    const seats = (day: number, geese: number) => Object.keys(jump('sit', day, geese).sitting).length;
    expect([seats(3, 6), seats(4, 1), seats(4, 2), seats(4, 5), seats(4, 6), seats(4, 9)]).toEqual([0, 0, 1, 2, 3, 3]);
  });

  it('15. only sit on tools that are there', () => {
    for (let seed = 0; seed < 50; seed++) {
      for (const tool of Object.keys(jump(`${seed}`, 4, 9).sitting)) expect(['scale', 'tub', 'phone', 'lens']).toContain(tool);
    }
  });

  it('15. block the tool until they are moved, which takes 20 minutes and lasts all day', () => {
    const ready = bring({ ...workday(4), sitting: { tub: 1 } }, (job) => slots.some((slot) => fits(job, slot, 'tub')));
    const slot = slots.find((index) => fits(desk(ready), index, 'tub')) ?? 0;
    expect(act(ready, { type: 'check', claim: slot, tool: 'tub' }).events).toEqual([]);
    const moved = play(ready, { type: 'moveGoose', tool: 'tub' });
    expect(moved.clock - ready.clock).toBe(SHOO_MINUTES);
    expect(play(moved, { type: 'check', claim: slot, tool: 'tub' }).clock - moved.clock).toBe(tools.tub.minutes);
    expect(play(moved, { type: 'approve' }).sitting).toEqual({});
  });

  it('15. can be moved before the day starts', () => {
    const morning: State = { ...jump('early', 4, 2), sitting: { tub: 1 } };
    const { state: moved, events } = act(morning, { type: 'moveGoose', tool: 'tub' });
    expect(events).toEqual([{ type: 'gooseMoved', tool: 'tub', goose: 1 }]);
    expect(moved).toMatchObject({ phase: 'morning', sitting: {}, clock: morning.clock + SHOO_MINUTES });
    expect(play(moved, { type: 'next' })).toMatchObject({ phase: 'work', sitting: {}, clock: morning.clock + SHOO_MINUTES });
  });

  it('16. go home, one at a time, after a day with no new ones', () => {
    const state = finishDay({ ...workday(4), geese: flock(3), sitting: {} }, { catching: true });
    expect(state.geese).toHaveLength(2);
    expect(state.tally).toMatchObject({ arrived: 0, wentHome: 1 });
    const bad = finishDay({ ...workday(4), geese: flock(3), sitting: {} }, { catching: false });
    expect(bad.geese).toHaveLength(3 + bad.tally.arrived);
  });

  it('17. leave for the weekend, half of them, after days 5 and 10', () => {
    for (const day of [5, 10]) {
      // One goes home for the quiet day, which leaves 7. Then 3 of the 7 stay.
      const state = finishDay({ ...workday(day), geese: flock(8), sitting: {} }, { catching: true });
      expect(state.geese).toHaveLength(3);
      expect(state.tally.weekend).toBe(4);
    }
    expect(finishDay({ ...workday(6), geese: flock(8), sitting: {} }, { catching: true }).geese).toHaveLength(7);
  });
});

describe('the first day', () => {
  it('has Susan first, then Todd with the first lie', () => {
    const state = start('story', 'anything');
    expect(state.pile.map((job) => [job.worker, lied(job)])).toEqual([['susan', false], ['todd', true], ['todd', false]]);
    expect(state.pile[1]?.claims[0]).toMatchObject({ id: 'packed', lie: true });
  });
});
