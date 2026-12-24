import { isMuted, useSave } from '../save';
import { switchSound } from '../sound/player';
import { Art } from '../ui/Art';

type SignProps = { readonly above: string; readonly big: string | number; readonly below: string };

/** The yellow sign on the wall. */
export function Sign({ above, big, below }: SignProps) {
  return <div className="sign"><p>{above}</p><b>{big}</b><p>{below}</p></div>;
}

export function BackToFront({ onLeave }: { readonly onLeave: () => void }) {
  return (
    <button className="to-front" onClick={onLeave}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="3.500" strokeLinecap="round" strokeLinejoin="round" d="M15 5l-7 7 7 7" /></svg>
      <span>Front desk</span>
    </button>
  );
}

/** Only there while nothing can be heard, so that silence explains itself. */
export function Unmute() {
  if (!isMuted(useSave().settings)) return null;
  return (
    <button className="unmute" onClick={switchSound}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" d="M3 9.500h3.500L12 5v14l-5.500-4.500H3Z" /><path stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" d="M16.500 9.500l5 5M21.500 9.500l-5 5" /></svg>
      <span>Unmute</span>
    </button>
  );
}

/** Today's rule, pinned to the wall. */
export function RuleCard({ text, onTap }: { readonly text: string; readonly onTap: () => void }) {
  return (
    <button className="rule-card" onClick={onTap}>
      <svg className="note" viewBox="0 0 44 44" aria-hidden="true"><path fill="#fff" d="M4 8 41 6l1 36-37 1Z" /><path stroke="#9fb4b3" strokeWidth="3" strokeLinecap="round" d="M11 22h23M11 29h23M11 36h14" /></svg>
      <Art className="pin" name="pin" box="0 0 30 36" />
      <span className="out-loud">Today’s rule: </span><span className="rule">{text}</span>
    </button>
  );
}
