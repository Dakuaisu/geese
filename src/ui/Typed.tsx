import { useEffect, useState } from 'react';
import { playSound } from '../sound/player';
import type { SoundId } from '../sound/recipes';
import { isCalm } from './layout';

const TICK_MS = 34;
const LETTERS_PER_TICK = 2;
const LETTERS_PER_BLIP = 4;

type Props = { readonly text: string; readonly voice: SoundId; /** Already said, so it's all there from the start. */ readonly instant?: boolean };

/** Words that appear as they're said, with a blip for the voice. The space for the rest is kept, and any tap or key finishes it. */
export function Typed({ text, voice, instant = false }: Props) {
  const [said, setSaid] = useState(instant || isCalm() ? text.length : 0);
  useEffect(() => {
    if (instant) return undefined;
    playSound(voice);
    if (isCalm()) return undefined;
    let letters = 0;
    const finish = () => {
      clearInterval(timer);
      setSaid(text.length);
    };
    const timer = setInterval(() => {
      letters += LETTERS_PER_TICK;
      setSaid(letters);
      if (letters >= text.length) finish();
      else if (letters % LETTERS_PER_BLIP === 0) playSound(voice);
    }, TICK_MS);
    addEventListener('pointerdown', finish, { capture: true, once: true });
    addEventListener('keydown', finish, { capture: true, once: true });
    return () => {
      clearInterval(timer);
      removeEventListener('pointerdown', finish, { capture: true });
      removeEventListener('keydown', finish, { capture: true });
    };
  }, [text, voice, instant]);
  return (
    <>
      <span className="out-loud">{text}</span>
      <span aria-hidden="true">{text.slice(0, said)}<span className="unsaid">{text.slice(said)}</span></span>
    </>
  );
}
