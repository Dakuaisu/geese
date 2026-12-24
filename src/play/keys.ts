import { useEffect, useRef } from 'react';
import type { ToolId } from '../engine/content';
import { toolsToday, type Slot } from '../engine';
import { changeSettings, getSave } from '../save';
import { toast } from '../ui/Toast';
import type { Session } from './session';
import { toolKeys } from '../desk/Shelf';

const claimKeys: Readonly<Record<string, Slot>> = { 1: 0, 2: 1, 3: 2 };
const toolFor = new Map(Object.entries(toolKeys).map(([tool, key]) => [key.toLowerCase(), tool as ToolId]));

/** M mutes everywhere. Keys are drawn on things once somebody has used the keyboard. */
export function watchKeyboard() {
  addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    document.documentElement.dataset['keys'] = '';
    if (event.key.toLowerCase() !== 'm' || event.target instanceof HTMLInputElement) return;
    const sound = !getSave().settings.sound;
    changeSettings({ sound });
    toast(sound ? 'Sound on' : 'Sound off');
  });
}

/** Every tap and key goes to the session first, so it can skip whatever is moving. */
export function useSkipping(session: Session) {
  useEffect(() => {
    addEventListener('pointerdown', session.press, { capture: true });
    addEventListener('keydown', session.press, { capture: true });
    addEventListener('click', session.release);
    return () => {
      removeEventListener('pointerdown', session.press, { capture: true });
      removeEventListener('keydown', session.press, { capture: true });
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
