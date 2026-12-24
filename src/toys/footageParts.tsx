// People and furniture for the security camera, in a 300 x 200 frame. The floor is at 164.
import type { ReactNode } from 'react';
import type { WorkerId } from '../engine/content';

export const DARK = '#2f3a3a';
export const MID = '#7b9a93';
export const PALE = '#e4efec';
export const FLOOR = 164;

type PersonProps = {
  readonly x: number;
  readonly y?: number;
  readonly size?: number;
  readonly pose?: 'stand' | 'wave' | 'run' | 'hold' | 'sit' | 'asleep';
  readonly mood?: 'happy' | 'sad' | 'plain';
  readonly flip?: boolean;
  readonly className?: string;
  readonly children?: ReactNode;
};

const arms: Readonly<Record<NonNullable<PersonProps['pose']>, string>> = {
  stand: 'M-12-44l-7 24M12-44l7 24', wave: 'M-12-44l-7 24M12-44 24-70', run: 'M-10-42l-17 9 8 10M10-42l17-5 4-13',
  hold: 'M-12-42l10 14h12M12-42 22-28', sit: 'M-12-42l6 17M12-42 16-26', asleep: 'M-12-34l-8 14M12-34 22-20',
};
const legs: Readonly<Record<NonNullable<PersonProps['pose']>, string>> = {
  stand: 'M-6-18V0M6-18V0', wave: 'M-6-18V0M6-18V0', hold: 'M-6-18V0M6-18V0', run: 'M-4-18l-15 9-8-6M4-18l13 10-2 9', sit: 'M-6-16h16V0M4-16h16V0', asleep: 'M-6-16h16V0M4-16h16V0',
};
const mouths = { happy: 'M-5-61c2 5 8 5 10 0', sad: 'M-5-57c2-5 8-5 10 0', plain: 'M-4-59h8' } as const;

export function Person({ x, y = FLOOR, size = 1, pose = 'stand', mood = 'plain', flip = false, className, children }: PersonProps) {
  const down = pose === 'asleep' ? 10 : 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -size : size} ${size})`}>
      <g className={className}>
        <path fill="none" stroke={DARK} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" d={legs[pose]} />
        <rect x="-13" y={-50 + down} width="26" height={36 - down} rx="9" fill="#5c7a74" />
        <path fill="none" stroke="#5c7a74" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" d={arms[pose]} />
        <g className="head">
          <circle cx="0" cy={-64 + down} r="12" fill="#f3e9d2" />
          <g transform={`translate(0 ${down})`}>
            {pose === 'asleep' ? <path fill="none" stroke={DARK} strokeWidth="2" strokeLinecap="round" d="M-7-65c1 2 4 2 5 0M2-65c1 2 4 2 5 0" /> : <g fill={DARK}><circle cx="-4" cy="-66" r="1.700" /><circle cx="4" cy="-66" r="1.700" /></g>}
            <path fill="none" stroke={DARK} strokeWidth="2" strokeLinecap="round" d={mouths[mood]} />
          </g>
        </g>
        {children}
      </g>
    </g>
  );
}

const chairColour = '#5c7a74';
export function Machine({ who, x, size = 0.42, flip = false, className }: { readonly who: WorkerId | 'chip'; readonly x: number; readonly size?: number; readonly flip?: boolean; readonly className?: string }) {
  const id = who === 'chip' ? 'susan' : who;
  return (
    <g transform={`translate(${x} ${FLOOR + 2}) scale(${flip ? -size : size} ${size}) translate(-130 -296)`} style={{ '--c': chairColour } as React.CSSProperties}>
      <g className={className}><use href="#chair" /><use href={`#${id}`} /></g>
    </g>
  );
}

export const Table = ({ x, w = 80 }: { readonly x: number; readonly w?: number }) => <path fill={DARK} d={`M${x} 122h${w}v8h-8v34h-7v-34h-${w - 30}v34h-7v-34h-8Z`} />;
export const Crate = ({ x, y = FLOOR, s = 0.5 }: { readonly x: number; readonly y?: number; readonly s?: number }) => <g transform={`translate(${x} ${y - 74 * s}) scale(${s})`}><use href="#crate" /></g>;
export const DoorWay = ({ x, w = 56, h = 104, open = false }: { readonly x: number; readonly w?: number; readonly h?: number; readonly open?: boolean }) => (
  <g transform={`translate(${x} ${FLOOR - h})`}>
    <rect x="-5" y="-5" width={w + 10} height={h + 5} fill={DARK} /><rect width={w} height={h} fill={open ? PALE : MID} />
    {open ? <path fill={MID} d={`M0 0l16 10v${h - 4}L0 ${h}Z`} /> : <circle cx={w - 9} cy={h * 0.55} r="4" fill={PALE} />}
  </g>
);
export const Bin = ({ x, y = FLOOR, tilt = 0 }: { readonly x: number; readonly y?: number; readonly tilt?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt})`}><path fill="#4b5f5b" d="M-19-50h38l-5 50h-28Z" /><rect x="-23" y="-58" width="46" height="9" rx="4" fill={DARK} /><path stroke={MID} strokeWidth="3" d="M-8-42l2 34M8-42 6-8" /></g>
);
export const Sky = ({ ground = FLOOR }: { readonly ground?: number }) => <><rect width="300" height="200" fill={PALE} /><path fill="#9fbab4" d={`M0 ${ground}h300v60H0Z`} /></>;
export const Room = () => <><rect width="300" height="200" fill="#b9d1cb" /><path fill="#93b1aa" d={`M0 ${FLOOR}h300v40H0Z`} /><path stroke="#a9c4bd" strokeWidth="3" d="M0 140h300" /></>;
export const Words = ({ x, y, size = 14, children }: { readonly x: number; readonly y: number; readonly size?: number; readonly children: ReactNode }) => <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="700" fill={DARK}>{children}</text>;
