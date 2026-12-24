// Players made of code. They use the real engine, the same way the screen does.
import { SHOO_MINUTES, random, toolIds, workers, type Random, type ToolId } from '../../src/engine/content';
import { act, fits, isBlocked, minutesLeft, movePrice, offer, onDesk, price, start, type Action, type Slot, type State } from '../../src/engine';
import { slots } from './helpers';

export type Player = {
  readonly maxChecks: number;
  /** Looks at the claim about the worker's habit first, and trusts Susan. */
  readonly learns: boolean;
  /** How often a slip that proves a lie is read as fine. */
  readonly misreads: number;
};
export const newPlayer: Player = { maxChecks: 3, learns: false, misreads: 0.15 };
export const goodPlayer: Player = { maxChecks: 3, learns: true, misreads: 0.05 };
export const signsEverything: Player = { maxChecks: 0, learns: false, misreads: 0 };

const moveOn = (state: State, r: Random): Action =>
  state.phase === 'item' ? { type: 'pickItem', id: r.pick(offer(state)).id } : { type: 'next' };

const costOf = (state: State, tool: ToolId) => price(state, tool) + (isBlocked(state, tool) ? movePrice(state) : 0);

/** Checks the report on the desk, sharing the time left between the reports that are waiting, then stamps it. */
function stampOne(state: State, player: Player, r: Random): State {
  const job = onDesk(state);
  if (!job || job.worker === 'chip') return state;
  const { habit, lies } = workers[job.worker];
  let now = state;
  if (!(player.learns && lies === 0)) {
    const share = minutesLeft(state) / state.tray.length + SHOO_MINUTES;
    let spent = 0;
    let order = r.shuffle(slots);
    if (player.learns) order = order.sort((a, b) => Number(job.claims[b]?.kind === habit) - Number(job.claims[a]?.kind === habit));
    for (const slot of order.slice(0, player.maxChecks)) {
      const [tool] = toolIds
        .filter((id) => fits(job, slot, id) && !job.claims[slot]?.checks[id]?.answeredBy)
        .sort((a, b) => costOf(now, a) - costOf(now, b));
      if (!tool || costOf(now, tool) > minutesLeft(now) || spent + costOf(now, tool) > share) continue;
      spent += costOf(now, tool);
      if (isBlocked(now, tool)) now = act(now, { type: 'moveGoose', tool }).state;
      now = act(now, { type: 'check', claim: slot, tool }).state;
      if (job.claims[slot]?.lie && !r.chance(player.misreads)) return act(now, { type: 'sendBack' }).state;
    }
  }
  return act(now, { type: 'approve' }).state;
}

/** Plays until the last report, or until the player has given up. */
export function playStory(seed: string, player: Player, mostRestarts = 10): State {
  const r = random(`player:${seed}`);
  let state = start('story', seed);
  while (state.phase !== 'last' && state.restarts < mostRestarts) {
    const next = state.phase === 'work' ? stampOne(state, player, r) : act(state, moveOn(state, r)).state;
    if (next === state) throw new Error(`Stuck on day ${state.day} of story ${seed}, in ${state.phase}`);
    state = next;
  }
  return state;
}

export function playShift(shift: number, player: Player): State {
  const r = random(`shift:${shift}`);
  let state = start('daily', `${shift}`);
  while (state.phase === 'work') state = stampOne(state, player, r);
  return state;
}

export function playOvertime(seed: string, player: Player): number {
  const r = random(`overtime:${seed}`);
  let state = start('overtime', seed);
  while (state.phase !== 'takeover' && state.day < 60) state = state.phase === 'work' ? stampOne(state, player, r) : act(state, { type: 'next' }).state;
  return state.day - 1;
}

/** Presses anything, whether it makes sense or not. */
export function anything(r: Random): Action {
  const claim: Slot = r.pick(slots);
  const tool = r.pick(toolIds);
  const wild: readonly Action[] = [
    { type: 'check', claim, tool }, { type: 'check', claim, tool }, { type: 'check', claim, tool },
    { type: 'moveGoose', tool }, { type: 'approve' }, { type: 'sendBack' }, { type: 'openStoreroom' },
    { type: 'pickItem', id: r.pick(['kettle', 'bread', 'speeddial', 'notebook', 'doorbell', 'fastcamera', 'lamp', 'whistle']) },
    { type: 'next' },
  ];
  // Going home ends the game in the last report, so it's pressed less often.
  return r.chance(0.02) ? { type: 'goHome' } : r.pick(wild);
}
