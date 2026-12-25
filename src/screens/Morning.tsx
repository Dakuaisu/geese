import { mornings, toolIds, tools } from '../engine/content';
import type { State } from '../engine';
import { ToolArt } from '../desk/toolArt';
import { Art } from '../ui/Art';
import { Typed } from '../ui/Typed';
import { dayName } from './dayNames';

/** Chip has to come down from the ceiling first. */
const COMES_DOWN_MS = 480;

type Props = { readonly shown: State; readonly step: 'chip' | 'card'; readonly onStep: () => void; readonly onStart: () => void };

/** One new thing each morning: first what Chip says, then the rule. Never both at once. */
export function Morning({ shown, step, onStep, onStart }: Props) {
  const morning = mornings[shown.day - 1];
  if (!morning) return null;
  if (step === 'chip') {
    return (
      <div className="chip-says" key="chip">
        <p className="speech"><Typed text={morning.chip} voice="speech-chip" after={COMES_DOWN_MS} /></p>
        <button className="button" autoFocus onClick={onStep}>Thanks, Chip</button>
      </div>
    );
  }
  const news = toolIds.filter((id) => tools[id].from === shown.day);
  return (
    <div className="morning-card" key="card">
      <Art className="pin" name="pin" box="0 0 30 36" />
      <h1>{dayName(shown.day)}, day {shown.day}</h1>
      <p className="rule">{morning.card}</p>
      {news.length > 0 && <div className="new-tools">{news.map((tool) => <figure key={tool}><ToolArt tool={tool} /><figcaption>{tools[tool].name}</figcaption></figure>)}</div>}
      <button className="button" autoFocus onClick={onStart}>Start work</button>
    </div>
  );
}
