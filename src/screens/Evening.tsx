import { goose, items, susanLeaves, workers } from '../engine/content';
import { signOffLine, type Missed, type State } from '../engine';
import { dayName, geese } from './dayNames';

const nameOf = ({ worker }: Missed) => (worker === 'chip' ? 'Chip' : workers[worker].name);

/** Exactly what was missed, and what was really true. */
export function MissedLines({ missed }: { readonly missed: Missed }) {
  return missed.lies.map((lie) => <p key={lie.say}>{goose.why(nameOf(missed), lie.say, lie.truth)}</p>);
}

export function MissedList({ missed }: { readonly missed: readonly Missed[] }) {
  if (missed.length === 0) return null;
  return (
    <ul className="missed-list">
      {missed.map((one, i) => (
        <li key={i}>
          <MissedLines missed={one} />
          {one.by === 'chip' && <p className="aside">Signed by Chip.</p>}
          {one.stopped && <p className="aside">The door chain kept this goose out.</p>}
        </li>
      ))}
    </ul>
  );
}

function nextButton({ mode, day }: State): string {
  if (mode === 'overtime') return `Start shift ${day + 1}`;
  if (items.some((item) => item.after === day)) return 'Pick something for your desk';
  return day === 15 ? 'See what Chip wants' : `Start ${dayName(day + 1)}`;
}

export function Evening({ shown, onNext, onLeave }: { readonly shown: State; readonly onNext: () => void; readonly onLeave: () => void }) {
  const { tally, day, mode } = shown;
  const rows: readonly (readonly [string, string | number])[] = [
    ['Caught', tally.caught],
    ['Let in', tally.letIn],
    ['Signed by Chip', tally.signedByChip],
    ...(tally.wentHome > 0 ? [['Gone home', geese(tally.wentHome)] as const] : []),
    ...(tally.weekend > 0 ? [['Away for the weekend', geese(tally.weekend)] as const] : []),
    ['Geese in the building', shown.geese.length],
  ];
  return (
    <div className="evening">
      <section className="long-slip" aria-labelledby="evening-title">
        <h1 id="evening-title">{mode === 'overtime' ? `Overtime, shift ${day}` : `${dayName(day)}, day ${day}`}</h1>
        {/* First, because the list below can be long and nobody should miss her going. */}
        {mode === 'story' && day === 10 && susanLeaves.map((line) => <p key={line} className="sign-off-line">{line}</p>)}
        <dl>{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <MissedList missed={tally.missed} />
        <p className="sign-off-line">{signOffLine(shown)}</p>
      </section>
      <div className="evening-buttons">
        <button className="button" autoFocus onClick={onNext}>{nextButton(shown)}</button>
        <button className="button plain" onClick={onLeave}>Front desk</button>
      </div>
    </div>
  );
}
