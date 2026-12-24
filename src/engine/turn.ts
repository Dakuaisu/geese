// One action being worked out. `state` is replaced, never edited, and `events` is what the screen plays back.
import { TAKEOVER, type Kind, type Result, type WorkerId } from './content';
import type { GameEvent, Goose, Job, Lie, Missed, State } from './types';

export type Turn = { state: State; readonly events: GameEvent[] };

export const set = (turn: Turn, change: Partial<State>) => {
  turn.state = { ...turn.state, ...change };
};

/** The next of a set of lines. They come round in turn, so nobody repeats themselves straight away. */
export function say(turn: Turn, about: string, lines: readonly string[]): string {
  const used = turn.state.said[about] ?? 0;
  set(turn, { said: { ...turn.state.said, [about]: used + 1 } });
  return lines[used % lines.length] ?? '';
}

export function spend(turn: Turn, minutes: number) {
  const { clock, record } = turn.state;
  set(turn, { clock: clock + minutes, record: { ...record, minutes: record.minutes + minutes } });
}

export function changeJob(turn: Turn, index: number, change: Partial<Job>) {
  set(turn, { pile: turn.state.pile.map((job, i) => (i === index ? { ...job, ...change } : job)) });
}

export function writeInNotebook(turn: Turn, worker: WorkerId | 'chip', kinds: readonly Kind[]) {
  if (worker === 'chip') return;
  const page = { ...turn.state.notebook[worker] };
  for (const kind of kinds) page[kind] = (page[kind] ?? 0) + 1;
  set(turn, { notebook: { ...turn.state.notebook, [worker]: page } });
}

/** What really happened, from a slip the player has seen if there is one. */
function truthAbout(job: Job, slot: number): string {
  const seen = job.slips.find((slip) => slip.claim === slot && !slip.answeredBy);
  const results: readonly Result[] = Object.values(job.claims[slot]?.checks ?? {});
  return (seen ?? results.find((result) => !result.answeredBy))?.text ?? '';
}

/** A lie was signed. One goose per report, even if it had two lies, and none at all if the door chain is on. */
export function letLieIn(turn: Turn, job: Job, by: 'you' | 'chip'): { goose: Goose | null; missed: Missed } {
  const { state } = turn;
  const lies: Lie[] = job.claims.flatMap((claim, slot) => (claim.lie ? [{ kind: claim.kind, say: claim.say, truth: truthAbout(job, slot) }] : []));
  const missed: Missed = { worker: job.worker, by, stopped: state.chainOn, lies };
  const tally = { ...state.tally, missed: [...state.tally.missed, missed] };
  writeInNotebook(turn, job.worker, lies.map((lie) => lie.kind));

  if (state.chainOn) {
    set(turn, { chainOn: false, tally });
    return { goose: null, missed };
  }
  const goose: Goose = { id: state.nextGoose, kind: lies[0]?.kind ?? 'count' };
  const byYou = by === 'you' ? 1 : 0;
  set(turn, {
    geese: [...state.geese, goose],
    nextGoose: state.nextGoose + 1,
    lastGoose: state.day,
    tally: { ...tally, arrived: tally.arrived + 1, letIn: tally.letIn + byYou },
    record: { ...state.record, letIn: state.record.letIn + byYou },
  });
  return { goose, missed };
}

/** Ten geese and they take over. */
export function takeover(turn: Turn): boolean {
  if (turn.state.geese.length < TAKEOVER) return false;
  set(turn, { phase: 'takeover', tray: [], says: null, ending: 'takeover' });
  turn.events.push({ type: 'takeover' });
  return true;
}
