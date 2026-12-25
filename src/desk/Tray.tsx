import type { ItemId } from '../engine/content';
import { GooseArt } from '../room/GooseArt';
import type { Bird } from '../room/useFlock';
import { Art } from '../ui/Art';

const moreReports = (waiting: number) =>
  waiting === 0 ? 'Last report today' : `${waiting} more ${waiting === 1 ? 'report' : 'reports'} today`;

/** What's still waiting. There's room for a nap on top. */
export function Tray({ waiting, sleeper, onTapGoose }: { readonly waiting: number; readonly sleeper: Bird | undefined; readonly onTapGoose: (id: number) => void }) {
  return (
    <div className="tray">
      <div className="tray-art">
        {sleeper && <GooseArt kind={sleeper.kind} pose={sleeper.pose} legs={false} onTap={() => onTapGoose(sleeper.id)} />}
        <svg className="art" viewBox="0 0 200 74" aria-hidden="true">
          {Array.from({ length: Math.min(waiting, 11) }, (_, i) => <rect key={i} x={26 + ((i * 7) % 5)} y={54 - i * 4.4} width="146" height="5" rx="1" fill={i % 2 ? '#f3f0e6' : '#fff'} transform={`rotate(${((i * 37) % 5) - 2} 100 50)`} />)}
          <path fill="none" stroke="#9fb4b3" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" d="M12 38v24h176V38" />
        </svg>
      </div>
      <p>{moreReports(waiting)}</p>
    </div>
  );
}

export function DeskItems({ owned }: { readonly owned: readonly ItemId[] }) {
  if (owned.length === 0) return null;
  return <div className="desk-items">{owned.map((id) => <Art key={id} name={`item-${id}`} box="0 0 100 100" />)}</div>;
}
