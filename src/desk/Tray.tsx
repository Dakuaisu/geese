import type { ItemId, Kind } from '../engine/content';
import { GooseArt } from '../room/GooseArt';
import { Art } from '../ui/Art';

export const moreReports = (waiting: number) =>
  waiting === 0 ? 'Last report today' : `${waiting} more ${waiting === 1 ? 'report' : 'reports'} today`;

/** What's still waiting. There's room for a nap on top. */
export function Tray({ waiting, sleeper }: { readonly waiting: number; readonly sleeper?: Kind | undefined }) {
  return (
    <div className="tray">
      <p>{moreReports(waiting)}</p>
      <div className="tray-art">
        {sleeper && <GooseArt kind={sleeper} pose="asleep" legs={false} />}
        <svg className="art" viewBox="0 0 200 74" aria-hidden="true">
          {Array.from({ length: Math.min(waiting, 11) }, (_, i) => <rect key={i} x={26 + ((i * 7) % 5)} y={54 - i * 4.4} width="146" height="5" rx="1" fill={i % 2 ? '#f3f0e6' : '#fff'} transform={`rotate(${((i * 37) % 5) - 2} 100 50)`} />)}
          <path fill="none" stroke="#9fb4b3" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" d="M12 38v24h176V38" />
        </svg>
      </div>
    </div>
  );
}

export function DeskItems({ owned }: { readonly owned: readonly ItemId[] }) {
  if (owned.length === 0) return null;
  return <div className="desk-items">{owned.map((id) => <Art key={id} name={`item-${id}`} box="0 0 100 100" />)}</div>;
}
