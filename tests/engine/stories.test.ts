// Hundreds of whole stories, to find anything that gets stuck, and to see that the real engine is as hard as the checker says.
import { describe, expect, it } from 'vitest';
import { TAKEOVER, random } from '../../src/engine/content';
import { act, marks, start, type Action, type State } from '../../src/engine';
import { play } from './helpers';
import { anything, goodPlayer, newPlayer, playOvertime, playShift, playStory, signsEverything } from './players';

const share = <T>(list: readonly T[], test: (item: T) => boolean) => list.filter(test).length / list.length;
const seeds = (count: number) => Array.from({ length: count }, (_, i) => `bot${i}`);

describe('500 stories', () => {
  it('all reach an ending without getting stuck', () => {
    const last: readonly Action[] = [{ type: 'approve' }, { type: 'goHome' }, { type: 'sendBack' }];
    const endings = seeds(500).map((seed, i) => {
      const state = playStory(seed, goodPlayer, Infinity);
      const checked = play(state, { type: 'check', claim: 2, tool: 'camera' });
      return play(checked, last[i % 3] ?? { type: 'approve' }).ending;
    });
    expect(new Set(endings)).toEqual(new Set(['replaced', 'left', 'keep']));
    expect(share(endings, (ending) => ending === 'keep')).toBeCloseTo(1 / 3, 1);
  });

  it('survive someone pressing everything at random', () => {
    for (const seed of seeds(60)) {
      const r = random(`wild:${seed}`);
      let state = start('story', seed);
      for (let press = 0; press < 1500 && state.phase !== 'ending'; press++) {
        const before = JSON.stringify(state);
        const next = act(state, anything(r)).state;
        expect(JSON.stringify(state)).toBe(before);
        expect(next.clock).toBeLessThanOrEqual(next.end);
        expect(next.geese.length).toBeLessThanOrEqual(TAKEOVER);
        expect(new Set(next.tray).size).toBe(next.tray.length);
        expect(new Set(next.geese.map((goose) => goose.id)).size).toBe(next.geese.length);
        if (next.phase === 'work') expect(next.tray.length).toBeGreaterThan(0);
        state = next;
      }
    }
  });

  it('are the same every time for the same seed and actions', () => {
    for (const seed of seeds(20)) {
      const run = () => {
        const r = random(`again:${seed}`);
        let state: State = start('story', seed);
        const events: string[] = [];
        for (let press = 0; press < 400; press++) {
          const outcome = act(state, anything(r));
          state = outcome.state;
          events.push(JSON.stringify(outcome.events));
        }
        return { state, events };
      };
      expect(run()).toEqual(run());
    }
  });

  it('can be saved and loaded at any point', () => {
    const state = playStory('save', newPlayer, 1);
    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
  });
});

// The ranges are the ones in the design. The checker plays a simplified copy of the rules; this plays the real ones.
describe('difficulty', () => {
  it('nobody finishes by signing everything', () => {
    expect(share(seeds(100), (seed) => playStory(seed, signsEverything).phase === 'last')).toBe(0);
  });

  it('a player who never learns finishes between 60% and 85% of the time', () => {
    const finished = share(seeds(400), (seed) => playStory(seed, newPlayer).phase === 'last');
    expect(finished).toBeGreaterThanOrEqual(0.6);
    expect(finished).toBeLessThanOrEqual(0.85);
  });

  it('a player who learns the habits rarely has to restart', () => {
    const first = share(seeds(400), (seed) => playStory(seed, goodPlayer, 1).phase === 'last');
    expect(first).toBeGreaterThanOrEqual(0.9);
  });

  it('the same player keeps every goose out of Today’s shift 30% to 50% of the time', () => {
    const clean = share(Array.from({ length: 1000 }, (_, i) => i + 1), (shift) => !marks(playShift(shift, goodPlayer)).includes('goose'));
    expect(clean).toBeGreaterThanOrEqual(0.3);
    expect(clean).toBeLessThanOrEqual(0.5);
  });

  it('a good player lasts about 11 shifts of overtime', () => {
    const shifts = seeds(200).map((seed) => playOvertime(seed, goodPlayer));
    const mean = shifts.reduce((sum, count) => sum + count, 0) / shifts.length;
    expect(mean).toBeGreaterThan(9);
    expect(mean).toBeLessThan(13);
  });
});
