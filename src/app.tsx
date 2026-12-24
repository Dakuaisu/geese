import { useMemo } from 'react';
import { close, openStory, openTestDay } from './play/games';
import { go, readRoute, useHash } from './route';
import { change, useSave } from './save';
import { FrontDesk } from './screens/FrontDesk';
import { Intro } from './screens/Intro';
import { Story } from './screens/Story';

const leaveWork = () => {
  change({ atWork: false });
  go('');
};
const finishStory = () => {
  close('story');
  leaveWork();
};

export function App() {
  const hash = useHash();
  const route = useMemo(() => readRoute(hash), [hash]);
  const { earned, atWork } = useSave();
  const testDay = useMemo(() => (route.name === 'day' ? openTestDay(route.day, route.geese) : null), [route]);

  if (testDay) return <Story key={hash} session={testDay} onLeave={() => go('')} onOver={() => go('')} />;
  if (!earned.met) return <Intro />;
  return atWork ? <Story session={openStory()} onLeave={leaveWork} onOver={finishStory} /> : <FrontDesk />;
}
