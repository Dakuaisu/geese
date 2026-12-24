import { useSyncExternalStore } from 'react';
import { daysSinceGoose, type State } from '../engine';
import type { Session } from '../play/session';
import { geese } from './dayNames';
import { Ending } from './Ending';
import { Play, type SignText } from './Play';

const sign = (shown: State): SignText => ({
  above: 'Days since last goose',
  big: daysSinceGoose(shown),
  below: `${geese(shown.geese.length)} in the building. At 10, they take over.`,
  pill: <><b>{shown.geese.length}</b> of 10 geese</>,
});

type Props = {
  readonly session: Session;
  readonly onLeave: () => void;
  /** The story is over, so the next one starts on day 1. */
  readonly onOver: () => void;
};

export function Story({ session, onLeave, onOver }: Props) {
  const { shown } = useSyncExternalStore(session.subscribe, session.stage);
  if (shown.phase === 'takeover') {
    return (
      <Ending ending="takeover" state={shown}>
        <button className="button" autoFocus onClick={() => session.perform({ type: 'next' })}>Go back to Monday</button>
        <button className="button plain" onClick={onLeave}>Front desk</button>
      </Ending>
    );
  }
  if (shown.phase === 'ending' && shown.ending) {
    return <Ending ending={shown.ending} state={shown}><button className="button" autoFocus onClick={onOver}>Front desk</button></Ending>;
  }
  return <Play session={session} sign={sign} onLeave={onLeave} />;
}
