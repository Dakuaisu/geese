import { useMemo } from 'react';
import { close, openStory, openTestDay } from './play/games';
import { go, readRoute, useHash } from './route';
import { change, useSave } from './save';
import { FromFriend } from './screens/FromFriend';
import { FrontDesk } from './screens/FrontDesk';
import { Guide } from './screens/Guide';
import { Intro } from './screens/Intro';
import { Overtime } from './screens/Overtime';
import { Settings } from './screens/Settings';
import { Sounds } from './screens/Sounds';
import { Story } from './screens/Story';
import { Today } from './screens/Today';
import { Write } from './screens/Write';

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
  switch (route.name) {
    case 'today': return <Today />;
    case 'write': return <Write />;
    case 'from': return <FromFriend key={route.code} code={route.code} />;
    case 'overtime': return <Overtime />;
    case 'guide': return <Guide />;
    case 'settings': return <Settings />;
    case 'sounds': return <Sounds />;
    case 'home': case 'day': break;
  }
  if (!earned.met) return <Intro />;
  return atWork ? <Story session={openStory()} onLeave={leaveWork} onOver={finishStory} /> : <FrontDesk />;
}
