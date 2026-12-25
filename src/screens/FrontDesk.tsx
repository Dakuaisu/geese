import { DeskItems } from '../desk/Tray';
import { daysSinceGoose } from '../engine';
import { daily, guide } from '../engine/content';
import { openStory } from '../play/games';
import { geeseIn, gotIn, unfinishedShift } from '../play/shift';
import { go } from '../route';
import { change, useSave } from '../save';
import { count, dayName, geese } from './dayNames';
import { QuietOffice, QuietSign } from './QuietOffice';
import { useShift } from './useShift';

export const OVERTIME_AFTER = 5;

export function FrontDesk() {
  const save = useSave();
  const { games: { story, overtime }, earned } = save;
  const list = story?.geese ?? [];
  const [shift] = useShift();
  const played = earned.shifts[shift];
  const waiting = unfinishedShift(save, shift);
  const shiftNote = () => {
    if (waiting) return `Shift ${waiting.day}. ${waiting.tray.length} left.`;
    if (played) return gotIn(geeseIn(played));
    return `Shift ${shift}. ${daily.reports} reports.`;
  };
  const hasOvertime = earned.daysDone >= OVERTIME_AFTER || Boolean(overtime);
  const goToWork = () => {
    openStory();
    change(() => ({ atWork: true }));
  };
  return (
    <QuietOffice
      geese={list} gosling={story?.gosling ?? false} canGoBack={false} right={<DeskItems owned={story?.items ?? []} />}
      sign={<QuietSign above="Days since last goose" big={story ? daysSinceGoose(story) : 1} below={`${geese(list.length)} in the building. At 10, they take over.`} short={<><b>{list.length}</b> of 10 geese</>} />}
    >
      <nav className="menu" aria-label="Front desk">
        <h1>Geese in Production</h1>
        <button className="button" autoFocus onClick={goToWork}>Go to work <span>{story ? `${dayName(story.day)}, day ${story.day}` : 'Monday, day 1'}</span></button>
        <ul>
          <li><button onClick={() => go('today')}><b>Today’s shift</b> <span>{shiftNote()}</span></button></li>
          <li><button onClick={() => go('write')}><b>Write a report</b> <span>Fool a friend</span></button></li>
          <li>
            <button aria-disabled={!hasOvertime || undefined} onClick={() => { if (hasOvertime) go('overtime'); }}>
              <b>Overtime</b> <span>{!hasOvertime ? 'Opens after day 5' : overtime?.phase === 'work' ? `Shift ${overtime.day}` : earned.bestOvertime > 0 ? `Best: ${count(earned.bestOvertime, 'shift')}` : 'Until ten geese'}</span>
            </button>
          </li>
          <li><button onClick={() => go('guide')}><b>Field guide</b> <span>{earned.seen.length} of {guide.length} geese</span></button></li>
          <li><button onClick={() => go('settings')}><b>Settings</b></button></li>
        </ul>
      </nav>
    </QuietOffice>
  );
}
