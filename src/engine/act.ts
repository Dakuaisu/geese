// The rules, one action at a time. An action that isn't allowed changes nothing and returns the same state.
import { goose as gooseWords, lastReport, lines, noProof, type ItemId, type ToolId } from './content';
import { afterEvening, arrive, backToMonday, closeDay, openNextDay } from './day';
import {
  STOREROOM_MINUTES, canStillCheck, fits, isBlocked, lied, minutesLeft, movePrice, offer, onDesk, price, provenLies, storeroomKnocks,
} from './rules';
import { changeJob, letLieIn, say, set, spend, takeover, writeInNotebook, type Turn } from './turn';
import { assertNever, type Action, type Ending, type Outcome, type Slot, type State } from './types';

export function act(state: State, action: Action): Outcome {
  const turn: Turn = { state, events: [] };
  switch (action.type) {
    case 'check': check(turn, action.claim, action.tool); break;
    case 'moveGoose': moveGoose(turn, action.tool); break;
    case 'approve': approve(turn); break;
    case 'sendBack': sendBack(turn); break;
    case 'goHome': goHome(turn); break;
    case 'openStoreroom': openStoreroom(turn); break;
    case 'pickItem': pickItem(turn, action.id); break;
    case 'next': next(turn); break;
    default: assertNever(action);
  }
  return turn;
}

const atDesk = (state: State) => state.phase === 'work' || state.phase === 'last';

/** If nothing left could be checked in the time left, the report on the desk is the last one today. */
function watchTheClock(turn: Turn) {
  const { state } = turn;
  if (state.phase !== 'work' || state.closing || canStillCheck(state)) return;
  set(turn, { closing: 'time' });
  turn.events.push({ type: 'closing', why: 'time' });
}

function check(turn: Turn, claim: Slot, tool: ToolId) {
  const { state } = turn;
  const report = state.tray[0];
  const job = onDesk(state);
  const result = job?.claims[claim]?.checks[tool];
  if (report === undefined || !job || !result || !atDesk(state) || !fits(job, claim, tool)) return;
  if (isBlocked(state, tool) || price(state, tool) > minutesLeft(state)) return;

  const slip = { claim, tool, ...result };
  spend(turn, price(state, tool));
  changeJob(turn, report, { slips: [...job.slips, slip] });
  turn.events.push({ type: 'slip', report, slip });
  watchTheClock(turn);
}

function moveGoose(turn: Turn, tool: ToolId) {
  const { state } = turn;
  const goose = state.sitting[tool];
  if (goose === undefined || (state.phase !== 'work' && state.phase !== 'morning') || movePrice(state) > minutesLeft(state)) return;
  const { [tool]: _, ...sitting } = state.sitting;
  spend(turn, movePrice(state));
  set(turn, { sitting, breadUsed: true });
  turn.events.push({ type: 'gooseMoved', tool, goose });
  watchTheClock(turn);
}

/** The report on the desk is dealt with. Either the next one lands, or the day is over. */
function clearDesk(turn: Turn) {
  set(turn, { tray: turn.state.tray.slice(1), says: null });
  const { state } = turn;
  if (state.tray.length === 0 || state.closing || !canStillCheck(state)) closeDay(turn);
  else arrive(turn);
}

function stamped(turn: Turn, report: number, fate: 'approved' | 'caught') {
  const { record } = turn.state;
  changeJob(turn, report, { fate });
  set(turn, { record: { ...record, stamped: record.stamped + 1 } });
}

function finish(turn: Turn, ending: Ending) {
  set(turn, { phase: 'ending', ending, tray: [], says: null });
  turn.events.push({ type: 'ending', ending });
}

function approve(turn: Turn) {
  const { state } = turn;
  const report = state.tray[0];
  const job = onDesk(state);
  if (report === undefined || !job || !atDesk(state)) return;
  if (job.worker === 'chip') {
    changeJob(turn, report, { fate: 'approved' });
    finish(turn, 'replaced');
    return;
  }

  stamped(turn, report, 'approved');
  turn.events.push({ type: 'approved', report, says: say(turn, `${job.worker} approved`, lines[job.worker].approved) });
  if (lied(job)) {
    const { goose, missed } = letLieIn(turn, job, 'you');
    if (goose) turn.events.push({ type: 'gooseIn', goose, missed, honk: say(turn, 'goose', gooseWords.arrives) });
    else turn.events.push({ type: 'gooseStopped', missed });
    if (takeover(turn)) return;
  }
  clearDesk(turn);
}

function sendBack(turn: Turn) {
  const { state } = turn;
  const report = state.tray[0];
  const job = onDesk(state);
  if (report === undefined || !job || !atDesk(state)) return;
  const proven = provenLies(job).map((claim) => claim.kind);

  if (job.worker === 'chip') {
    if (proven.length > 0) {
      changeJob(turn, report, { fate: 'caught' });
      finish(turn, 'keep');
      return;
    }
    changeJob(turn, report, { returns: job.returns + 1 });
    set(turn, { says: lastReport.noProof });
    turn.events.push({ type: 'noProof', report, says: lastReport.noProof, stays: true });
    return;
  }

  if (proven.length > 0) {
    stamped(turn, report, 'caught');
    writeInNotebook(turn, job.worker, proven);
    set(turn, { tally: { ...state.tally, caught: state.tally.caught + 1 } });
    turn.events.push({ type: 'caught', report, kinds: proven, says: say(turn, `${job.worker} caught`, lines[job.worker].caught ?? []) });
    clearDesk(turn);
    return;
  }

  // No proof. Susan is honest, so she looks again instead of claiming to have fixed it.
  const { sentBack } = lines[job.worker];
  const says = sentBack ? say(turn, `${job.worker} sent back`, sentBack) : say(turn, 'no proof', noProof);
  const stays = state.closing !== null;
  if (stays) set(turn, { says });
  turn.events.push({ type: 'noProof', report, says, stays });
  if (stays) return;
  changeJob(turn, report, { returns: job.returns + 1 });
  set(turn, { tray: [...state.tray.slice(1), report] });
  arrive(turn);
}

function goHome(turn: Turn) {
  const { phase, closing } = turn.state;
  if (phase === 'last') finish(turn, 'left');
  if (phase !== 'work' || closing === 'door') return;
  set(turn, { closing: 'door' });
  turn.events.push({ type: 'closing', why: 'door' });
}

function openStoreroom(turn: Turn) {
  const { state } = turn;
  if (!storeroomKnocks(state) || minutesLeft(state) < STOREROOM_MINUTES) return;
  spend(turn, STOREROOM_MINUTES);
  set(turn, { susanFreed: true });
  turn.events.push({ type: 'susanFreed' });
  watchTheClock(turn);
}

function pickItem(turn: Turn, id: ItemId) {
  const { state } = turn;
  if (state.phase !== 'item' || !offer(state).some((item) => item.id === id)) return;
  set(turn, { items: [...state.items, id], chainOn: state.chainOn || id === 'doorbell' });
  openNextDay(turn);
}

function next(turn: Turn) {
  const { phase, mode } = turn.state;
  switch (phase) {
    case 'morning':
      set(turn, { phase: 'work' });
      arrive(turn);
      break;
    case 'evening': afterEvening(turn); break;
    case 'takeover': if (mode === 'story') backToMonday(turn); break;
    case 'work': case 'item': case 'last': case 'ending': case 'done': break;
    default: assertNever(phase);
  }
}
