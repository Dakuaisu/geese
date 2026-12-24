import { daysSinceGoose, type State } from '../engine';
import type { Session } from '../play/session';
import { geese } from './dayNames';
import { Play, type SignText } from './Play';

const sign = (shown: State): SignText => ({
  above: 'Days since last goose',
  big: daysSinceGoose(shown),
  below: `${geese(shown.geese.length)} in the building. At 10, they take over.`,
  pill: <><b>{shown.geese.length}</b> of 10 geese</>,
});

export function Story({ session, onLeave }: { readonly session: Session; readonly onLeave: () => void }) {
  return <Play session={session} sign={sign} onLeave={onLeave} />;
}
