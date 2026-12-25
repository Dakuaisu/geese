import { useEffect } from 'react';
import type { Claim } from '../engine/content';
import { playSound } from '../sound/player';
import { cssVars } from '../ui/Art';
import { ToyFrame, useDrag, useSettled, useSteps, type ToyProps } from './toy';

type Reading = { readonly amount: number; readonly unit: 'kg' | 'g' };

/** How many things in the text were put on the scale. The rest of the numbers are only there to compare with. */
const WEIGHED: Readonly<Record<string, number>> = { full: 3, bigger: 2 };

function readings(id: string, text: string): readonly Reading[] {
  const found = [...text.matchAll(/([\d.]+) (kg|g)\b/g)].map(([, amount, unit]): Reading => ({ amount: Number(amount), unit: unit === 'kg' ? 'kg' : 'g' }));
  return found.slice(0, WEIGHED[id] ?? 1);
}

/** What the dial goes up to. It depends on what the worker says, never on what's really there. Anything heavier pins the needle. */
function dialFor({ id, say }: Claim, unit: Reading['unit'] | undefined): number {
  if (unit === 'g') return 120;
  const ducks = id === 'packed' ? Number(/\d+/.exec(say)?.[0]) : 0;
  return ducks > 240 ? 24 : 12;
}

const SWEEP = 270;
const angle = (part: number) => part * SWEEP - SWEEP / 2;
const dial = (part: number, radius: number) => {
  const a = (angle(part) * Math.PI) / 180;
  return { x: 170 + Math.sin(a) * radius, y: 226 - Math.cos(a) * radius };
};

function Load({ id, step, broken }: { readonly id: string; readonly step: number; readonly broken: boolean }) {
  switch (id) {
    case 'weight': return <use href="#duck" x="-60" y="-104" />;
    case 'bigger': return step <= 0
      ? <g transform="translate(-42 -74) scale(.7)"><use href="#duck" /></g>
      : <g transform="translate(-66 -114) scale(1.1)"><use href="#duck" /></g>;
    case 'full': return <g transform="translate(-40 -60) scale(.8)"><use href="#crate" /></g>;
    case 'holds': return (
      <g className="holding" data-broken={broken || undefined}>
        <g transform="translate(-55 -78) scale(1.1 1.05)"><use href="#crate" /></g>
        <path fill="#3a3f47" d="M-30-112h60l6 34h-72z" /><path fill="none" stroke="#3a3f47" strokeWidth="7" d="M-12-112c0-16 24-16 24 0" />
      </g>
    );
    default: return <g transform="translate(-62 -92) scale(1.24)"><use href="#crate" /></g>;
  }
}

const REACH = { x: [-10, 205], y: [-22, 150] } as const;
/** How long the needle swings for when there's one thing to weigh. With two or three, each is quicker, but it still settles before the next one lands. */
const SWINGS_MS = 780;
const paces = [1, 0.66, 0.5] as const;
const CRUMPLES_MS = 1000;

export function Scale(props: ToyProps) {
  const { claim, text, playing, play, calm } = props;
  const drag = useDrag(play, REACH);
  const weighed = readings(claim.id, text);
  const pace = paces[weighed.length - 1] ?? 1;
  const swing = SWINGS_MS * pace;
  const step = useSteps(playing, weighed.length, swing + 10, calm);
  const breaks = claim.id === 'holds' && claim.lie;
  useSettled(props, breaks ? CRUMPLES_MS : (weighed.length - 1) * (swing + 10) + swing);
  const reading = weighed[Math.max(0, step)];
  const most = dialFor(claim, reading?.unit);
  const part = step < 0 || !reading ? 0 : Math.min(1, reading.amount / most);
  useEffect(() => { if (step >= 0) playSound('scale'); }, [step]);

  return (
    <ToyFrame name="scale" hint="Put it on the scale" describe="A shop scale with a round dial, and something heavy next to it" box="0 0 340 300" {...{ playing, play, drag }}>
      <g style={cssVars({ '--pace': pace })}>
      <path fill="#0f3a3e" d="M20 288h300v10H20z" />
      <g className="plate" key={`plate${step}`} data-down={step >= 0 || undefined}>
        <rect x="52" y="128" width="236" height="16" rx="8" fill="#f4f7f6" /><rect x="154" y="142" width="32" height="26" fill="#9fb4b3" />
      </g>
      <path fill="#f0642b" d="M88 160h164c14 0 22 8 25 22l12 90c1 10-5 18-16 18H67c-11 0-17-8-16-18l12-90c3-14 11-22 25-22Z" />
      <circle cx="170" cy="226" r="56" fill="#fff" />
      {Array.from({ length: 13 }, (_, i) => {
        const inner = dial(i / 12, i % 3 ? 48 : 44);
        const outer = dial(i / 12, 52);
        return <path key={i} stroke="#221f1e" strokeWidth={i % 3 ? 1.5 : 3} d={`M${inner.x} ${inner.y}L${outer.x} ${outer.y}`} />;
      })}
      {[0, 3, 6, 9, 12].map((i) => {
        const { x, y } = dial(i / 12, 34);
        return <text key={i} x={x} y={y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#221f1e">{Math.round((most * i) / 12)}</text>;
      })}
      <path className="needle" stroke="#c8321f" strokeWidth="5" strokeLinecap="round" d="M170 226v-42" style={{ transform: `rotate(${angle(part)}deg)` }} />
      <circle cx="170" cy="226" r="7" fill="#221f1e" />
      {/* The next one hops on from beside the scale, wherever the first was dropped from. */}
      <g className="load" key={Math.max(0, step)} data-on={step >= 0 || undefined} style={step > 0 ? cssVars({ '--dx': '0px', '--dy': '0px' }) : undefined}>
        <Load id={claim.id} step={step} broken={breaks && step >= 0} />
      </g>
      {reading && step >= 0 && <text className="reading" key={step} x="296" y="60" textAnchor="end">{reading.amount} {reading.unit}</text>}
      </g>
    </ToyFrame>
  );
}
