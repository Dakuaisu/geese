import type { ReactNode } from 'react';
import { DeskItems } from '../desk/Tray';
import { MANY_GEESE, daysSinceGoose, type Goose } from '../engine';
import { guide } from '../engine/content';
import { openStory } from '../play/games';
import { Door } from '../room/Door';
import { Flock, Gosling } from '../room/Flock';
import { Sign } from '../room/Sign';
import { useFlock } from '../room/useFlock';
import { go } from '../route';
import { change, useSave } from '../save';
import { useCalm, useLayout } from '../ui/layout';
import { dayName, geese } from './dayNames';

const nobody: ReadonlySet<number> = new Set();
const spots = {
  wide: [46, 60, 33, 73, 22, 53, 39, 66, 80],
  mid: [48, 64, 34, 76, 24, 56, 41, 70, 84],
  phone: [20, 66, 42, 82, 8, 54, 30, 74, 90],
} as const;

/** The office after hours, or whenever nobody is working. */
export function QuietOffice({ flock: list, gosling = false, sign, children }: { readonly flock: readonly Goose[]; readonly gosling?: boolean; readonly sign: ReactNode; readonly children: ReactNode }) {
  const layout = useLayout();
  const calm = useCalm();
  const flock = useFlock({ geese: list, seated: nobody, calm, spots: spots[layout], door: layout === 'phone' ? 92 : 91, middle: 50, posts: [], friday: false });
  return (
    <main className="game front">
      <section className="wall wall-tiles" aria-label="The office">
        {sign}
        <Door state="shut" />
        <Flock birds={flock.birds} seated={nobody} lanyard={list.length >= MANY_GEESE ? (list[0]?.id ?? null) : null} staring={false} speaker={null} onTap={flock.honkBack} />
        {gosling && <Gosling />}
      </section>
      <section className="desk" aria-label="The desk">{children}</section>
    </main>
  );
}

export function FrontDesk() {
  const { games: { story }, earned } = useSave();
  const list = story?.geese ?? [];
  const layout = useLayout();
  const goToWork = () => {
    openStory();
    change({ atWork: true });
  };
  return (
    <QuietOffice
      flock={list} gosling={story?.gosling ?? false}
      sign={layout === 'phone'
        ? <p className="count plain"><b>{list.length}</b> of 10 geese</p>
        : <Sign above="Days since last goose" big={story ? daysSinceGoose(story) : 1} below={`${geese(list.length)} in the building. At 10, they take over.`} />}
    >
      <div className="left" />
      <div className="middle">
        <nav className="menu" aria-label="Front desk">
          <h1>Geese in Production</h1>
          <button className="button" autoFocus onClick={goToWork}>Go to work <span>{story ? `${dayName(story.day)}, day ${story.day}` : 'Monday, day 1'}</span></button>
          <ul>
            <li><button onClick={() => go('guide')}><b>Field guide</b> <span>{earned.seen.length} of {guide.length} geese</span></button></li>
            <li><button onClick={() => go('settings')}><b>Settings</b></button></li>
          </ul>
        </nav>
      </div>
      <div className="right"><DeskItems owned={story?.items ?? []} /></div>
    </QuietOffice>
  );
}
