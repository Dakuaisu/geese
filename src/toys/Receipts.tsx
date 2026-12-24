import { useEffect } from 'react';
import { playSound } from '../sound/player';
import { cssVars } from '../ui/Art';
import { ToyFrame, useDrag, useSteps, type ToyProps } from './toy';

type Paper = { readonly title: string | null; readonly body: string };

/** "Money in: $900. Money out: $400." is two receipts. "Three receipts: $5, $10 and $45." is three. */
export function papersIn(text: string): readonly Paper[] {
  const amounts = /^Three receipts: (.+)\.$/.exec(text)?.[1];
  if (amounts) return amounts.split(/, | and /).map((body, i) => ({ title: `No. ${i + 1}`, body }));
  // The full stop in "Phil M. Starr" isn't the end of a receipt.
  return text.replace(/\.$/, '').split(/(?<![A-Z])\. /).map((line) => {
    const [title = '', body] = line.split(/: (.+)/);
    return body ? { title, body } : { title: null, body: line };
  });
}

/** They come off the spike one at a time. Adding them up is the player's job. */
export function Receipts({ text, playing, play, calm }: ToyProps) {
  const drag = useDrag(play);
  const papers = papersIn(text);
  const step = useSteps(playing, papers.length, 480, calm);
  useEffect(() => { if (step >= 0) playSound('flick'); }, [step]);
  const left = papers.length - 1 - step;

  return (
    <ToyFrame
      name="receipts" hint="Flick through them" describe="A spike with receipts stuck on it" box="0 0 340 300" {...{ playing, play, drag }}
      over={step >= 0 && (
        <span className="papers" style={cssVars({ '--papers': papers.length })}>
          {papers.slice(0, step + 1).map(({ title, body }, i) => (
            <span key={i} className="receipt" style={cssVars({ '--turn': `${[-3, 2, -1.5][i % 3]}deg` })}>{title && <small>{title}</small>}<b className={/^\$[\d,]+$/.test(body) ? 'amount' : undefined}>{body}</b></span>
          ))}
        </span>
      )}
    >
      <ellipse cx="170" cy="276" rx="84" ry="17" fill="#8a5a34" /><path stroke="#cfdddc" strokeWidth="8" strokeLinecap="round" d="M170 270V96" />
      <g className="stack">
        {Array.from({ length: Math.max(0, left) + 2 }, (_, i) => <path key={i} fill={i % 2 ? '#fff' : '#f3f0e6'} d="M106 214l128-14 8 56-128 14Z" transform={`translate(${[0, -6, 8, 2, -4][i % 5]} ${-i * 15}) rotate(${[0, 7, -4, 3, -6][i % 5]} 170 236)`} />)}
      </g>
      <path stroke="#cfdddc" strokeWidth="8" strokeLinecap="round" d={`M170 ${200 - Math.max(0, left) * 15}V96`} />
    </ToyFrame>
  );
}
