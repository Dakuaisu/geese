import { useEffect } from 'react';
import { playSound } from '../sound/player';
import { ToyFrame, useDrag, useSettled, useSteps, type ToyProps } from './toy';

const FLICKS = 6;
const EACH_MS = 150;
const STANDS_UP_MS = 260;
/** How far to drag for each card, in the units of the drawing. */
const PER_CARD = 22;
const nothingThere = /^Nothing under|is empty\.$/;

/** Cards fall forward and stop at the right one, or at a gap. */
export function Cards(props: ToyProps) {
  const { text, playing, play, calm } = props;
  const drag = useDrag(play);
  // Dragging goes through all but the last one, and playing carries on from there.
  const dragged = Math.min(FLICKS - 1, Math.floor(Math.hypot(drag.offset.x, drag.offset.y) / PER_CARD));
  const left = FLICKS - dragged;
  const step = useSteps(playing, left + 1, EACH_MS, calm);
  useSettled(props, left * EACH_MS + STANDS_UP_MS);
  const down = step < 0 ? dragged - 1 : dragged + step;
  const there = down >= FLICKS;
  const gap = nothingThere.test(text);
  useEffect(() => { if (down >= 0 && down < FLICKS) playSound('flick'); }, [down]);

  return (
    <ToyFrame
      name="cards" hint="Flick through the drawer" describe="A drawer full of library cards" box="0 0 340 300" {...{ playing, play, drag }}
      over={there && !gap && <span className="found-card">{text}</span>}
    >
      <path fill="#6e4526" d="M34 116h272l22 60H12Z" /><path fill="#4a2f1b" d="M50 124h240l14 44H36Z" />
      {Array.from({ length: 5 }, (_, i) => <path key={`back${i}`} fill={i % 2 ? '#fff' : '#f3e9d2'} d={`M${66 - i * 1.5} ${74 + i * 9}h${208 + i * 3}v90H${66 - i * 1.5}Z`} opacity={there && gap && i > 2 ? 0 : 1} />)}
      {there && gap && <g><path fill="#4a2f1b" d="M52 128h236v44H52z" /><path fill="none" stroke="#c99a5b" strokeWidth="4" strokeDasharray="10 9" d="M66 96h208v78H66z" /><path fill="none" stroke="#e7c994" strokeWidth="2" d="M286 120l-26 26M286 120v30M286 120h-32M286 134c-8 0-12-6-14-14" /></g>}
      {Array.from({ length: FLICKS }, (_, i) => (
        <g key={i} className="index-card" data-down={down >= i || undefined}>
          <path fill={i % 2 ? '#f3e9d2' : '#fff'} d={`M${58 - (FLICKS - i)} ${104 + (FLICKS - i) * 4}h${224 + (FLICKS - i) * 2}v92H${58 - (FLICKS - i)}Z`} /><path stroke="#c8321f" strokeWidth="3" d={`M${76} ${128 + (FLICKS - i) * 4}h188`} /><path stroke="#9fb4b3" strokeWidth="3" d={`M76 ${142 + (FLICKS - i) * 4}h188M76 ${156 + (FLICKS - i) * 4}h120`} />
        </g>
      )).reverse()}
      <path fill="#8a5a34" d="M12 176h316v104c0 6-4 10-10 10H22c-6 0-10-4-10-10Z" /><path fill="#a06c42" d="M28 192h284v82H28z" />
      <rect x="116" y="206" width="108" height="30" rx="3" fill="#f3e9d2" /><path fill="none" stroke="#d9a441" strokeWidth="10" strokeLinecap="round" d="M140 252c10 11 50 11 60 0" />
    </ToyFrame>
  );
}
