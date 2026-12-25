import type { Kind } from '../engine/content';
import { GooseArt } from './GooseArt';

type Props = {
  readonly state: 'shut' | 'open' | 'chained';
  /** Who's trying to get in, when the chain is on. */
  readonly visitor?: Kind | null;
  readonly onTap?: (() => void) | undefined;
};

export function Door({ state, visitor, onTap }: Props) {
  return (
    <>
      <div className="door" data-state={state}>
        <div className="outside" />
        <div className="leaf"><p className="glass">Way out</p><span className="knob" /></div>
        {visitor && <div className="squeeze"><GooseArt kind={visitor} pose="honk" /></div>}
        {state === 'chained' && <span className="chain" />}
      </div>
      {onTap && <button className="door-hit" onClick={onTap} aria-label="Way out. Go home early." />}
    </>
  );
}

export function StoreroomDoor({ state, onTap }: { readonly state: 'shut' | 'open'; readonly onTap: (() => void) | undefined }) {
  return (
    <>
      <div className="storeroom" data-state={state} data-knocking={onTap ? '' : undefined}>
        <div className="inside" />
        <div className="leaf"><p>Storeroom</p><span className="knob" /></div>
        {onTap && <svg className="knocks" viewBox="0 0 26 44" aria-hidden="true"><path d="M4 10 17 4M6 22h17M4 34l13 6" /></svg>}
      </div>
      {onTap && <button className="storeroom-hit" onClick={onTap} aria-label="The storeroom door. Something is knocking." />}
    </>
  );
}
