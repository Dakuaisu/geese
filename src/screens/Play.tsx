import { useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { DeskItems, Tray } from '../desk/Tray';
import { Report } from '../desk/Report';
import { Shelf, lookOf } from '../desk/Shelf';
import { Stamps } from '../desk/Stamps';
import { TAKEOVER, mornings, type Kind, type ToolId } from '../engine/content';
import { fits, fullPrice, isBlocked, minutesLeft, onDesk, storeroomKnocks, toolsToday, type State } from '../engine';
import type { Session } from '../play/session';
import { useSkipping, useWorkKeys } from '../play/keys';
import { useFlock } from '../room/useFlock';
import { GooseArt } from '../room/GooseArt';
import { earn, useSave } from '../save';
import { ToyPanel } from '../toys/ToyPanel';
import { useCalm, useLayout, useSideways } from '../ui/layout';
import { Evening } from './Evening';
import { Morning } from './Morning';
import { Offer } from './Offer';
import { Asking, Reading, type Ask } from './PlayDialogs';
import { PlayWall } from './PlayWall';
import { Signing } from './Signing';

export type SignText = { readonly above: string; readonly big: string | number; readonly below: string; readonly pill: ReactNode };

type Props = {
  readonly session: Session;
  readonly sign: (shown: State) => SignText;
  /** The name of the friend who wrote it. */
  readonly from?: string | undefined;
  readonly onLeave: () => void;
};

const floorSpots = {
  wide: [36, 20, 9, 70, 28, 78, 4, 15, 65, 24],
  mid: [26, 9, 18, 72, 5, 80, 30, 13, 66, 22],
  phone: [11, 87, 24, 74, 5, 95, 17, 81, 30, 69],
} as const;

const seatedOf = (shown: State, inChair: number | null) => new Set([...Object.values(shown.sitting), ...(inChair === null ? [] : [inChair])]);

export function Play({ session, sign, from, onLeave }: Props) {
  const stage = useSyncExternalStore(session.subscribe, session.stage);
  const layout = useLayout();
  const sideways = useSideways();
  const calm = useCalm();
  const { taught } = useSave().earned;
  const [ask, setAsk] = useState<Ask | null>(null);
  const [pointedAt, setPointedAt] = useState<ToolId | null>(null);
  const { shown, toy } = stage;
  const week = `${shown.restarts}.${shown.day}`;
  const [heard, setHeard] = useState('');
  const morningStep = heard === week ? 'card' : 'chip';

  const working = shown.phase === 'work' || shown.phase === 'last';
  const job = working ? onDesk(shown) : null;
  const isChip = job?.worker === 'chip';

  // With four or more geese, one of them has the chair.
  const inChair = working && !isChip && shown.geese.length >= 4 ? (shown.geese.find((goose) => !Object.values(shown.sitting).includes(goose.id))?.id ?? null) : null;
  const seated = useMemo(() => seatedOf(shown, inChair), [shown, inChair]);
  const busy = toy !== null || !working;
  const toolsAreOut = working || shown.phase === 'morning';
  const trayIsOut = toolsAreOut && layout !== 'phone' && shown.phase !== 'last';
  const reportIsOut = job !== null && stage.paper !== 'none' && !stage.chip;
  const free = (tool: ToolId) => !busy && toolsToday(shown).includes(tool) && !isBlocked(shown, tool);
  const holding = stage.honk !== null || stage.missed !== null || (working && stage.door === 'open' && !stage.caught)
    ? (shown.geese.at(-1)?.id ?? null)
    : null;
  const flock = useFlock({
    geese: shown.geese, seated, hold: holding, calm, spots: floorSpots[layout], door: layout === 'phone' ? 92 : 91, middle: 50,
    friday: shown.mode === 'story' && shown.day % 5 === 0,
    drawn: { clock: toolsAreOut && layout !== 'phone', tray: trayIsOut, tub: toolsAreOut, phone: toolsAreOut, report: reportIsOut },
    free: { clock: true, tray: true, tub: free('tub'), phone: free('phone'), report: stage.paper === 'here' && !busy },
  });

  // The pointing hand, on the very first report only. It goes by what's been done, so the order doesn't matter.
  const firstDay = shown.mode === 'story' && shown.day === 1;
  const teaching = firstDay && shown.restarts === 0 && shown.tray[0] === 0 && job?.returns === 0 && taught < 3 && stage.paper === 'here' && !toy;
  const pointAt = !teaching ? null : job.slips.length > 0 ? 'stamps' : stage.claim === 0 ? 'tub' : 'claim';

  const pickTool = (tool: ToolId) => {
    const look = lookOf(session.stage(), tool);
    if (look === 'no-time') return;
    if (isBlocked(session.state(), tool)) setAsk({ about: 'goose', tool });
    else session.pickTool(tool);
  };
  const stamp = (action: 'approve' | 'sendBack') => {
    if (!working) return;
    if (firstDay && taught < 3) earn({ taught: 3 });
    setAsk(null);
    session.stamp(action);
  };
  useSkipping(session);
  const readingSomething = stage.missed !== null || stage.susanSays !== null || stage.susanHelps;
  useWorkKeys(session, working && !ask && !readingSomething, { claim: session.pickClaim, tool: pickTool, stamp });

  const lit = stage.claim === null || !job ? [] : toolsToday(shown).filter((tool) => fits(job, stage.claim ?? 0, tool));
  const costTool = toy?.tool ?? pointedAt ?? stage.tool ?? (lit.length === 1 ? lit[0] : undefined);
  const price = working && costTool && !stage.printing && !toy?.playing ? fullPrice(shown, costTool) : 0;
  const cost = price <= minutesLeft(shown) ? price : 0;

  const guests: Partial<Record<ToolId, Kind>> = {};
  const swimmer = flock.at('tub');
  const caller = flock.at('phone');
  if (swimmer) guests.tub = swimmer.kind;
  if (caller) guests.phone = caller.kind;
  const crosser = flock.at('report');
  const text = sign(shown);

  return (
    <main
      className="game" data-phase={shown.phase} data-toy={toy ? '' : undefined}
      data-shaking={stage.stamp ? 'stamp' : stage.chip && stage.chip.signed > 0 ? String(stage.chip.signed % 2) : undefined}
    >
      <PlayWall
        {...{ stage, flock, seated, inChair, cost, text, layout }}
        chipIsHere={(shown.phase === 'morning' && morningStep === 'chip') || stage.chip !== null}
        rule={shown.mode === 'story' && (working || morningStep === 'card') && shown.phase !== 'last' ? mornings[shown.day - 1]?.card : undefined}
        onLeave={onLeave}
        onDoor={working && shown.closing !== 'door' && shown.mode !== 'friend' ? () => setAsk({ about: 'home' }) : undefined}
        onStoreroom={storeroomKnocks(shown) ? () => setAsk({ about: 'storeroom' }) : undefined}
        onRule={() => setAsk({ about: 'rule' })}
      />
      <section className="desk" aria-label="Your desk">
        <div className="left">
          {toolsAreOut && (
            <Shelf stage={stage} guests={guests} frontFirst={layout === 'phone' && !sideways} showHand={pointAt === 'tub'} resting={!working} onPick={pickTool} onPoint={setPointedAt} />
          )}
          {layout !== 'phone' && toy && <ToyPanel {...{ session, stage, calm }} />}
        </div>
        <div className="middle">
          {shown.phase === 'morning' && <Morning shown={shown} step={morningStep} onStep={() => setHeard(week)} onStart={() => session.perform({ type: 'next' })} />}
          {job && reportIsOut && (
            <Report key={`${shown.day}.${shown.tray[0]}.${job.returns}`} stage={stage} job={job} from={from} showHand={pointAt === 'claim'} onPick={session.pickClaim} crossing={crosser && <Crossing kind={crosser.kind} />} />
          )}
          {stage.chip && <Signing {...stage.chip} />}
          {shown.phase === 'evening' && <Evening shown={shown} onNext={() => session.perform({ type: 'next' })} onLeave={onLeave} />}
          {shown.phase === 'item' && <Offer shown={shown} onPick={(id) => session.perform({ type: 'pickItem', id })} />}
        </div>
        <div className="right">
          {toolsAreOut && <Stamps showHand={pointAt === 'stamps'} resting={!working} onStamp={stamp} onTouch={(touching) => session.stare(touching && shown.geese.length >= TAKEOVER - 1)} />}
          {trayIsOut && <Tray waiting={Math.max(0, shown.tray.length - (working ? 1 : 0))} sleeper={flock.at('tray')} onTapGoose={flock.honkBack} />}
          {layout !== 'phone' && <DeskItems owned={shown.items} />}
        </div>
        {layout === 'phone' && toy && <ToyPanel {...{ session, stage, calm }} />}
      </section>
      {ask && <Asking {...{ ask, shown, session }} onClose={() => setAsk(null)} />}
      <Reading stage={stage} onRead={session.haveRead} />
      <p className="out-loud" aria-live="polite">{stage.announce}</p>
    </main>
  );
}

/** A goose walks across the report. The footprints fade after three seconds. */
function Crossing({ kind }: { readonly kind: Kind }) {
  return (
    <div className="crossing" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => <svg key={i} viewBox="0 0 20 18" style={{ left: `${6 + i * 11}%`, top: i % 2 ? 6 : -6, animationDelay: `${0.35 + i * 0.4}s` }}><path fill="none" stroke="#a8bdbb" strokeWidth="3" strokeLinecap="round" d="M2 9h15M17 9 7 2M17 9 7 16" /></svg>)}
      <GooseArt kind={kind} />
    </div>
  );
}
