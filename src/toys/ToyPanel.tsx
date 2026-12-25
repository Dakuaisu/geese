import { useEffect, useState, type ComponentType } from 'react';
import { tools, type ToolId } from '../engine/content';
import { onDesk, price } from '../engine';
import { changeSettings, useSave } from '../save';
import { toast } from '../ui/Toast';
import type { Session } from '../play/session';
import type { Stage } from '../play/stage';
import { Camera } from './Camera';
import { Cards } from './Cards';
import { Lens } from './Lens';
import { Phone } from './Phone';
import { Receipts } from './Receipts';
import { Scale } from './Scale';
import { TestButton } from './TestButton';
import type { ToyProps } from './toy';
import { Tub } from './Tub';

export const toys: Readonly<Record<ToolId, ComponentType<ToyProps>>> = {
  scale: Scale, tub: Tub, phone: Phone, lens: Lens, receipts: Receipts, cards: Cards, test: TestButton, camera: Camera,
};

type Props = { readonly session: Session; readonly stage: Stage; readonly calm: boolean };

/** After this many days, everybody has seen every toy. */
const SEEN_THEM_ALL = 8;

export function ToyPanel({ session, stage, calm }: Props) {
  const { daysDone } = useSave().earned;
  const { toy, shown } = stage;
  // Somebody using the keyboard gets put back where they were.
  const [before] = useState(() => document.activeElement);
  useEffect(() => () => {
    if ('keys' in document.documentElement.dataset && before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true });
  }, [before]);
  useEffect(() => {
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') session.putBack(); };
    addEventListener('keydown', escape);
    return () => removeEventListener('keydown', escape);
  }, [session]);
  const job = onDesk(shown);
  const claim = toy && job?.claims[toy.claim];
  const result = toy && claim?.checks[toy.tool];
  if (!toy || !job || !claim || !result) return null;
  const Toy = toys[toy.tool];
  const skipToys = () => {
    changeSettings({ quickTools: true });
    toast('Quick tools are on. Settings turns them off.');
    session.playToy();
  };
  return (
    <section className="toy-panel" data-closing={toy.closing} aria-label={tools[toy.tool].name}>
      <header>
        <p className="toy-claim">{claim.say}</p>
        <p className="toy-cost">{tools[toy.tool].name}, {price(shown, toy.tool)} minutes</p>
      </header>
      <Toy
        key={`${toy.claim}${toy.tool}`} claim={claim} text={result.text} byBrenda={result.answeredBy === 'brenda'} who={job.worker}
        playing={toy.playing} play={session.playToy} finish={session.finishToy} calm={calm}
      />
      <div className="ways-out">
        <button className="put-back" onClick={session.putBack}>Put it back</button>
        {daysDone >= SEEN_THEM_ALL && <button className="put-back" onClick={skipToys}>Always skip to the slip</button>}
      </div>
    </section>
  );
}
