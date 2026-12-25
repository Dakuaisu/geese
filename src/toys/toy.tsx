// What all eight toys share. Each one can be dragged, or played with a single tap or the Enter key.
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import type { Claim, WorkerId } from '../engine/content';
import { cssVars } from '../ui/Art';

export type ToyProps = {
  readonly claim: Claim;
  /** What the tool shows. The slip will say the same. */
  readonly text: string;
  readonly byBrenda: boolean;
  readonly who: WorkerId | 'chip';
  readonly playing: boolean;
  /** Playing is what moves the clock. Calling it again does nothing. */
  readonly play: () => void;
  /** Print the slip now, without waiting for the rest. */
  readonly finish: () => void;
  readonly calm: boolean;
};

export type Point = { readonly x: number; readonly y: number };
/** How far something can go from where it rests, least and most, so it stays in the picture. */
type Reach = { readonly x: readonly [number, number]; readonly y: readonly [number, number] };

const START: Point = { x: 0, y: 0 };
export const between = (value: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, value));

/** A finger, a pen or the left button. The right one opens a menu, and on a Mac so does the left one with Control held. */
export const isMainButton = ({ button, ctrlKey }: PointerEvent) => button === 0 && !ctrlKey;

/** Where a finger or a mouse is, in the units of the drawing. */
export function inDrawing(event: PointerEvent<HTMLElement>): Point | null {
  const matrix = event.currentTarget.querySelector('svg')?.getScreenCTM();
  return matrix ? new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()) : null;
}

/** Follows a finger or a mouse. Letting go anywhere counts: the result never depends on skill. What was held stays where it was let go, and plays from there. */
export function useDrag(onDrop: () => void, reach?: Reach) {
  const [{ from, to }, setPath] = useState({ from: START, to: START });
  const [held, setHeld] = useState(false);
  const moved: Point = { x: to.x - from.x, y: to.y - from.y };
  const follow = (event: PointerEvent<HTMLElement>) => {
    const at = held && inDrawing(event);
    if (at) setPath({ from, to: at });
  };
  const drop = () => {
    if (!held) return;
    setHeld(false);
    onDrop();
  };
  return {
    held, from, to,
    offset: reach ? { x: between(moved.x, reach.x), y: between(moved.y, reach.y) } : moved,
    handlers: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        const at = isMainButton(event) && inDrawing(event);
        if (!at) return;
        setPath({ from: at, to: at });
        setHeld(true);
        event.currentTarget.setPointerCapture(event.pointerId);
      },
      onPointerMove: follow,
      onPointerUp(event: PointerEvent<HTMLElement>) {
        follow(event);
        drop();
      },
      onPointerCancel: drop,
    },
  };
}

/** Counts through the parts of a toy while it plays: -1 before it starts, then 0, 1, 2 and so on. */
export function useSteps(playing: boolean, count: number, ms: number, calm: boolean): number {
  const [step, setStep] = useState(-1);
  useEffect(() => {
    if (!playing) return undefined;
    if (calm) {
      setStep(count - 1);
      return undefined;
    }
    setStep(0);
    const timers = Array.from({ length: count - 1 }, (_, i) => setTimeout(() => setStep(i + 1), ms * (i + 1)));
    return () => { for (const timer of timers) clearTimeout(timer); };
  }, [playing, count, ms, calm]);
  return step;
}

/** Long enough to look at what the toy showed, before the slip takes over. */
export const LOOK_MS = 650;

/** Every toy says how long it takes to settle, and it's put away once there's been time to look. With less motion it's all there from the start, and the session keeps the time. */
export function useSettled({ playing, calm, finish }: ToyProps, ms: number) {
  useEffect(() => {
    if (!playing || calm) return undefined;
    const timer = setTimeout(finish, ms + LOOK_MS);
    return () => clearTimeout(timer);
  }, [playing, calm, finish, ms]);
}

type FrameProps = {
  readonly name: string;
  /** What the player does, written on the toy. */
  readonly hint: string;
  /** What it looks like, for someone who can't see it. */
  readonly describe: string;
  readonly box: string;
  readonly playing: boolean;
  readonly play: () => void;
  readonly drag?: Pick<ReturnType<typeof useDrag>, 'held' | 'handlers'> & { readonly offset?: Point };
  /** A press doesn't hurry it along, because it can be picked up again. */
  readonly regrab?: boolean;
  readonly children: ReactNode;
  /** Anything with words in it that need to wrap. */
  readonly over?: ReactNode;
};
export function ToyFrame({ name, hint, describe, box, playing, play, drag, regrab, children, over }: FrameProps) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <button
      ref={ref} className={`toy toy-${name}`} data-playing={playing || undefined} data-held={drag?.held || undefined} data-regrab={regrab || undefined}
      onClick={play} {...drag?.handlers}
    >
      <svg className="toy-art" viewBox={box} aria-hidden="true" style={cssVars({ '--dx': `${drag?.offset?.x ?? 0}px`, '--dy': `${drag?.offset?.y ?? 0}px` })}>{children}</svg>
      {over && <span className="toy-over" aria-hidden="true">{over}</span>}
      <span className="toy-hint">{hint}</span>
      <span className="out-loud">. {describe}.</span>
    </button>
  );
}
