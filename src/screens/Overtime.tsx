import { useState, useSyncExternalStore } from 'react';
import type { State } from '../engine';
import { close, openOvertime } from '../play/games';
import type { Session } from '../play/session';
import { toFrontDesk } from '../route';
import { getSave, useSave } from '../save';
import { count, geese } from './dayNames';
import { Ending } from './Ending';
import { OVERTIME_AFTER } from './FrontDesk';
import { Play, type SignText } from './Play';
import { QuietOffice, QuietSign, StartCard } from './QuietOffice';

const sign = (shown: State): SignText => ({
  above: 'Overtime, shift',
  big: shown.day,
  below: `${geese(shown.geese.length)} in the building. At 10, they take over.`,
  pill: <><b>{shown.geese.length}</b> of 10 geese</>,
});

export function Overtime() {
  const { earned } = useSave();
  const [session, setSession] = useState(() => (getSave().games.overtime ? openOvertime() : null));
  const again = () => {
    close('overtime');
    setSession(openOvertime());
  };
  if (earned.daysDone < OVERTIME_AFTER && !session) {
    return (
      <QuietOffice geese={[]} sign={<QuietSign above="Overtime opens after day" big={OVERTIME_AFTER} below="Finish the first week." short="Overtime" />}>
        <StartCard title="Overtime" lines={['It opens when you’ve finished day 5.']} isNew={false} button="Front desk" onStart={toFrontDesk} />
      </QuietOffice>
    );
  }
  if (!session) {
    return (
      <QuietOffice geese={[]} sign={<QuietSign above="Best so far" big={earned.bestOvertime} below={earned.bestOvertime === 1 ? 'shift.' : 'shifts.'} short="Overtime" />}>
        <StartCard title="Overtime" lines={['One full day after another, with nobody going home for the weekend. It ends at ten geese.']} isNew={false} button="Start shift 1" onStart={() => setSession(openOvertime())} />
      </QuietOffice>
    );
  }
  return <Shifts session={session} best={earned.bestOvertime} onAgain={again} />;
}

function Shifts({ session, best, onAgain }: { readonly session: Session; readonly best: number; readonly onAgain: () => void }) {
  const { shown } = useSyncExternalStore(session.subscribe, session.stage);
  if (shown.phase !== 'takeover') return <Play session={session} sign={sign} onLeave={toFrontDesk} />;
  const lasted = shown.day - 1;
  return (
    <Ending ending="takeover" state={shown} note={`You lasted ${count(lasted, 'shift')}. ${lasted >= best && lasted > 0 ? 'That’s your best so far.' : `Your best is ${best}.`}`}>
      <button className="button" autoFocus onClick={onAgain}>Start again</button>
      <button className="button plain" onClick={() => { close('overtime'); toFrontDesk(); }}>Front desk</button>
    </Ending>
  );
}
