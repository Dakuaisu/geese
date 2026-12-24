import { toolIds, type Kind, type ToolId } from '../../src/engine/content';
import { act, jump, lied, onDesk, start, type Action, type GameEvent, type Goose, type Job, type Slot, type State } from '../../src/engine';

export const slots: readonly Slot[] = [0, 1, 2];

/** Plays several actions in a row. */
export const play = (state: State, ...actions: readonly Action[]): State => actions.reduce((now, action) => act(now, action).state, state);

export const eventsOf = (state: State, action: Action): readonly GameEvent['type'][] => act(state, action).events.map((event) => event.type);

/** A story that has got past the morning message and is ready to work. */
export const workday = (day: number, geese = 0, seed = 'test'): State => play(jump(seed, day, geese), { type: 'next' });

export const firstDay = (seed = 'test'): State => play(start('story', seed), { type: 'next' });

export const desk = (state: State): Job => {
  const job = onDesk(state);
  if (!job) throw new Error('There is nothing on the desk');
  return job;
};

export const flock = (count: number, kind: Kind = 'count'): readonly Goose[] => Array.from({ length: count }, (_, i) => ({ id: 100 + i, kind }));

/** Puts the first report that passes the test on the desk, wherever it was in the tray. */
export function bring(state: State, wanted: (job: Job) => boolean): State {
  const found = state.tray.find((index) => {
    const job = state.pile[index];
    return job !== undefined && wanted(job);
  });
  if (found === undefined) throw new Error('No such report today');
  return { ...state, tray: [found, ...state.tray.filter((index) => index !== found)] };
}
export const bringLie = (state: State) => bring(state, lied);
export const bringHonest = (state: State) => bring(state, (job) => !lied(job));

/** A way to check a claim that gives a trustworthy answer. */
export function honestTool(job: Job, slot: Slot): ToolId {
  const tool = toolIds.find((id) => job.claims[slot]?.checks[id] && !job.claims[slot]?.checks[id]?.answeredBy);
  if (!tool) throw new Error('Nothing can check this claim');
  return tool;
}
export const lieSlot = (job: Job): Slot => {
  const slot = slots.find((index) => job.claims[index]?.lie);
  if (slot === undefined) throw new Error('This report is honest');
  return slot;
};

/** Finds the lie in the report on the desk, with nothing in the way. */
export function prove(state: State): State {
  const job = desk(state);
  const slot = lieSlot(job);
  return play({ ...state, sitting: {} }, { type: 'check', claim: slot, tool: honestTool(job, slot) });
}

/** Signs or catches everything until the day is over. */
export function finishDay(state: State, { catching }: { readonly catching: boolean }): State {
  let now = state;
  while (now.phase === 'work') {
    const job = desk(now);
    if (catching && lied(job)) now = play(prove({ ...now, clock: 0 }), { type: 'sendBack' });
    else now = play({ ...now, clock: catching ? 0 : now.clock }, { type: 'approve' });
  }
  return now;
}
