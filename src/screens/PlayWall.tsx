import type { ReactNode } from 'react';
import { MANY_GEESE, onDesk } from '../engine';
import type { Stage } from '../play/stage';
import { Clock, timeText } from '../room/Clock';
import { Door, StoreroomDoor } from '../room/Door';
import { CaughtGoose, Flock, Gosling } from '../room/Flock';
import type { useFlock } from '../room/useFlock';
import { GooseArt } from '../room/GooseArt';
import { BackToFront, RuleCard, Sign } from '../room/Sign';
import { Chip, Worker } from '../room/Worker';
import { DeskItems } from '../desk/Tray';
import type { Layout } from '../ui/layout';
import type { SignText } from './Play';

type Props = {
  readonly stage: Stage;
  readonly flock: ReturnType<typeof useFlock>;
  readonly seated: ReadonlySet<number>;
  /** The goose that has the chair. */
  readonly inChair: number | null;
  readonly cost: number;
  readonly text: SignText;
  readonly layout: Layout;
  readonly chipIsHere: boolean;
  readonly rule: string | undefined;
  readonly onLeave: () => void;
  readonly onDoor: (() => void) | undefined;
  readonly onStoreroom: (() => void) | undefined;
  readonly onRule: () => void;
};

export function PlayWall({ stage, flock, seated, inChair, cost, text, layout, chipIsHere, rule, onLeave, onDoor, onStoreroom, onRule }: Props) {
  const { shown, chair, says, caught, honk, missed, door } = stage;
  const working = shown.phase === 'work' || shown.phase === 'last';
  const job = working ? onDesk(shown) : null;
  const waiting = Math.max(0, shown.tray.length - 1);
  const newest = shown.geese.at(-1);
  const speaker = newest && honk ? { id: newest.id, says: honk, pose: missed ? ('stare' as const) : ('honk' as const) } : null;
  const lanyard = shown.geese.length >= MANY_GEESE ? (shown.geese.find((goose) => !seated.has(goose.id))?.id ?? null) : null;
  const under = shown.geese.find((goose) => goose.id === inChair);
  const onClock = flock.at('clock');
  const showStoreroom = stage.storeroom === 'open' || onStoreroom !== undefined;

  let seat: ReactNode = null;
  if (chipIsHere) seat = <Chip className="arriving" />;
  else if (job && chair !== 'empty') seat = job.worker === 'chip' ? <Chip className={chair} /> : <Worker key={shown.tray[0]} who={job.worker} className={chair} on={under} />;

  return (
    <section className="wall wall-tiles" aria-label="The office">
      {layout === 'phone' ? <p className="count">{text.pill}</p> : <Sign {...text} />}
      <BackToFront onLeave={onLeave} />
      {working && (
        <>
          {layout !== 'phone' && <Clock now={shown.clock} end={shown.end} cost={cost} />}
          {onClock && <GooseArt className="on-clock" kind={onClock.kind} />}
          <p className="time">{layout === 'phone' && <Clock now={shown.clock} end={shown.end} cost={cost} small />}{timeText(shown.clock)}{shown.phase === 'work' && <span>, {waiting} left</span>}</p>
        </>
      )}
      {rule && <RuleCard text={rule} onTap={onRule} />}
      <Door state={door} visitor={door === 'chained' ? missed?.lies[0]?.kind : undefined} onTap={onDoor} />
      {showStoreroom && <StoreroomDoor state={stage.storeroom} onTap={onStoreroom} />}
      <Flock birds={flock.birds} seated={seated} lanyard={lanyard} staring={stage.staring} speaker={speaker} onTap={flock.honkBack} />
      {shown.gosling && <Gosling />}
      {caught && <CaughtGoose {...caught} />}
      {seat}
      {says && chair !== 'arriving' && <p className="bubble" key={says}>{says}</p>}
      {layout === 'phone' && <DeskItems owned={shown.items} />}
      {shown.geese.length > 0 && <button className="honk-back" onClick={() => flock.honkBack(shown.geese[0]?.id ?? 0)}>Honk at the geese</button>}
    </section>
  );
}
