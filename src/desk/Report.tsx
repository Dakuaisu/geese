import { useEffect, useRef, useState, type ReactNode } from 'react';
import { workers, type Kind } from '../engine/content';
import { fits, hasUnchecked, type Job, type Slot, type State } from '../engine';
import { slipKey, type Stage } from '../play/stage';
import { Art, cssVars } from '../ui/Art';
import { Hand } from './Hand';
import { Slip } from './Slip';

const slots: readonly Slot[] = [0, 1, 2];
export const nameOf = (job: Job) => (job.worker === 'chip' ? 'Chip' : workers[job.worker].name);

const about: Readonly<Record<Kind, string>> = {
  count: 'finishing', quality: 'quality', people: 'people', boast: 'big numbers', money: 'money', source: 'sources', place: 'being there', code: 'tests',
};

/** The notebook: what this worker has lied about so far. */
function Notebook({ shown, job }: { readonly shown: State; readonly job: Job }) {
  if (!shown.items.includes('notebook') || job.worker === 'chip') return null;
  const page = Object.entries(shown.notebook[job.worker] ?? {}) as [Kind, number][];
  return (
    <p className="notebook">
      <Art name="item-notebook" box="0 0 100 100" />
      {page.length === 0 ? 'No lies so far.' : `Lied about: ${page.sort((a, b) => b[1] - a[1]).map(([kind, count]) => `${about[kind]} ${count}`).join(', ')}.`}
    </p>
  );
}

function closingNote(shown: State): string | null {
  const { closing, tray } = shown;
  if (closing === null) return null;
  const waiting = tray.length - 1;
  const chip = waiting > 0 ? ` Chip will sign the other ${waiting === 1 ? 'one' : waiting}.` : '';
  if (closing === 'door') return `Going home. Stamp this one first.${chip}`;
  const reason = hasUnchecked(shown) ? 'There’s no time to check anything else.' : 'There’s nothing left to check.';
  return `${reason} Stamp this one.${chip}`;
}

type Props = {
  readonly stage: Stage;
  readonly job: Job;
  /** Who really wrote it, if a friend did. */
  readonly from?: string | undefined;
  readonly showHand: boolean;
  readonly crossing: ReactNode;
  readonly onPick: (claim: Slot) => void;
};

export function Report({ stage, job, from, showHand, crossing, onPick }: Props) {
  const { shown } = stage;
  const report = shown.tray[0] ?? 0;
  const note = closingNote(shown);
  const scroller = useRef<HTMLOListElement>(null);
  // Bring a new slip into view, for reports that scroll inside themselves.
  const printed = useRef(job.slips.length);
  useEffect(() => {
    if (job.slips.length > printed.current) scroller.current?.querySelector('[data-newest]')?.scrollIntoView({ block: 'nearest' });
    printed.current = job.slips.length;
  }, [job.slips.length]);

  // On a small screen the end of the report can be out of sight.
  const [more, setMore] = useState(false);
  useEffect(() => {
    const last = scroller.current?.lastElementChild;
    if (!last) return undefined;
    const watcher = new IntersectionObserver(([end]) => { if (end) setMore(end.intersectionRatio < 0.9); }, { threshold: [0, 0.25, 0.5, 0.75, 0.9, 1] });
    watcher.observe(last);
    return () => watcher.disconnect();
  }, []);

  return (
    <article className="report" data-paper={stage.paper} aria-labelledby="report-title">
      <div className="paper" data-more={(more && stage.paper === 'here') || undefined}>
        <div className="paper-text">
        <h1 id="report-title">Report from {nameOf(job)}{job.returns > 0 && job.worker !== 'chip' ? `, version ${job.returns + 1}` : ''}</h1>
        <p className="job">Job: {job.job}.{from && <> Sent by <bdi>{from}</bdi>.</>}</p>
        <Notebook shown={shown} job={job} />
        {note && <p className="closing-note" role="status">{note}</p>}
        <ol className="claims" ref={scroller}>
          {slots.map((slot) => {
            const claim = job.claims[slot];
            if (!claim) return null;
            const slips = job.slips.filter((slip) => slip.claim === slot);
            const waiting = stage.tool !== null && stage.claim === null;
            const look = stage.claim === slot ? 'picked' : waiting ? (fits(job, slot, stage.tool ?? 'scale') ? 'lit' : 'dim') : 'plain';
            return (
              <li key={slot} data-look={look} data-slips={slips.length || undefined}>
                <button aria-pressed={look === 'picked'} aria-keyshortcuts={String(slot + 1)} onClick={() => onPick(slot)}>
                  {showHand && slot === 0 && <Hand />}
                  <kbd className="key" aria-hidden="true">{slot + 1}</kbd>
                  <span className="say">{claim.say}</span>
                  {claim.sticker && <span className="sticker"><Art name="sticker" box="0 0 60 60" />Checked by AutoLGTM</span>}
                </button>
                {slips.length > 0 && (
                  <div className="slips">{slips.map((slip) => <Slip key={slip.tool} slip={slip} newest={slip === job.slips.at(-1)} printing={stage.printing === slipKey(report, slot, slip.tool)} />)}</div>
                )}
              </li>
            );
          })}
        </ol>
        </div>
        <p className="sign-off"><span>Checked by a human</span><span className="box" /></p>
        {stage.stamp && (
          <>
            <p className="mark" data-stamp={stage.stamp}>{stage.stamp === 'lgtm' ? 'LGTM' : 'Sent back'}</p>
            <Art className="stamper" name="stamp" box="0 0 120 132" style={cssVars({ '--c': stage.stamp === 'lgtm' ? 'var(--lgtm)' : 'var(--back)' })} />
          </>
        )}
      </div>
      {crossing}
    </article>
  );
}
