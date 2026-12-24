// Turns what happened into what's seen and heard, and when.
import { storeroom, workers } from '../engine/content';
import { assertNever, type GameEvent, type Goose, type Job, type State } from '../engine';
import type { SoundId } from '../sound/recipes';
import { atRest, slipKey, type Beat, type Stage } from './stage';

export type Tempo = { readonly calm: boolean };

const nameOf = (job: Job) => (job.worker === 'chip' ? 'Chip' : workers[job.worker].name);
const voice = (job: Job): SoundId => `speech-${job.worker}`;
const show = (stage: Stage, change: Partial<State>): Partial<Stage> => ({ shown: { ...stage.shown, ...change } });
const letIn = (stage: Stage, goose: Goose, day: number) => show(stage, { geese: [...stage.shown.geese, goose], lastGoose: day });

const press = (stamp: 'lgtm' | 'back'): Beat => ({ ms: 350, change: { stamp, claim: null, tool: null }, sound: 'stamp' });
const rollOut: readonly Beat[] = [
  { ms: 420, change: { chair: 'leaving', paper: 'leaving' }, sound: 'chair' },
  { ms: 0, change: { chair: 'empty', paper: 'none', says: null, stamp: null, caught: null, door: 'shut' } },
];

function beatsFor(event: GameEvent, after: State, signing: number): readonly Beat[] {
  switch (event.type) {
    case 'arrive': {
      const job = after.pile[event.report];
      if (!job) return [];
      return [
        { ms: 500, change: { ...atRest(after), says: null, chair: 'arriving', paper: 'landing' }, sound: 'chair' },
        { ms: 0, change: { chair: 'here', paper: 'here', says: event.says, announce: `Report from ${nameOf(job)}. ${event.says}` }, sound: voice(job) },
      ];
    }
    case 'slip': {
      const { report, slip } = event;
      const who = slip.answeredBy ? 'Answered by Brenda (Preview). ' : '';
      return [
        { ms: 560, sound: 'slip', change: (stage) => ({
          ...show(stage, { clock: after.clock, pile: after.pile }),
          toy: null, claim: slip.claim, tool: null, printing: slipKey(report, slip.claim, slip.tool), announce: who + slip.text,
        }) },
        { ms: 0, change: { printing: null } },
      ];
    }
    case 'gooseMoved': return [{ ms: 400, sound: 'honk', change: (stage) => show(stage, { sitting: after.sitting, clock: after.clock, breadUsed: after.breadUsed }) }];
    case 'approved': {
      const job = after.pile[event.report];
      return [press('lgtm'), { ms: 700, change: { says: event.says }, ...(job && { sound: voice(job) }) }, ...rollOut];
    }
    case 'caught': return [
      press('back'),
      { ms: 750, sound: 'honk', change: { caught: { kind: event.kinds[0] ?? 'count', leaving: false }, says: event.says, announce: `Caught. ${event.says}` } },
      { ms: 1300, sound: 'door', change: (stage) => ({ caught: stage.caught && { ...stage.caught, leaving: true }, door: 'open' }) },
      ...rollOut,
    ];
    case 'noProof': return event.stays
      ? [press('back'), { ms: 0, change: { stamp: null, says: event.says, announce: event.says } }]
      : [press('back'), { ms: 1200, change: { says: event.says, announce: event.says } }, ...rollOut];
    case 'gooseIn': return [
      { ms: 1200 },
      { ms: 250, change: { door: 'open' }, sound: 'door' },
      { ms: 2400, change: (stage) => letIn(stage, event.goose, after.day) },
      { ms: 500, change: { honk: event.honk, door: 'shut', announce: `A goose walks in. ${event.honk}` }, sound: 'honk' },
      { ms: 'read', change: { missed: event.missed }, sound: 'slip' },
      { ms: 0, change: { missed: null, honk: null } },
    ];
    case 'gooseStopped': return [
      { ms: 1200 },
      { ms: 1100, change: { door: 'chained' }, sound: 'door' },
      { ms: 'read', change: { missed: event.missed, announce: 'A goose tries the door. The chain holds.' }, sound: 'honk' },
      { ms: 0, change: { missed: null, door: 'shut' } },
    ];
    case 'closing': return [{ ms: 0, change: (stage) => show(stage, { closing: event.why }) }];
    case 'bell': return [
      { ms: 900, sound: 'bell', change: { chair: 'empty', paper: 'none', says: null, announce: 'The closing bell rings.' } },
      ...(signing > 0 ? [{ ms: 500, change: { chip: { signed: 0, of: signing } } }] : []),
    ];
    case 'chipSigns': return [{ ms: 350, sound: 'stamp', change: (stage) => ({
      ...show(stage, { tray: stage.shown.tray.slice(1), ...(event.goose && { geese: [...stage.shown.geese, event.goose], lastGoose: after.day }) }),
      chip: { signed: (stage.chip?.signed ?? 0) + 1, of: signing },
    }) }];
    case 'gooseLeaves': return [];
    case 'evening': case 'done': return [...(signing > 0 ? [{ ms: 900 }] : []), { ms: 0, change: atRest(after) }];
    case 'offer': return [{ ms: 0, change: atRest(after) }];
    case 'morning': return [{ ms: 0, change: atRest(after) }];
    case 'susanFreed': return [
      { ms: 500, sound: 'door', change: (stage) => ({ storeroom: 'open', ...show(stage, { clock: after.clock }) }) },
      ...storeroom.susan.map((line, i): Beat => ({ ms: 'read', change: { susanSays: i, announce: line }, sound: 'speech-susan' })),
      { ms: 0, change: (stage) => ({ susanSays: null, storeroom: 'shut', ...show(stage, { susanFreed: true }) }) },
    ];
    case 'lastReport': return [
      { ms: 0, change: { ...atRest(after), chair: 'empty', paper: 'none' } },
      ...(event.susanHelps ? [{ ms: 'read', change: { susanHelps: true }, sound: 'chair' } as const] : []),
      { ms: 900, change: { susanHelps: false, chair: 'arriving', paper: 'landing', announce: 'Chip comes down from the ceiling with a report about you.' }, sound: 'speech-chip' },
      { ms: 0, change: { chair: 'here', paper: 'here' } },
    ];
    case 'takeover': return [{ ms: 1900, change: { staring: true, announce: 'Ten geese. They all turn to look at you.' }, sound: 'honk' }, { ms: 0, change: atRest(after) }];
    case 'ending': return [
      ...(event.ending === 'left' ? [{ ms: 400, change: { door: 'open' }, sound: 'door' } as const] : [press(event.ending === 'keep' ? 'back' : 'lgtm'), { ms: 500 }]),
      { ms: 0, change: atRest(after) },
    ];
    default: return assertNever(event);
  }
}

// With less motion, things fade. The pauses that only make room for movement get shorter.
const calmer = (beat: Beat): Beat => (typeof beat.ms === 'number' && beat.ms > 400 ? { ...beat, ms: 400 } : beat);

export function beats(events: readonly GameEvent[], after: State, { calm }: Tempo): readonly Beat[] {
  const signing = events.filter((event) => event.type === 'chipSigns').length;
  const all = events.flatMap((event) => beatsFor(event, after, signing));
  return calm ? all.map(calmer) : all;
}
