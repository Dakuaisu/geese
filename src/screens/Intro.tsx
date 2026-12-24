import { useState } from 'react';
import { intro } from '../engine/content';
import { change, getSave } from '../save';
import { GooseArt } from '../room/GooseArt';
import { Worker } from '../room/Worker';
import { Art, cssVars } from '../ui/Art';

const start = () => change({ earned: { ...getSave().earned, met: true }, atWork: true });

const pictures = [
  <div className="intro-ducks" key="ducks">{Array.from({ length: 5 }, (_, i) => <Art key={i} name="duck" box="0 0 120 110" style={cssVars({ '--i': i })} />)}</div>,
  <div className="intro-staff" key="staff">{(['kevin', 'todd', 'susan', 'brenda', 'nigel'] as const).map((who, i) => <Worker key={who} who={who} className={`from-${i}`} />)}</div>,
  <div className="intro-stamp" key="stamp"><Art name="stamp" box="0 0 120 132" style={cssVars({ '--c': 'var(--lgtm)' })} /></div>,
  <div className="intro-you" key="you"><Art name="hand" box="0 0 80 110" /><GooseArt kind={null} pose="stare" /></div>,
];

/** The first visit. Four lines, one tap each, then straight to work. */
export function Intro() {
  const [line, setLine] = useState(0);
  const next = () => (line + 1 < intro.length ? setLine(line + 1) : start());
  return (
    <main className="intro wall-tiles">
      <button className="intro-next" autoFocus onClick={next}>
        {pictures[line]}
        <span className="intro-sign" key={line} aria-live="polite">{intro[line]}</span>
        <span className="button" aria-hidden="true">{line + 1 < intro.length ? 'Next' : 'Go to work'}</span>
      </button>
      <button className="link intro-skip" onClick={start}>Skip</button>
    </main>
  );
}
