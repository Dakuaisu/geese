import { useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { readLink, type State } from '../engine';
import { openFriend } from '../play/games';
import type { Session } from '../play/session';
import { go, toFrontDesk } from '../route';
import { getSave, useSave } from '../save';
import { MissedList } from './Evening';
import { Play, type SignText } from './Play';
import { QuietOffice, QuietSign, StartCard } from './QuietOffice';

const sign = (): SignText => ({ above: 'Lies in this report', big: 1, below: 'A friend wrote it. You have an hour.', pill: <><b>1</b> lie in here</> });
const quietSign = <QuietSign above="Lies in this report" big={1} below="A friend wrote it." short={<><b>1</b> lie in here</>} />;

export function FromFriend({ code }: { readonly code: string }) {
  const friend = useMemo(() => readLink(code), [code]);
  const { earned } = useSave();
  const [session, setSession] = useState(() => (friend && getSave().games[`from/${code}`] ? openFriend(code) : null));

  if (!friend) {
    return (
      <QuietOffice geese={[]} sign={<QuietSign above="Reports lost today" big={1} below="It wasn’t you." short="Lost report" />}>
        <StartCard title="This report got lost in the post." lines={['Part of the link is missing, or it was written for a different version of the game.']} isNew={false} button="Play the game" onStart={() => go('')} />
      </QuietOffice>
    );
  }
  // A name is only ever shown as plain text, and kept apart from the words around it.
  const name = friend.name.trim();
  if (session) return <Theirs session={session} name={name} />;
  return (
    <QuietOffice geese={[]} sign={quietSign}>
      <StartCard
        title={<>{name ? <bdi>{name}</bdi> : 'A friend'} sent you a report</>} isNew={earned.daysDone === 0} button="Read it" onStart={() => setSession(openFriend(code))}
        lines={['One of its three claims isn’t true. You have an hour, so you can’t check everything.']}
      />
    </QuietOffice>
  );
}

function outcome(shown: State, name: string): ReactNode {
  const caught = shown.pile[0]?.fate === 'caught';
  if (caught) return <>You caught {name ? <bdi>{name}</bdi> : 'your friend'}’s goose.</>;
  return <>{name ? <bdi>{name}</bdi> : 'Your friend'} got a goose past you.</>;
}

function Theirs({ session, name }: { readonly session: Session; readonly name: string }) {
  const { shown } = useSyncExternalStore(session.subscribe, session.stage);
  if (shown.phase !== 'done') return <Play session={session} sign={sign} from={name || 'a friend'} onLeave={toFrontDesk} />;
  return (
    <QuietOffice geese={shown.geese} sign={quietSign}>
      <section className="start-card result" aria-labelledby="start-title">
        <h1 id="start-title">{outcome(shown, name)}</h1>
        <MissedList missed={shown.tally.missed} />
        <div className="answers">
          <button className="button" autoFocus onClick={() => go('write')}>Send one back</button>
          <button className="button plain" onClick={toFrontDesk}>Front desk</button>
        </div>
      </section>
    </QuietOffice>
  );
}
