import { useEffect } from 'react';
import { playSound } from '../sound/player';
import { ToyFrame, useSettled, useSteps, type ToyProps } from './toy';

const LIGHTS = 6;
/** One light for every blip in the sound. */
const EACH_MS = 170;
/** The button doesn't show the result, so there's less to look at once the last light is on. */
const SETTLES_MS = 800;

/** It goes down with a clunk, and lights blink along the front. They're all the same colour, so they give nothing away. */
export function TestButton(props: ToyProps) {
  const { playing, play, calm } = props;
  const step = useSteps(playing, LIGHTS + 1, EACH_MS, calm);
  useSettled(props, SETTLES_MS);
  useEffect(() => (playing ? playSound('test') : undefined), [playing]);
  return (
    <ToyFrame name="test" hint="Press it" describe="A big red button on a grey box" box="0 0 340 300" {...{ playing, play }}>
      <path fill="#0f3a3e" d="M20 284h300v10H20z" />
      <g transform="translate(26 18) scale(1.6)"><use href="#bench-box" /></g>
      <path fill="#47546d" d="M94 118c0-14 34-24 76-24s76 10 76 24-34 26-76 26-76-12-76-26Z" />
      <g className="big-button"><g transform="translate(26 6) scale(1.6)"><use href="#bench-button" /></g></g>
      <rect x="66" y="176" width="208" height="38" rx="7" fill="#22262c" />
      <text x="170" y="201" textAnchor="middle" fontSize="18" fontWeight="700" fill="#fff">{step < 0 ? 'Ready' : step < LIGHTS ? 'Testing' : 'Printing'}</text>
      {Array.from({ length: LIGHTS }, (_, i) => <circle key={i} cx={82 + i * 35.2} cy="236" r="10" fill={step > i ? '#ffcf33' : '#3a4358'} />)}
    </ToyFrame>
  );
}
