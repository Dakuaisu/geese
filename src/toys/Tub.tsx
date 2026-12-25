import { useEffect } from 'react';
import { playSound } from '../sound/player';
import { cssVars } from '../ui/Art';
import { ToyFrame, useDrag, useSettled, type ToyProps } from './toy';

type Fate = 'floats' | 'sinks' | 'upside-down' | 'melts';
const DUCKS = 20;
const REACH = { x: [-34, 200], y: [0, 205] } as const;
const SETTLES_MS = 1170;

function fateOf(id: string, lie: boolean, i: number, floating: number): Fate {
  if (id === 'floats') return i < floating ? 'floats' : 'sinks';
  if (id === 'upright' && lie) return 'upside-down';
  if (id === 'melt' && lie) return 'melts';
  return 'floats';
}

/** Two rows of ten. The ones that float are along the top, and the ones that don't are along the bottom. */
function resting(fate: Fate, i: number): { x: number; y: number; turn: number } {
  const x = 66 + (i % 10) * 22 + (i >= 10 ? 9 : 0);
  const wobble = ((i * 53) % 17) - 8;
  if (fate === 'sinks') return { x, y: 250 - (i % 3) * 7, turn: 70 + wobble * 5 };
  if (fate === 'upside-down') return { x, y: 140 + (i >= 10 ? 6 : -4), turn: 180 + wobble };
  if (fate === 'melts') return { x: 170, y: 140, turn: 0 };
  return { x, y: 132 + (i >= 10 ? 6 : -4), turn: wobble };
}

function Ducks({ id, lie, text }: { readonly id: string; readonly lie: boolean; readonly text: string }) {
  const floating = Number(/(\d+) floating/.exec(text)?.[1] ?? DUCKS);
  // Mix them up, so the ones that sink don't all fall out of the crate first.
  const order = Array.from({ length: DUCKS }, (_, i) => (i * 7) % DUCKS);
  return order.map((i, turn) => {
    const fate = fateOf(id, lie, i, floating);
    const { x, y, turn: rotate } = resting(fate, i);
    return (
      <g key={i} className="bath-duck" data-fate={fate} style={cssVars({ '--x': `${x}px`, '--y': `${y}px`, '--r': `${rotate}deg`, '--wait': `${turn * (id === 'melt' ? 16 : 22)}ms` })}>
        <g className="bob" transform="translate(-19 -17) scale(.31)"><use href="#duck" /></g>
      </g>
    );
  });
}

export function Tub(props: ToyProps) {
  const { claim, text, playing, play } = props;
  const drag = useDrag(play, REACH);
  useSettled(props, SETTLES_MS);
  const { id, lie } = claim;
  const wholeBox = id === 'box';
  useEffect(() => {
    if (!playing) return undefined;
    playSound('splash');
    const timers = [250, 500, 800].map((ms, i) => setTimeout(() => playSound(i === 1 ? 'duck' : 'splash'), ms));
    return () => { for (const timer of timers) clearTimeout(timer); };
  }, [playing]);

  return (
    <ToyFrame name="tub" hint={wholeBox ? 'Drop it in the bath' : 'Tip them in the bath'} describe="A bathtub full of water, with a crate of ducks above it" box="0 0 340 300" {...{ playing, play, drag }}>
      <path fill="#e6f6f8" d="M38 104h264v104c0 40-20 62-60 62H98c-40 0-60-22-60-62Z" />
      <path className="water" data-stained={(playing && id === 'paint' && lie) || undefined} data-soup={(playing && wholeBox && lie) || undefined} fill="#6fc3cb" d="M38 140c15-9 24 6 38 0s24 6 38 0 24 6 38 0 24 6 38 0 24 6 38 0 24 6 38 0 22 4 36 0v68c0 40-20 62-60 62H98c-40 0-60-22-60-62Z" />
      {id === 'melt' && <g className="steam" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round"><path d="M96 96c-12-14 12-22 0-38" /><path d="M250 92c-12-14 12-22 0-38" /></g>}
      {playing && !wholeBox && <g className={id === 'paint' && lie ? 'ducks pale' : 'ducks'}><Ducks {...{ id, lie, text }} /></g>}
      {playing && id === 'melt' && lie && <g className="big-duck"><g transform="translate(-72 -92) scale(1.25)"><use href="#duck" /></g></g>}
      {playing && wholeBox && (
        <g className="sunk-box" data-soup={lie || undefined}><g transform="translate(-55 -40) scale(1.1)"><use href="#crate" /></g></g>
      )}
      {playing && wholeBox && !lie && <g className="bubbles" fill="#e6f6f8"><circle cx="120" cy="190" r="6" /><circle cx="224" cy="200" r="8" /><circle cx="236" cy="172" r="5" /></g>}
      <path fill="none" stroke="#fff" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" d="M20 104h18v104c0 40 20 62 60 62h144c40 0 60-22 60-62V104h18" />
      <path fill="#cfdddc" d="M92 278h28l-8 16H86zM220 278h28l6 16h-26z" />
      <g className="tipping" data-gone={(playing && wholeBox) || undefined} data-tipped={(playing && !wholeBox) || undefined}>
        {!wholeBox && !playing && <g transform="translate(-22 -66) scale(.42)"><use href="#duck" /><use href="#duck" x="-70" y="8" /></g>}
        <g transform="translate(-52 -40)"><use href="#crate" /></g>
      </g>
    </ToyFrame>
  );
}
