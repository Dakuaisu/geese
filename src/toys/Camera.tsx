import { useEffect, useState } from 'react';
import { playSound } from '../sound/player';
import { cssVars } from '../ui/Art';
import { Footage, stopsAt } from './footage';
import { ToyFrame, useDrag, useSettled, type Point, type ToyProps } from './toy';

const RUNS_MS = 1150;
const DIAL: Point = { x: 170, y: 254 };
const angleOf = ({ x, y }: Point) => (Math.atan2(y - DIAL.y, x - DIAL.x) * 180) / Math.PI;
const turnBetween = (from: Point, to: Point) => ((((angleOf(to) - angleOf(from)) % 360) + 540) % 360) - 180;

/** Eight times normal speed, until the frame that matters. */
export function Camera(props: ToyProps) {
  const { claim, text, who, playing, play, calm } = props;
  const drag = useDrag(play);
  useSettled(props, RUNS_MS);
  const [stopped, setStopped] = useState(false);
  const [minutes, setMinutes] = useState(0);
  const running = playing && !stopped;
  useEffect(() => {
    if (!playing) return undefined;
    const hush = playSound('camera');
    const timer = setTimeout(() => setStopped(true), calm ? 0 : RUNS_MS);
    return () => {
      hush();
      clearTimeout(timer);
    };
  }, [playing, calm]);
  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => setMinutes((now) => now + 17), 50);
    return () => clearInterval(timer);
  }, [running]);
  const clock = `${String(8 + Math.floor(minutes / 60) % 16).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

  return (
    <ToyFrame name="camera" hint="Turn the dial" describe="A small television with a dial, showing nothing but static" box="0 0 340 300" {...{ playing, play, drag }}>
      <rect x="6" y="4" width="328" height="286" rx="18" fill="#3a3f47" />
      <svg x="20" y="18" width="300" height="200" viewBox="0 0 300 200" className="screen" data-running={running || undefined}>
        <rect width="300" height="200" fill="#8c9b98" />
        {playing && <g className="footage"><Footage id={claim.id} say={claim.say} text={text} lie={claim.lie} who={who} /></g>}
        <g className="static" data-on={!stopped || undefined} fill="#fff">
          {Array.from({ length: 130 }, (_, i) => <rect key={i} x={(i * 97) % 300} y={(i * 61 + (i % 7) * 13) % 200} width={4 + (i % 5) * 5} height="2.500" opacity={0.25 + (i % 4) * 0.2} />)}
        </g>
        <path className="scanlines" stroke="#1c2b2b" strokeWidth="1" opacity=".13" d={Array.from({ length: 50 }, (_, i) => `M0 ${i * 4 + 1}h300`).join('')} />
        <g fontWeight="700" fontSize="15" fill="#fff" stroke="#1c2b2b" strokeWidth="3" paintOrder="stroke">
          <text x="10" y="21">Camera 2</text>
          {playing && <text x="290" y="21" textAnchor="end">{stopped ? stopsAt(text) : clock}</text>}
          {running && <text x="10" y="191">x8</text>}
        </g>
      </svg>
      <circle cx="170" cy="254" r="28" fill="#22262c" />
      <g className="dial" style={cssVars({ '--turn': `${turnBetween(drag.from, drag.to)}deg` })}><circle cx="170" cy="254" r="23" fill="#8c939e" /><path stroke="#fff" strokeWidth="5" strokeLinecap="round" d="M170 236v11" /></g>
      <circle cx="286" cy="254" r="8" fill={playing ? '#e0452f' : '#5b3a36'} /><g fill="#22262c"><rect x="40" y="246" width="54" height="5" rx="2" /><rect x="40" y="256" width="54" height="5" rx="2" /></g>
    </ToyFrame>
  );
}
