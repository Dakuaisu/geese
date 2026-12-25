import { useEffect, useState } from 'react';
import { playSound } from '../sound/player';
import { Art } from '../ui/Art';
import { ToyFrame, useDrag, useSettled, type ToyProps } from './toy';

const REACH = { x: [-58, 58], y: [-116, 40] } as const;
/** Two rings and a click, like the sound. */
const RINGS_MS = 780;
const TYPING_MS = 380;

export function Phone(props: ToyProps) {
  const { text, byBrenda, playing, play, calm } = props;
  const drag = useDrag(play, REACH);
  useSettled(props, RINGS_MS + TYPING_MS);
  const [typed, setTyped] = useState(0);
  useEffect(() => {
    if (!playing) return undefined;
    const hush = playSound('phone');
    if (calm) {
      setTyped(text.length);
      return hush;
    }
    let letters = 0;
    let timer: ReturnType<typeof setInterval> | undefined;
    const answer = setTimeout(() => {
      const step = Math.max(1, Math.ceil(text.length / (TYPING_MS / 40)));
      timer = setInterval(() => {
        letters += step;
        setTyped(letters);
        if (letters % (step * 2) === 0) playSound(byBrenda ? 'speech-brenda' : 'speech-caller');
        if (letters >= text.length) clearInterval(timer);
      }, 40);
    }, RINGS_MS);
    return () => {
      hush();
      clearTimeout(answer);
      clearInterval(timer);
    };
  }, [playing, text, byBrenda, calm]);

  return (
    <ToyFrame
      name="phone" hint="Pick up the phone" describe="A telephone with a big receiver" box="0 0 340 300" {...{ playing, play, drag }}
      over={typed > 0 && (
        <span className="reply">
          {byBrenda && <span className="reply-by"><Art name="brenda" box="50 34 160 166" />Answered by Brenda (Preview)</span>}
          {text.slice(0, typed)}<span className="unsaid">{text.slice(typed)}</span>
        </span>
      )}
    >
      <path fill="#0f3a3e" d="M40 286h260v10H40z" />
      <path className="cord" fill="none" stroke="#dccba4" strokeWidth="7" strokeLinecap="round" d={playing ? 'M96 236c-60 0-60-40-34-56s18-30-4-34' : 'M96 236c-40 4-40-30-18-34s12-14 4-20'} />
      <g className="ringing"><g transform="translate(62 116) scale(1.2)"><use href="#phone-base" /></g></g>
      <g className="receiver"><g transform="translate(62 116) scale(1.2)"><use href="#phone-receiver" /></g></g>
      <g className="ring-lines" stroke="#ffcf33" strokeWidth="6" strokeLinecap="round"><path d="M52 118 34 104M44 142l-22-4M288 118l18-14M296 142l22-4" /></g>
    </ToyFrame>
  );
}
