export const timeText = (minutes: number) => `${Math.floor(minutes / 60)}:${String(Math.floor(minutes % 60)).padStart(2, '0')}`;

const HALF_DAY = 12 * 60;
const at = (minutes: number, radius: number) => {
  const angle = ((minutes % HALF_DAY) / HALF_DAY) * 2 * Math.PI;
  return `${(75 + Math.sin(angle) * radius).toFixed(2)} ${(75 - Math.cos(angle) * radius).toFixed(2)}`;
};
const wedge = (from: number, to: number, radius: number) => `M75 75 ${at(from, radius)}A${radius} ${radius} 0 ${to - from > HALF_DAY / 2 ? 1 : 0} 1 ${at(to, radius)}Z`;

type Props = { readonly now: number; readonly end: number; readonly cost?: number; readonly small?: boolean };

/** The pale wedge is the time left today. The darker slice is what the tool in hand would cost. */
export function Clock({ now, end, cost = 0, small = false }: Props) {
  const radius = small ? 62 : 55;
  const left = Math.max(0, end - now);
  return (
    <svg className={small ? 'clock small' : 'clock'} viewBox="0 0 150 150" aria-hidden="true">
      <circle cx="75" cy="75" r="69" fill="#fff" stroke="#221f1e" strokeWidth={small ? 14 : 9} />
      {left > 0 && <path fill="#ffe79a" d={wedge(now, end, radius)} />}
      {cost > 0 && left > 0 && <path fill="#e39a12" d={wedge(now, now + Math.min(cost, left), radius)} />}
      {!small && <path stroke="#221f1e" strokeWidth="4" strokeLinecap="round" d="M75 18v8M75 124v8M18 75h8M124 75h8" />}
      <path className="hand" stroke="#221f1e" strokeWidth={small ? 14 : 8} strokeLinecap="round" d="M75 75V42" style={{ transform: `rotate(${(now / HALF_DAY) * 360}deg)` }} />
      {!small && <path className="hand" stroke="#221f1e" strokeWidth="6" strokeLinecap="round" d="M75 75V30" style={{ transform: `rotate(${(now / 60) * 360}deg)` }} />}
      {!small && <circle cx="75" cy="75" r="6.500" fill="#f0642b" />}
    </svg>
  );
}
