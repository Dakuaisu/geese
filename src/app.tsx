import { useMemo } from 'react';
import { close, openStory, openTestDay } from './play/games';
import { readRoute, toFrontDesk, useHash } from './route';
import { useCatchUps, useSave } from './save';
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

const finishStory = () => {
  close('story');
  toFrontDesk();
};

export function App() {
  const hash = useHash();
  const route = useMemo(() => readRoute(hash), [hash]);
  const { earned, atWork } = useSave();
  const catchUps = useCatchUps();
  const testDay = useMemo(() => (route.name === 'day' ? openTestDay(route.day, route.geese) : null), [route]);

  if (testDay) return <Story key={hash} session={testDay} onLeave={toFrontDesk} onOver={toFrontDesk} />;
  switch (route.name) {
    case 'today': return <Today key={catchUps} />;
    case 'write': return <Write />;
    case 'from': return <FromFriend key={`${route.code} ${catchUps}`} code={route.code} />;
    case 'overtime': return <Overtime key={catchUps} />;
    case 'guide': return <Guide />;
    case 'settings': return <Settings />;
    case 'sounds': return <Sounds />;
    case 'home': case 'day': break;
  }
  if (!earned.met) return <Intro />;
  return atWork ? <Story key={catchUps} session={openStory()} onLeave={toFrontDesk} onOver={finishStory} /> : <FrontDesk />;
}
