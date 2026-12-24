import { useEffect, useState, useSyncExternalStore } from 'react';
import { daily } from '../engine/content';
import type { State } from '../engine';
import { openShift } from '../play/games';
import type { Session } from '../play/session';
import { geeseIn, gotIn, marksOf, resultText, shiftOn } from '../play/shift';
import { go } from '../route';
import { getSave, useSave } from '../save';
import { Art } from '../ui/Art';
import { ShareButton } from '../ui/ShareButton';
import { geese } from './dayNames';
import { MissedList } from './Evening';
import { GooseArt } from '../room/GooseArt';
import { Play, type SignText } from './Play';
import { QuietOffice, QuietSign, StartCard } from './QuietOffice';

const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six'] as const;
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const sign = (shown: State): SignText => ({
  above: 'Today’s shift',
  big: shown.day,
  below: shown.geese.length === 0 ? 'No geese so far.' : `${geese(shown.geese.length)} in the building.`,
  pill: <>Shift <b>{shown.day}</b></>,
});

/** A shift started just before midnight can still be finished after it. Anything older has gone. */
const unfinished = (today: number): Session | null => {
  const saved = getSave().games.today;
  return saved?.phase === 'work' && today - saved.day <= 1 && today >= saved.day ? openShift(saved.day) : null;
};

export function Today() {
  const { earned, games } = useSave();
  // The date is read when the screen opens and when the player comes back to it, never in the middle of a shift.
  const [today, setToday] = useState(() => shiftOn(new Date()));
  const [session, setSession] = useState(() => unfinished(today));
  useEffect(() => {
    const back = () => { if (!document.hidden) setToday(shiftOn(new Date())); };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, []);
  const start = () => {
    const now = shiftOn(new Date());
    setToday(now);
    setSession(openShift(now));
  };

  if (session) return <Shift session={session} today={today} onStart={start} />;
  const marked = earned.shifts[today];
  if (marked) return <Result shift={today} today={today} marked={marked} state={games.today?.day === today ? games.today : null} onStart={start} />;
  return (
    <QuietOffice geese={[]} sign={<QuietSign above="Today’s shift" big={today} below="The same for everyone." short={<>Shift <b>{today}</b></>} />}>
      <StartCard
        title="Today’s shift" isNew={earned.daysDone === 0} button="Start the shift" onStart={start}
        lines={[`${sentence(words[daily.reports] ?? '')} reports. ${sentence(words[daily.lies] ?? '')} of them have a lie in. You have ${words[daily.minutes / 60]} hours.`, 'Everyone gets the same ones, and you only get one go.']}
      />
    </QuietOffice>
  );
}

function Shift({ session, today, onStart }: { readonly session: Session; readonly today: number; readonly onStart: () => void }) {
  const { shown } = useSyncExternalStore(session.subscribe, session.stage);
  if (shown.phase !== 'done') return <Play session={session} sign={sign} onLeave={() => go('')} />;
  return <Result shift={shown.day} today={today} marked={marksOf(shown)} state={shown} onStart={onStart} />;
}

type ResultProps = { readonly shift: number; readonly today: number; readonly marked: string; readonly state: State | null; readonly onStart: () => void };
function Result({ shift, today, marked, state, onStart }: ResultProps) {
  const { shifts } = useSave().earned;
  const got = geeseIn(marked);
  const nextIsReady = today > shift && !shifts[today];
  return (
    <QuietOffice geese={state?.geese ?? []} sign={<QuietSign above="Today’s shift" big={shift} below={gotIn(got)} short={<>Shift <b>{shift}</b></>} />}>
      <section className="start-card result" aria-labelledby="start-title">
        <h1 id="start-title">{gotIn(got)}</h1>
        <ul className="marks" aria-label="Your reports, in order">
          {[...marked].map((mark, i) => (
            <li key={i}><span className="out-loud">{mark === 'g' ? 'A goose got in' : 'Right call'}</span>{mark === 'g' ? <GooseArt kind={null} pose="stare" /> : <Art name="duck" box="0 0 120 110" />}</li>
          ))}
        </ul>
        <ShareButton text={resultText(shift, marked)} label="Copy result" shareLabel="Share result" />
        {state && <MissedList missed={state.tally.missed} />}
        <p>{nextIsReady ? `Shift ${today} is ready.` : `Shift ${shift + 1} starts at midnight.`}</p>
        <div className="answers">
          {nextIsReady && <button className="button" onClick={onStart}>Start shift {today}</button>}
          <button className="button plain" onClick={() => go('')}>Front desk</button>
        </div>
      </section>
    </QuietOffice>
  );
}
