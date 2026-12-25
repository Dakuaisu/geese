import { useEffect, useState } from 'react';
import { LETTERS_PER_TICK, TICK_MS } from '../play/speech';
import { playSound } from '../sound/player';
import type { SoundId } from '../sound/recipes';
import { isCalm } from './layout';

const LETTERS_PER_BLIP = 4;

type Props = {
  readonly text: string;
  readonly voice: SoundId;
  /** Already said, so it's all there from the start. */
  readonly instant?: boolean;
  /** How long the bubble takes to turn up. Nobody talks before that. */
  readonly after?: number;
};

/** Words that appear as they're said, with a blip for the voice. The space for the rest is kept, and any tap or key finishes it. */
export function Typed({ text, voice, instant = false, after = 0 }: Props) {
  const [said, setSaid] = useState(instant || isCalm() ? text.length : 0);
  useEffect(() => {
    if (instant) return undefined;
    let letters = 0;
    let timer: ReturnType<typeof setInterval> | undefined;
    const talk = () => {
      playSound(voice);
      if (isCalm()) return;
      timer = setInterval(() => {
        letters += LETTERS_PER_TICK;
        setSaid(letters);
        if (letters >= text.length) finish();
        else if (letters % LETTERS_PER_BLIP === 0) playSound(voice);
      }, TICK_MS);
    };
    const wait = setTimeout(talk, isCalm() ? 0 : after);
    const stop = () => {
      clearTimeout(wait);
      clearInterval(timer);
    };
    const finish = () => {
      stop();
      setSaid(text.length);
    };
    addEventListener('pointerdown', finish, { capture: true, once: true });
    addEventListener('keydown', finish, { capture: true, once: true });
    return () => {
      stop();
      removeEventListener('pointerdown', finish, { capture: true });
      removeEventListener('keydown', finish, { capture: true });
    };
  }, [text, voice, instant, after]);
  return (
    <>
      <span className="out-loud">{text}</span>
      <span aria-hidden="true">{text.slice(0, said)}<span className="unsaid">{text.slice(said)}</span></span>
    </>
  );
}
