import { useMemo } from 'react';
import { readLink } from './engine';
import { openStory, openTestDay } from './play/games';
import { readRoute, useHash } from './route';
import { change, useSave } from './save';
import { Intro } from './screens/Intro';
import { Story } from './screens/Story';
import { FrontDesk } from './screens/FrontDesk';

export function App() {
  const hash = useHash();
  const route = useMemo(() => readRoute(hash), [hash]);
  const { earned, atWork } = useSave();
  const testDay = useMemo(() => (route.name === 'day' ? openTestDay(route.day, route.geese) : null), [route]);

  if (testDay) return <Story key={hash} session={testDay} onLeave={() => change({ atWork: false })} />;
  if (route.name === 'from') void readLink(route.code);
  if (!earned.met) return <Intro />;
  return atWork ? <Story session={openStory()} onLeave={() => change({ atWork: false })} /> : <FrontDesk />;
}
