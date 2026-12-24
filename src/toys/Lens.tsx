import { useEffect, useId, useMemo, useRef, useState, type PointerEvent } from 'react';
import { pictureOf } from './pictures';
import { ToyFrame, isMainButton, type ToyProps } from './toy';

type Point = { readonly x: number; readonly y: number };
const REST: Point = { x: 262, y: 236 };
const RADIUS = 58;
const LOOK_MS = 480;
/** If the player is still searching after this long, the lens finds the spot for them. */
const HELP_MS = 1100;

/** Drag it over the picture. The slip prints when the lens finds the spot, or by itself after two seconds. */
export function Lens({ claim, text, playing, play, finish, calm }: ToyProps) {
  const { plain, detail, spot } = useMemo(() => pictureOf(claim.id, text, claim.lie), [claim, text]);
  const lens = useId();
  const [at, setAt] = useState(REST);
  const [found, setFound] = useState(false);
  /** Where the lens is going by itself. Null while the player has hold of it. */
  const goal = useRef<Point | null>(null);
  const held = useRef(false);

  const near = Math.hypot(at.x - spot.x, at.y - spot.y) < 26;
  useEffect(() => { if (playing && near) setFound(true); }, [playing, near]);
  useEffect(() => {
    if (!found) return undefined;
    goal.current = spot;
    const timer = setTimeout(finish, LOOK_MS);
    return () => clearTimeout(timer);
  }, [found, finish, spot]);

  useEffect(() => {
    if (!playing) return undefined;
    if (calm) {
      setAt(spot);
      return undefined;
    }
    let frame = 0;
    const glide = () => {
      const to = goal.current;
      if (to) setAt((now) => ({ x: now.x + (to.x - now.x) * 0.13, y: now.y + (to.y - now.y) * 0.13 }));
      frame = requestAnimationFrame(glide);
    };
    if (!held.current) goal.current = spot;
    const help = setTimeout(() => { goal.current = spot; }, HELP_MS);
    frame = requestAnimationFrame(glide);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(help);
    };
  }, [playing, calm, spot]);

  const handlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (!isMainButton(event)) return;
      held.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const matrix = event.currentTarget.querySelector('svg')?.getScreenCTM();
      if (!held.current || found || !matrix) return;
      const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
      if (!playing && Math.hypot(x - at.x, y - at.y) > 4) play();
      goal.current = null;
      setAt({ x: Math.min(330, Math.max(10, x)), y: Math.min(290, Math.max(10, y)) });
    },
    onPointerUp() {
      if (!held.current) return;
      held.current = false;
      goal.current = spot;
      play();
    },
    onPointerCancel() {
      held.current = false;
      goal.current = spot;
    },
  };

  return (
    <ToyFrame name="lens" hint="Move the magnifier over it" describe="A picture, with a magnifier lying on it" box="0 0 340 300" playing={playing} play={play} drag={{ offset: { x: 0, y: 0 }, held: false, handlers }}>
      <defs><clipPath id={lens}><circle cx={at.x} cy={at.y} r={RADIUS} /></clipPath></defs>
      <rect width="340" height="300" rx="8" fill="#cfe8e4" />
      <g className="from-afar">{plain}</g>
      <g clipPath={`url(#${lens})`}><rect width="340" height="300" fill="#f6fbfa" />{playing ? detail : plain}</g>
      <g transform={`translate(${at.x} ${at.y})`}>
        <path stroke="#8a5a34" strokeWidth="18" strokeLinecap="round" d="M47 47l42 42" /><circle r={RADIUS + 4} fill="none" stroke="#ffcf33" strokeWidth="11" />
        <path fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" d="M-40-20c5-12 13-19 25-23" />
      </g>
    </ToyFrame>
  );
}
