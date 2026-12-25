import { SHOO_MINUTES, lastReport, mornings, storeroom, tools, type ToolId } from '../engine/content';
import { STOREROOM_MINUTES, isBlocked, minutesLeft, movePrice, type State } from '../engine';
import type { Session } from '../play/session';
import type { Stage } from '../play/stage';
import { Worker } from '../room/Worker';
import { Dialog, Question } from '../ui/Dialog';
import { Typed } from '../ui/Typed';
import { MissedLines } from './Evening';

export type Ask = { readonly about: 'home' | 'storeroom' | 'rule' } | { readonly about: 'goose'; readonly tool: ToolId };

function homeQuestion({ phase, tray }: State): string {
  if (phase === 'last') return 'Put the stamp down and go home?';
  const waiting = tray.length - 1;
  if (waiting === 0) return 'Go home early? Stamp this one first.';
  return `Go home early? Stamp this one first. Chip will sign the other ${waiting === 1 ? 'one' : waiting}.`;
}

function gooseQuestion(shown: State, tool: ToolId): { text: string; canMove: boolean } {
  const there = `There’s a goose on the ${tools[tool].name.toLowerCase()}.`;
  const minutes = movePrice(shown);
  if (minutes > minutesLeft(shown)) return { text: `${there} There’s no time to move it.`, canMove: false };
  return { text: minutes === 0 ? `${there} Move it? It has seen the bread, so it won’t take ${SHOO_MINUTES} minutes.` : `${there} Move it? ${minutes} minutes.`, canMove: true };
}

type AskingProps = { readonly ask: Ask; readonly shown: State; readonly session: Session; readonly onClose: () => void };
export function Asking({ ask, shown, session, onClose }: AskingProps) {
  const answer = (act: () => void) => () => { onClose(); act(); };
  switch (ask.about) {
    case 'home': return <Question text={homeQuestion(shown)} yes="Go home" no="Stay" final onNo={onClose} onYes={answer(() => session.perform({ type: 'goHome' }))} />;
    case 'storeroom': return minutesLeft(shown) < STOREROOM_MINUTES
      ? <Question text="There’s no time to open the storeroom." no="Leave it" onYes={onClose} onNo={onClose} />
      : <Question text={storeroom.ask} yes="Open it" no="Leave it" onNo={onClose} onYes={answer(() => session.perform({ type: 'openStoreroom' }))} />;
    case 'goose': {
      if (!isBlocked(shown, ask.tool)) return null;
      const { text, canMove } = gooseQuestion(shown, ask.tool);
      return <Question text={text} yes={canMove ? 'Move it' : undefined} no="Leave it" onNo={onClose} onYes={answer(() => session.perform({ type: 'moveGoose', tool: ask.tool }))} />;
    }
    case 'rule': return <Question text={mornings[shown.day - 1]?.card ?? ''} no="OK" onYes={onClose} onNo={onClose} />;
  }
}

/** Things that wait until the player has read them. */
export function Reading({ stage, onRead }: { readonly stage: Stage; readonly onRead: () => void }) {
  const { missed, susanSays, susanHelps } = stage;
  if (missed) {
    return (
      <Dialog className="missed-slip" label={missed.stopped ? 'The door chain kept a goose out' : 'A goose got in'} onClose={onRead}>
        <div className="missed-paper">
          {missed.stopped && <p className="aside">A goose tried the door. The chain held.</p>}
          <MissedLines missed={missed} />
          <button className="button" data-first onClick={onRead}>OK</button>
        </div>
      </Dialog>
    );
  }
  if (susanSays !== null) {
    return (
      <Dialog key={susanSays} className="susan-dialog" label="Susan" onClose={onRead}>
        <Worker who="susan" />
        <p className="speech"><Typed text={storeroom.susan[susanSays] ?? ''} voice="speech-susan" /></p>
        <button className="button" autoFocus onClick={onRead}>{susanSays < storeroom.susan.length - 1 ? 'Go on' : 'Thank you, Susan'}</button>
      </Dialog>
    );
  }
  if (susanHelps) {
    return (
      <Dialog className="susan-dialog" label="Susan" onClose={onRead}>
        <Worker who="susan" />
        <p className="speech"><Typed text={lastReport.susanHelps} voice="speech-susan" /></p>
        <button className="button" autoFocus onClick={onRead}>Thank you, Susan</button>
      </Dialog>
    );
  }
  return null;
}
