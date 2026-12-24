import { tools } from '../engine/content';
import type { Slip as SlipData } from '../engine';

/** "4 kg. 20 ducks weigh 1 kg." gets its first number set large. Nothing else about a slip ever hints at the answer. */
const measure = /^([\d.]+ k?g)\. (.+)$/;

export function Slip({ slip, newest, printing }: { readonly slip: SlipData; readonly newest: boolean; readonly printing: boolean }) {
  const [, amount, rest] = measure.exec(slip.text) ?? [];
  return (
    <div className="slip" data-newest={newest || undefined} data-printing={printing || undefined}>
      <p>
        <span className="out-loud">{tools[slip.tool].name}: </span>
        {slip.answeredBy && <small>Answered by Brenda (Preview)</small>}
        {amount ? <><b>{amount}.</b> <span>{rest}</span></> : <span>{slip.text}</span>}
      </p>
    </div>
  );
}
