// What's seen and heard, and for how long. Nobody should have to hurry to read a line.
import { describe, expect, it } from 'vitest';
import { lines, noProof, workerIds } from '../../src/engine/content';
import { act, type GameEvent } from '../../src/engine';
import { beats } from '../../src/play/beats';
import { sayingMs } from '../../src/play/speech';
import { atRest, type Beat, type Stage } from '../../src/play/stage';
import { bringHonest, play, workday } from './helpers';

const after = (stage: Stage, { change }: Beat): Stage => ({ ...stage, ...(typeof change === 'function' ? change(stage) : change) });
/** Every beat, with what's on screen while it lasts. */
function playBack(events: readonly GameEvent[], calm = false) {
  let stage = atRest(workday(3));
  return beats(events, stage.shown, { calm }).map((beat) => {
    stage = after(stage, beat);
    return { beat, stage };
  });
}

describe.each([false, true])('with less motion: %s', (calm) => {
  const staysUp = (event: GameEvent, says: string) =>
    playBack([event], calm).filter(({ stage }) => stage.says === says && stage.chair === 'here').reduce((ms, { beat }) => ms + (typeof beat.ms === 'number' ? beat.ms : 0), 0);

  it('a worker is heard out before they leave', () => {
    for (const says of workerIds.flatMap((id) => lines[id].approved)) expect(staysUp({ type: 'approved', report: 0, says }, says), says).toBeGreaterThanOrEqual(sayingMs(says) + 400);
    for (const says of [...noProof, ...(lines.susan.sentBack ?? [])]) expect(staysUp({ type: 'noProof', report: 0, says, stays: false }, says), says).toBeGreaterThanOrEqual(sayingMs(says) + 400);
  });
});

it('the same line said twice is said twice', () => {
  const says = 'You’re absolutely right! Here it is again.';
  const twice = playBack([{ type: 'noProof', report: 0, says, stays: true }, { type: 'noProof', report: 0, says, stays: true }]).map(({ stage }) => stage.says);
  expect(twice.join().split(says)).toHaveLength(3);
  expect(twice).toContain(null);
});

it('geese that Chip lets in come through an open door, honking', () => {
  const closing = play(bringHonest(workday(5)), { type: 'goHome' });
  const { state, events } = act(closing, { type: 'approve' });
  const let_in = events.filter((event) => event.type === 'chipSigns' && event.goose).length;
  expect(let_in).toBeGreaterThan(1);
  const seen = beats(events, state, { calm: false }).reduce<{ stage: Stage; doors: string[]; honks: number }>(({ stage, doors, honks }, beat) => {
    const next = after(stage, beat);
    return { stage: next, doors: next.shown.geese.length > stage.shown.geese.length ? [...doors, next.door] : doors, honks: honks + Number(beat.sound === 'honk') };
  }, { stage: atRest(closing), doors: [], honks: 0 });
  expect(seen.doors).toEqual(Array.from({ length: let_in }, () => 'open'));
  expect(seen.honks).toBe(let_in);
  expect(seen.stage.door).toBe('shut');
});
