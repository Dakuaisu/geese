import { useEffect } from 'react';
import { playSound } from '../sound/player';
import { cssVars } from '../ui/Art';
import { papersIn } from './papers';
import { ToyFrame, useDrag, useSettled, useSteps, type ToyProps } from './toy';

/** How many are on the spike before anyone touches it. It's always the same, so it doesn't say how many of them matter. */
const ON_THE_SPIKE = 5;
const EACH_MS = 430;
const LIFTS_MS = 340;

/** They come off the spike one at a time. Adding them up is the player's job. */
export function Receipts(props: ToyProps) {
  const { text, playing, play, calm } = props;
  const drag = useDrag(play);
  const papers = papersIn(text);
  const step = useSteps(playing, papers.length, EACH_MS, calm);
  useSettled(props, (papers.length - 1) * EACH_MS + LIFTS_MS);
  useEffect(() => { if (step >= 0) playSound('flick'); }, [step]);
  const left = ON_THE_SPIKE - 1 - step;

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
        {Array.from({ length: left }, (_, i) => <path key={i} fill={i % 2 ? '#fff' : '#f3f0e6'} d="M106 214l128-14 8 56-128 14Z" transform={`translate(${[0, -6, 8, 2, -4][i % 5]} ${-i * 15}) rotate(${[0, 7, -4, 3, -6][i % 5]} 170 236)`} />)}
      </g>
      <path stroke="#cfdddc" strokeWidth="8" strokeLinecap="round" d={`M170 ${230 - left * 15}V96`} />
    </ToyFrame>
  );
}
