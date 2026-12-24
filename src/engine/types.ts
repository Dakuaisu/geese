import type { Claim, ItemId, Kind, ToolId, WorkerId } from './content';

export type Mode = 'story' | 'daily' | 'friend' | 'overtime';
export type Phase = 'morning' | 'work' | 'evening' | 'item' | 'last' | 'takeover' | 'ending' | 'done';
export type Ending = 'keep' | 'replaced' | 'left' | 'takeover';
export type Slot = 0 | 1 | 2;

export type Slip = {
  readonly claim: Slot;
  readonly tool: ToolId;
  readonly text: string;
  readonly answeredBy?: 'brenda' | undefined;
};

/** A report and everything that has happened to it. */
export type Job = {
  readonly worker: WorkerId | 'chip';
  readonly job: string;
  readonly claims: readonly Claim[];
  readonly slips: readonly Slip[];
  /** How many times it was sent back without proof. */
  readonly returns: number;
  readonly fate: 'approved' | 'caught' | 'chip' | null;
};

/** `kind` is the lie that let it in, so it's also the hat. */
export type Goose = { readonly id: number; readonly kind: Kind };

export type Lie = { readonly kind: Kind; readonly say: string; readonly truth: string };
export type Missed = {
  readonly worker: WorkerId | 'chip';
  readonly by: 'you' | 'chip';
  /** The door chain kept this goose out. */
  readonly stopped: boolean;
  readonly lies: readonly Lie[];
};

export type Tally = {
  readonly caught: number;
  readonly letIn: number;
  readonly signedByChip: number;
  /** Geese that got into the building today, whoever signed for them. */
  readonly arrived: number;
  readonly missed: readonly Missed[];
  readonly wentHome: number;
  readonly weekend: number;
};

export type State = {
  readonly mode: Mode;
  readonly seed: string;
  readonly restarts: number;
  readonly phase: Phase;
  /** The story day, the overtime shift or the number of today's shift. */
  readonly day: number;
  /** Minutes after midnight. */
  readonly clock: number;
  readonly end: number;
  /** Today's reports, in the order they were dealt. */
  readonly pile: readonly Job[];
  /** What's left to stamp, as indexes into `pile`. The first one is on the desk. */
  readonly tray: readonly number[];
  /** Why the report on the desk is the last one today, if it is. */
  readonly closing: 'time' | 'door' | null;
  readonly says: string | null;
  readonly geese: readonly Goose[];
  readonly nextGoose: number;
  readonly sitting: Readonly<Partial<Record<ToolId, number>>>;
  /** The day the last goose got in. Day 0 is the day before the player started. */
  readonly lastGoose: number;
  readonly items: readonly ItemId[];
  readonly breadUsed: boolean;
  readonly chainOn: boolean;
  /** What "Go back to Monday" goes back to. */
  readonly monday: {
    readonly geese: readonly Goose[];
    readonly items: readonly ItemId[];
    readonly chainOn: boolean;
    readonly lastGoose: number;
  };
  readonly gosling: boolean;
  readonly susanFreed: boolean;
  /** What the player really did, for the last report. */
  readonly record: { readonly letIn: number; readonly minutes: number; readonly stamped: number };
  readonly notebook: Readonly<Partial<Record<WorkerId, Readonly<Partial<Record<Kind, number>>>>>>;
  readonly tally: Tally;
  readonly ending: Ending | null;
  /** How often each set of lines has been used, so they come round in turn. */
  readonly said: Readonly<Record<string, number>>;
};

export type Action =
  | { readonly type: 'check'; readonly claim: Slot; readonly tool: ToolId }
  | { readonly type: 'moveGoose'; readonly tool: ToolId }
  | { readonly type: 'approve' }
  | { readonly type: 'sendBack' }
  | { readonly type: 'goHome' }
  | { readonly type: 'openStoreroom' }
  | { readonly type: 'pickItem'; readonly id: ItemId }
  | { readonly type: 'next' };

export type GameEvent =
  | { readonly type: 'arrive'; readonly report: number; readonly says: string }
  | { readonly type: 'slip'; readonly report: number; readonly slip: Slip }
  | { readonly type: 'gooseMoved'; readonly tool: ToolId; readonly goose: number }
  | { readonly type: 'approved'; readonly report: number; readonly says: string }
  | { readonly type: 'caught'; readonly report: number; readonly kinds: readonly Kind[]; readonly says: string }
  | { readonly type: 'noProof'; readonly report: number; readonly says: string; readonly stays: boolean }
  | { readonly type: 'gooseIn'; readonly goose: Goose; readonly missed: Missed; readonly honk: string }
  | { readonly type: 'gooseStopped'; readonly missed: Missed }
  | { readonly type: 'closing'; readonly why: 'time' | 'door' }
  | { readonly type: 'bell' }
  | { readonly type: 'chipSigns'; readonly report: number; readonly goose: Goose | null; readonly missed: Missed | null }
  | { readonly type: 'gooseLeaves'; readonly goose: Goose; readonly why: 'clean' | 'whistle' | 'weekend' }
  | { readonly type: 'evening' }
  | { readonly type: 'offer' }
  | { readonly type: 'morning'; readonly gosling: boolean }
  | { readonly type: 'susanFreed' }
  | { readonly type: 'lastReport'; readonly susanHelps: boolean }
  | { readonly type: 'takeover' }
  | { readonly type: 'ending'; readonly ending: Ending }
  | { readonly type: 'done' };

export type Outcome = { readonly state: State; readonly events: readonly GameEvent[] };

export function assertNever(value: never): never {
  throw new TypeError(`Unexpected value: ${JSON.stringify(value)}`);
}
