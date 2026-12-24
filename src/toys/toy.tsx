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

type Offset = { readonly x: number; readonly y: number };

/** A finger, a pen or the left button. The right one opens a menu, and on a Mac so does the left one with Control held. */
export const isMainButton = ({ button, ctrlKey }: PointerEvent) => button === 0 && !ctrlKey;

/** Follows a finger or a mouse, in the units of the drawing. Letting go anywhere counts: the result never depends on skill. */
export function useDrag(onDrop: () => void) {
  const from = useRef<{ x: number; y: number; scale: number } | null>(null);
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
  const [held, setHeld] = useState(false);
  const drop = () => {
    if (!from.current) return;
    from.current = null;
    setHeld(false);
    setOffset({ x: 0, y: 0 });
    onDrop();
  };
  return {
    offset, held,
    handlers: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (!isMainButton(event)) return;
        const drawing = event.currentTarget.querySelector('svg')?.getScreenCTM();
        from.current = { x: event.clientX, y: event.clientY, scale: drawing?.a || 1 };
        setHeld(true);
        event.currentTarget.setPointerCapture(event.pointerId);
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        const start = from.current;
        if (start) setOffset({ x: (event.clientX - start.x) / start.scale, y: (event.clientY - start.y) / start.scale });
      },
      onPointerUp: drop,
      onPointerCancel: drop,
    },
  };
}
export type Drag = ReturnType<typeof useDrag>;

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

type FrameProps = {
  readonly name: string;
  /** What the player does, written on the toy. */
  readonly hint: string;
  /** What it looks like, for someone who can't see it. */
  readonly describe: string;
  readonly box: string;
  readonly playing: boolean;
  readonly play: () => void;
  readonly drag?: Drag;
  readonly children: ReactNode;
  /** Anything with words in it that need to wrap. */
  readonly over?: ReactNode;
};
export function ToyFrame({ name, hint, describe, box, playing, play, drag, children, over }: FrameProps) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <button
      ref={ref} className={`toy toy-${name}`} data-playing={playing || undefined} data-held={drag?.held || undefined}
      onClick={play} {...drag?.handlers}
    >
      <svg className="toy-art" viewBox={box} aria-hidden="true" style={cssVars({ '--dx': `${drag?.offset.x ?? 0}px`, '--dy': `${drag?.offset.y ?? 0}px` })}>{children}</svg>
      {over && <span className="toy-over" aria-hidden="true">{over}</span>}
      <span className="toy-hint">{hint}</span>
      <span className="out-loud">. {describe}.</span>
    </button>
  );
}
