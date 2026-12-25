// content/ is plain JavaScript so the checker runs in Node. This file is the one place it gets types.
import * as deal from '../../content/deal.mjs';
import * as game from '../../content/game.mjs';
import * as words from '../../content/words.mjs';

export const kinds = ['count', 'quality', 'people', 'boast', 'money', 'source', 'place', 'code'] as const;
export const itemIds = ['kettle', 'bread', 'speeddial', 'notebook', 'doorbell', 'fastcamera', 'lamp', 'whistle'] as const;

export type Kind = (typeof kinds)[number];
export type ItemId = (typeof itemIds)[number];
export type ToolId = keyof typeof game.tools;
export type WorkerId = keyof typeof game.workers;

export type Result = { readonly text: string; readonly answeredBy?: 'brenda' | undefined };
export type Claim = {
  readonly id: string;
  readonly kind: Kind;
  readonly say: string;
  readonly lie: boolean;
  readonly sticker: boolean;
  readonly checks: Readonly<Partial<Record<ToolId, Result>>>;
};
export type Report = { readonly worker: WorkerId; readonly job: string; readonly claims: readonly Claim[] };

type Tool = { readonly name: string; readonly minutes: number; readonly from: number };
type Worker = {
  readonly name: string;
  readonly short: string;
  readonly from: number;
  readonly until?: number;
  readonly lies: number;
  readonly habit: Kind;
};
type DayPlan = {
  readonly day: number;
  readonly reports: number;
  readonly lies: number;
  readonly end?: number;
  readonly storeroom?: boolean;
  readonly last?: boolean;
};
export type Item = { readonly id: ItemId; readonly after: number; readonly name: string; readonly text: string };
type Lines = {
  readonly arrive: readonly string[];
  readonly approved: readonly string[];
  readonly caught?: readonly string[];
  readonly sentBack?: readonly string[];
};
export type GuidePage = {
  readonly kind: Kind;
  readonly name: string;
  readonly hat: string;
  readonly text: string;
  readonly wild: string;
  readonly source: string | null;
};
export type PlayerRecord = { readonly letIn: number; readonly averageMinutes: number };
type LastClaim = { readonly say: string; readonly lie: boolean; readonly tool: ToolId; readonly result: string };

export type Random = {
  int(from: number, to: number): number;
  shuffle<T>(list: readonly T[]): T[];
  chance(p: number): boolean;
  pick<T>(list: readonly T[]): T;
};

export const { DAY_START, DAY_END, TAKEOVER, SHOO_MINUTES } = game;
export const weekendAfter: readonly number[] = game.WEEKEND;
export const tools: Readonly<Record<ToolId, Tool>> = game.tools;
export const toolIds = Object.keys(game.tools) as readonly ToolId[];
export const workers = game.workers as Readonly<Record<WorkerId, Worker>>;
export const workerIds = Object.keys(game.workers) as readonly WorkerId[];
export const claims = game.claims as readonly { readonly id: string; readonly kind: Kind }[];
export const days = game.days as readonly DayPlan[];
export const daily = game.daily;
export const items = game.items as readonly Item[];
export const rulesOn: (day: number) => Readonly<Record<'geeseSit' | 'stickers' | 'twoLies' | 'brendaPhone', boolean>> = game.rulesOn;

export const VERSION: number = deal.VERSION;
export const random: (seed: string) => Random = deal.random;
export const dealStory: (seed: string) => readonly (readonly Report[])[] = deal.dealStory;
export const dealDaily: (shift: number) => readonly Report[] = deal.dealDaily;
export const dealOvertime: (shift: number, seed: string) => readonly Report[] = deal.dealOvertime;
export type FriendDeal = {
  readonly worker: WorkerId;
  readonly claimIds: readonly string[];
  readonly lie: string;
  readonly seed: string | number;
};
export const dealFriend: (friend: FriendDeal) => Report = deal.dealFriend;

export const intro: readonly string[] = words.intro;
export const mornings: readonly { readonly chip: string; readonly card: string }[] = words.mornings;
export const lines: Readonly<Record<WorkerId, Lines>> = words.lines;
export const noProof: readonly string[] = words.noProof;
export const goose: {
  readonly arrives: readonly string[];
  why(worker: string, claim: string, result: string): string;
} = words.goose;
export const signOff: Readonly<Record<'clean' | 'geese' | 'many', readonly string[]>> = words.signOff;
export const susanLeaves: readonly string[] = words.susanLeaves;
export const storeroom: { readonly ask: string; readonly susan: readonly string[] } = words.storeroom;
export const lastReport: {
  readonly job: string;
  readonly minutes: number;
  readonly checkMinutes: number;
  readonly noProof: string;
  readonly susanHelps: string;
  claims(record: PlayerRecord): readonly LastClaim[];
} = words.lastReport as typeof words.lastReport & { claims(record: PlayerRecord): readonly LastClaim[] };
type EndingWords = { readonly title: string | ((clock: number) => string); readonly text: readonly string[] };
export const endings: Readonly<Record<'keep' | 'replaced' | 'left' | 'takeover', EndingWords>> = words.endings;
/** What the yellow sign says. Going home says what time it was. */
export function endingTitle(ending: keyof typeof endings, clock: number): string {
  const { title } = endings[ending];
  return typeof title === 'string' ? title : title(clock);
}
export const guide = words.guide as readonly GuidePage[];
