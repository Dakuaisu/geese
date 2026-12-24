import type { ReactNode } from 'react';
import { MANY_GEESE, type Goose } from '../engine';
import { Door } from '../room/Door';
import { Flock, Gosling } from '../room/Flock';
import { BackToFront, Unmute } from '../room/Sign';
import { useFlock } from '../room/useFlock';
import { toFrontDesk } from '../route';
import { useCalm, useLayout } from '../ui/layout';

const nobody: ReadonlySet<number> = new Set();
const spots = {
  wide: [46, 60, 33, 73, 22, 53, 39, 66, 80, 27],
  mid: [48, 64, 34, 76, 24, 56, 41, 70, 84, 30],
  phone: [20, 66, 42, 82, 8, 54, 30, 74, 90, 48],
} as const;

type Props = {
  readonly geese: readonly Goose[];
  readonly gosling?: boolean;
  readonly sign: ReactNode;
  /** Somebody in the chair. */
  readonly seat?: ReactNode;
  readonly canGoBack?: boolean;
  readonly right?: ReactNode;
  readonly children: ReactNode;
};

/** The office when nobody's working: a sign, whichever geese are in, and a sheet of paper on the desk. */
export function QuietOffice({ geese, gosling = false, sign, seat, canGoBack = true, right, children }: Props) {
  const layout = useLayout();
  const calm = useCalm();
  const flock = useFlock({ geese, seated: nobody, calm, spots: spots[layout], door: layout === 'phone' ? 92 : 91, middle: 50, drawn: {}, free: {}, friday: false });
  return (
    <main className="game quiet">
      <section className="wall wall-tiles" aria-label="The office">
        {sign}
        {canGoBack && <BackToFront onLeave={toFrontDesk} />}
        <Unmute />
        <Door state="shut" />
        <Flock birds={flock.birds} seated={nobody} lanyard={geese.length >= MANY_GEESE ? (geese[0]?.id ?? null) : null} staring={false} speaker={null} onTap={flock.honkBack} />
        {gosling && <Gosling />}
        {seat || <svg className="art worker nobody" viewBox="0 0 260 300" aria-hidden="true"><use href="#chair" /></svg>}
      </section>
      <section className="desk" aria-label="The desk">
        <div className="left" />
        <div className="middle">{children}</div>
        <div className="right">{right}</div>
      </section>
    </main>
  );
}

/** The yellow sign, or the corner count on a phone. */
export function QuietSign({ above, big, below, short }: { readonly above: string; readonly big: string | number; readonly below: string; readonly short: ReactNode }) {
  return useLayout() === 'phone' ? <p className="count">{short}</p> : <div className="sign"><p>{above}</p><b>{big}</b><p>{below}</p></div>;
}

export const HOW_TO_PLAY = 'Tap a claim. Tap a tool. If it isn’t true, send it back.';

export function StartCard({ title, lines, isNew, button, onStart }: { readonly title: ReactNode; readonly lines: readonly ReactNode[]; readonly isNew: boolean; readonly button: string; readonly onStart: () => void }) {
  return (
    <section className="start-card" aria-labelledby="start-title">
      <h1 id="start-title">{title}</h1>
      {lines.map((line, i) => <p key={i}>{line}</p>)}
      {isNew && <p className="how-to">{HOW_TO_PLAY}</p>}
      <button className="button" autoFocus onClick={onStart}>{button}</button>
    </section>
  );
}
