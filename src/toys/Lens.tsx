import { useEffect, useId, useMemo, useRef, useState, type PointerEvent } from 'react';
import { pictureOf } from './pictures';
import { LOOK_MS, ToyFrame, between, inDrawing, isMainButton, type Point, type ToyProps } from './toy';

const REST: Point = { x: 262, y: 236 };
const RADIUS = 58;
/** If the player is still searching after this long, the lens finds the spot for them. */
const HELP_MS = 950;
/** How closely it follows a finger, and how gently it goes by itself. After this long, a third of the way is left. */
const FOLLOW_MS = 35;
const GLIDE_MS = 120;

/** Moves towards a goal, a little more every frame and just as fast on every screen, and stops when it's there. */
function useGlide(start: Point) {
  const [at, setAt] = useState(start);
  const moving = useRef({ at: start, goal: start, ms: GLIDE_MS, time: 0, frame: 0 });
  useEffect(() => {
    const now = moving.current;
    return () => cancelAnimationFrame(now.frame);
  }, []);
  const glide = (time: number) => {
    const now = moving.current;
    const share = 1 - Math.exp(Math.min(0, now.time - time) / now.ms);
    now.time = time;
    now.at = { x: now.at.x + (now.goal.x - now.at.x) * share, y: now.at.y + (now.goal.y - now.at.y) * share };
    if (Math.hypot(now.goal.x - now.at.x, now.goal.y - now.at.y) < 0.5) now.at = now.goal;
    now.frame = now.at === now.goal ? 0 : requestAnimationFrame(glide);
    setAt(now.at);
  };
  const go = (goal: Point, ms: number) => {
    const now = moving.current;
    now.goal = goal;
    now.ms = ms;
    if (now.frame) return;
    now.time = performance.now();
    now.frame = requestAnimationFrame(glide);
  };
  return { at, go };
}

/** The glass and its handle, which goes down and to the right. */
const isOn = (lens: Point, at: Point) => Math.hypot(at.x - lens.x - 22, at.y - lens.y - 22) < 100;

/** Drag it over the picture. The slip prints when the lens finds the spot, or by itself within two seconds. */
export function Lens({ claim, text, playing, play, finish, calm }: ToyProps) {
  const { plain, detail, spot } = useMemo(() => pictureOf(claim.id, text, claim.lie), [claim, text]);
  const lens = useId();
  const { at, go } = useGlide(REST);
  const goToSpot = () => go(spot, calm ? 1 : GLIDE_MS);
  const [found, setFound] = useState(false);
  /** Where it was pressed, and how far the middle of the lens was from there. */
  const hold = useRef<{ readonly press: Point; readonly grip: Point } | null>(null);

  const near = Math.hypot(at.x - spot.x, at.y - spot.y) < 26;
  useEffect(() => { if (playing && near) setFound(true); }, [playing, near]);
  useEffect(() => {
    if (!found) return undefined;
    goToSpot();
    const timer = setTimeout(finish, LOOK_MS);
    return () => clearTimeout(timer);
  }, [found, finish]);
  useEffect(() => {
    if (!playing) return undefined;
    if (!hold.current) goToSpot();
    const help = setTimeout(() => {
      hold.current = null;
      goToSpot();
    }, HELP_MS);
    return () => clearTimeout(help);
  }, [playing]);

  const letGo = () => {
    if (!hold.current) return;
    hold.current = null;
    play();
    goToSpot();
  };
  const handlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      const press = !found && isMainButton(event) && inDrawing(event);
      if (!press) return;
      // Holding the lens keeps it the way it was picked up. Anywhere else, it comes to the finger.
      hold.current = { press, grip: isOn(at, press) ? { x: at.x - press.x, y: at.y - press.y } : { x: 0, y: 0 } };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const held = hold.current;
      const now = held && !found && inDrawing(event);
      if (!now || (!playing && Math.hypot(now.x - held.press.x, now.y - held.press.y) < 4)) return;
      play();
      go({ x: between(now.x + held.grip.x, [10, 330]), y: between(now.y + held.grip.y, [10, 290]) }, FOLLOW_MS);
    },
    onPointerUp: letGo,
    onPointerCancel: letGo,
  };

  return (
    <ToyFrame name="lens" hint="Move the magnifier over it" describe="A picture, with a magnifier lying on it" box="0 0 340 300" playing={playing} play={play} drag={{ held: false, handlers }} regrab={!found}>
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
