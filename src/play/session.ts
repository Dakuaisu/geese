// One game being played: the engine's state, and the screen that follows it.
import { act, fits, isBlocked, minutesLeft, onDesk, price, type Action, type GameEvent, type Slot, type State } from '../engine';
import type { ToolId } from '../engine/content';
import { playSound } from '../sound/player';
import { beats, type Tempo } from './beats';
import { atRest, nothingPicked, type Beat, type Pick, type Stage } from './stage';

export type Session = ReturnType<typeof createSession>;
type Options = {
  /** Called after every action, with the finished state. */
  readonly keep: (state: State, events: readonly GameEvent[]) => void;
  /** Called when the player picks something, so a reload can pick it again. */
  readonly keepPick: (pick: Pick) => void;
  readonly picked: Pick;
  readonly tempo: () => Tempo & { readonly quickTools: boolean };
};

/** The slip prints within two seconds of the player's action, so no toy gets longer than this. Most are done sooner, and say so. */
const TOY_MS = 1850;
const CALM_TOY_MS = 900;
const CLOSE_MS = 130;

export function createSession(first: State, { keep, keepPick, picked, tempo }: Options) {
  let state = first;
  let stage = atRest(first, picked);
  let queue: Beat[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  let status: 'idle' | 'playing' | 'reading' = 'idle';
  /** True when a tap landed while the last report was still leaving. Stops a double tap from stamping the next one unseen. */
  let tapIsSpent = false;
  const listeners = new Set<() => void>();

  const show = (next: Stage) => {
    stage = next;
    for (const listener of listeners) listener();
  };
  const set = (change: Partial<Stage>) => show({ ...stage, ...change });
  const pick = (next: Pick) => {
    set({ ...next, toy: null });
    keepPick(next);
  };
  const after = (now: Stage, { change }: Beat): Stage => ({ ...now, ...(typeof change === 'function' ? change(now) : change) });

  function step() {
    const beat = queue.shift();
    if (!beat) {
      status = 'idle';
      return;
    }
    if (beat.sound) playSound(beat.sound, beat.share);
    show(after(stage, beat));
    if (beat.ms === 'read') {
      status = 'reading';
      return;
    }
    status = 'playing';
    if (beat.ms === 0) step();
    else timer = setTimeout(step, beat.ms);
  }

  /** Jumps to the end of whatever is moving, but not past something the player has to read. True if anything was moving. */
  function skip(): boolean {
    if (status !== 'playing') return false;
    clearTimeout(timer);
    status = 'idle';
    let now = stage;
    while (queue.length > 0 && status === 'idle') {
      const beat = queue.shift();
      if (!beat) break;
      now = after(now, beat);
      if (beat.ms === 'read') status = 'reading';
    }
    show(now);
    return true;
  }

  function perform(action: Action, lead: readonly Beat[] = []): boolean {
    skip();
    if (status === 'reading') return false;
    const outcome = act(state, action);
    if (outcome.state === state) return false;
    state = outcome.state;
    keep(state, outcome.events);
    if (action.type === 'approve' || action.type === 'sendBack') keepPick(nothingPicked);
    queue = [...lead, ...beats(outcome.events, state, tempo())];
    step();
    return true;
  }

  const canUse = (tool: ToolId) => !isBlocked(state, tool) && price(state, tool) <= minutesLeft(state);

  /** Gets the tool out, ready to play with. Nothing is spent until the player does something with it. */
  function takeOut(claim: Slot, tool: ToolId) {
    if (!canUse(tool)) return;
    keepPick({ claim, tool: null });
    if (tempo().quickTools) perform({ type: 'check', claim, tool });
    else set({ claim, tool, toy: { claim, tool, playing: false } });
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    stage: () => stage,
    state: () => state,
    perform,

    /** Every tap and key comes through here first. It counts straight away, and skips whatever is moving. True if anything was. */
    press(): boolean {
      tapIsSpent = status === 'playing' && (stage.stamp !== null || stage.paper === 'none' || stage.paper === 'leaving');
      return skip();
    },
    release() {
      tapIsSpent = false;
    },
    stamp(action: 'approve' | 'sendBack') {
      if (!tapIsSpent) perform({ type: action });
    },
    haveRead() {
      if (status === 'reading') step();
    },

    pickClaim(claim: Slot) {
      const job = onDesk(state);
      if (!job) return;
      if (stage.tool && stage.claim === null && fits(job, claim, stage.tool)) takeOut(claim, stage.tool);
      else pick({ claim: stage.claim === claim ? null : claim, tool: null });
    },
    pickTool(tool: ToolId) {
      const job = onDesk(state);
      if (!job) return;
      if (stage.claim !== null && fits(job, stage.claim, tool)) takeOut(stage.claim, tool);
      else pick({ claim: null, tool: stage.tool === tool ? null : tool });
    },
    putBack() {
      const { toy } = stage;
      if (!toy || toy.playing || toy.closing) return;
      if (tempo().calm) {
        set({ toy: null, tool: null });
        return;
      }
      queue = [{ ms: CLOSE_MS, change: { toy: { ...toy, closing: true } } }, { ms: 0, change: { toy: null, tool: null } }];
      step();
    },
    /** The player has done something with the toy, so the clock moves. */
    playToy() {
      const { toy } = stage;
      if (!toy || toy.playing || toy.closing) return;
      const { calm, quickTools } = tempo();
      const played = { ...toy, playing: true };
      perform({ type: 'check', claim: toy.claim, tool: toy.tool }, quickTools ? [] : [
        { ms: calm ? CALM_TOY_MS : TOY_MS, change: ({ shown }) => ({ toy: played, shown: { ...shown, clock: state.clock } }) },
        ...(calm ? [] : [{ ms: CLOSE_MS, change: { toy: { ...played, closing: true as const } } }]),
      ]);
    },
    /** The toy has shown everything it had to, so it can be put away now. */
    finishToy() {
      if (status !== 'playing' || !stage.toy?.playing || stage.toy.closing) return;
      clearTimeout(timer);
      step();
    },
    stare(staring: boolean) {
      if (stage.staring !== staring && status !== 'playing') set({ staring });
    },
  };
}
