import { useState } from 'react';
import { intro } from '../engine/content';
import { change, getSave } from '../save';
import { Worker } from '../room/Worker';
import { Art, cssVars } from '../ui/Art';

const start = () => change({ earned: { ...getSave().earned, met: true }, atWork: true });

const stamp = cssVars({ '--c': 'var(--lgtm)' });
const pictures = [
  <span className="intro-ducks" key="ducks">{Array.from({ length: 5 }, (_, i) => <Art key={i} name="duck" box="0 0 120 110" style={cssVars({ '--i': i })} />)}</span>,
  <span className="intro-staff" key="staff">{(['kevin', 'todd', 'susan', 'brenda', 'nigel'] as const).map((who, i) => <Worker key={who} who={who} className={`from-${i}`} />)}</span>,
  <span className="intro-stamp" key="stamp"><Art name="stamp" box="0 0 120 132" style={stamp} /></span>,
  <svg className="intro-you" key="you" viewBox="0 -96 260 396" aria-hidden="true">
    <use href="#chair" /><g transform="translate(88 98) scale(.7)" style={stamp}><use href="#stamp" /></g>
    <g className="that-is-you"><g transform="translate(168 16) rotate(180) scale(.92)"><use href="#hand" /></g></g>
  </svg>,
];

/** The first visit. Four lines, one tap each, then straight to work. */
export function Intro() {
  const [line, setLine] = useState(0);
  const next = () => (line + 1 < intro.length ? setLine(line + 1) : start());
  return (
    <main className="intro wall-tiles">
      <button className="intro-next" autoFocus onClick={next}>
        <span className="intro-picture">{pictures[line]}</span>
        <span className="intro-sign" key={line} aria-live="polite">{intro[line]}</span>
        <span className="button" aria-hidden="true">{line + 1 < intro.length ? 'Next' : 'Go to work'}</span>
      </button>
      <button className="link intro-skip" onClick={start}>Skip</button>
    </main>
  );
}
