// What's on the screen right now. The engine's state is always finished; this catches up with it, one beat at a time.
import type { Kind, ToolId } from '../engine/content';
import type { Missed, Slot, State } from '../engine';
import type { SoundId } from '../sound/recipes';

/** What the player has tapped but not used yet. */
export type Pick = { readonly claim: Slot | null; readonly tool: ToolId | null };
export const nothingPicked: Pick = { claim: null, tool: null };

export type Toy = { readonly claim: Slot; readonly tool: ToolId; readonly playing: boolean; /** On its way back to the shelf. */ readonly closing?: true };

export type Stage = {
  /** The state the player can see. */
  readonly shown: State;
  readonly chair: 'empty' | 'arriving' | 'here' | 'leaving';
  readonly paper: 'none' | 'landing' | 'here' | 'leaving';
  readonly stamp: 'lgtm' | 'back' | null;
  readonly says: string | null;
  readonly door: 'shut' | 'open' | 'chained';
  /** A goose trying to get past the door chain. */
  readonly visitor: Kind | null;
  /** A goose that was caught, behind the chair and then on its way out. */
  readonly caught: { readonly kind: Kind; readonly leaving: boolean } | null;
  readonly honk: string | null;
  /** What was missed. Stays until the player has read it. */
  readonly missed: Missed | null;
  /** The slip that's coming out of the printer. */
  readonly printing: string | null;
  readonly chip: { readonly signed: number; readonly of: number } | null;
  readonly storeroom: 'shut' | 'open';
  /** Which of Susan's lines she's saying, when she comes out. */
  readonly susanSays: number | null;
  readonly susanHelps: boolean;
  readonly staring: boolean;
  /** Read out by screen readers. */
  readonly announce: string;
  readonly toy: Toy | null;
  readonly claim: Slot | null;
  readonly tool: ToolId | null;
};

export type Beat = {
  /** How long it takes. 'read' waits until the player says they've read it. */
  readonly ms: number | 'read';
  readonly change?: Partial<Stage> | ((stage: Stage) => Partial<Stage>);
  readonly sound?: SoundId;
  /** How loud it is, compared to usual. */
  readonly share?: number;
  /** It's there to be read, so less motion doesn't make it any shorter. */
  readonly unhurried?: true;
};

export const slipKey = (report: number, claim: Slot, tool: ToolId) => `${report}:${claim}:${tool}`;

/** Everything settled, with nothing moving. This is what a reload shows. */
export function atRest(state: State, { claim, tool }: Pick = nothingPicked): Stage {
  const working = (state.phase === 'work' || state.phase === 'last') && state.tray.length > 0;
  return {
    shown: state,
    chair: working ? 'here' : 'empty',
    paper: working ? 'here' : 'none',
    stamp: null, says: state.says, door: 'shut', visitor: null, caught: null, honk: null, missed: null, printing: null,
    chip: null, storeroom: 'shut', susanSays: null, susanHelps: false, staring: false, announce: '',
    toy: null, claim: working ? claim : null, tool: working ? tool : null,
  };
}
