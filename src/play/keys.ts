import { useEffect, useRef } from 'react';
import type { ToolId } from '../engine/content';
import { toolsToday, type Slot } from '../engine';
import { switchSound } from '../sound/player';
import type { Session } from './session';
import { toolKeys } from '../desk/Shelf';

const claimKeys: Readonly<Record<string, Slot>> = { 1: 0, 2: 1, 3: 2 };
const toolFor = new Map(Object.entries(toolKeys).map(([tool, key]) => [key.toLowerCase(), tool as ToolId]));

const isTyping = ({ target, key }: KeyboardEvent) => target instanceof HTMLInputElement && target.type === 'text' && key !== 'Tab';

/** M mutes everywhere. Keys are drawn on things once somebody has used the keyboard, and typing a name isn't that. */
export function watchKeyboard() {
  addEventListener('keydown', (event) => {
    // Browsers press a button again and again while Enter is held on it.
    if (event.repeat && event.key === 'Enter') event.preventDefault();
    if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event)) return;
    document.documentElement.dataset['keys'] = '';
    if (event.key.toLowerCase() === 'm' && !event.repeat) switchSound();
  });
}

const buttonOf = (target: EventTarget | null) => (target instanceof Element ? target.closest('button') : null);
/** The last press, if it hurried something along. */
let hurried: { readonly button: Element | null } | null = null;

/** Hurrying can uncover a button that nobody has seen, right under the finger or already in focus. The same press doesn't press that one too. */
export function watchPresses() {
  const forget = () => { hurried = null; };
  addEventListener('pointerdown', forget, { capture: true });
  addEventListener('keydown', forget, { capture: true });
  addEventListener('click', (event) => {
    if (hurried && hurried.button !== buttonOf(event.target)) {
      event.preventDefault();
      event.stopPropagation();
    }
    forget();
  }, { capture: true });
}

/** Every tap and key goes to the session first, so it can skip whatever is moving. A key that's held down only counts once. */
export function useSkipping(session: Session) {
  useEffect(() => {
    const press = (event: Event) => {
      if (event instanceof KeyboardEvent && event.repeat) return;
      if (event instanceof PointerEvent && event.target instanceof Element && event.target.closest('[data-regrab]')) return;
      if (session.press()) hurried = { button: buttonOf(event.target) };
    };
    addEventListener('pointerdown', press, { capture: true });
    addEventListener('keydown', press, { capture: true });
    addEventListener('click', session.release);
    return () => {
      removeEventListener('pointerdown', press, { capture: true });
      removeEventListener('keydown', press, { capture: true });
      removeEventListener('click', session.release);
    };
  }, [session]);
}

type Pick = { readonly claim: (claim: Slot) => void; readonly tool: (tool: ToolId) => void; readonly stamp: (action: 'approve' | 'sendBack') => void };

export function useWorkKeys(session: Session, active: boolean, pick: Pick) {
  const latest = useRef(pick);
  latest.current = pick;
  useEffect(() => {
    if (!active) return undefined;
    const press = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat || event.target instanceof HTMLInputElement) return;
      const key = event.key.toLowerCase();
      const claim = claimKeys[key];
      const tool = toolFor.get(key);
      if (claim !== undefined) latest.current.claim(claim);
      else if (tool && toolsToday(session.state()).includes(tool)) latest.current.tool(tool);
      else if (key === 'l') latest.current.stamp('approve');
      else if (key === 'b') latest.current.stamp('sendBack');
      else return;
      session.release();
    };
    addEventListener('keydown', press);
    return () => removeEventListener('keydown', press);
  }, [session, active]);
}
