import type { ReactNode } from 'react';
import { endingTitle, endings, kinds, type Kind } from '../engine/content';
import type { Ending as EndingId, Goose, State } from '../engine';
import { GooseArt } from '../room/GooseArt';
import { Chip, Worker } from '../room/Worker';
import { Art, cssVars } from '../ui/Art';

const kindAt = (geese: readonly Goose[], i: number): Kind => geese[i]?.kind ?? kinds[(i * 5 + 2) % kinds.length] ?? 'count';

/** The geese file out, one behind the other. */
function Keep({ geese }: { readonly geese: readonly Goose[] }) {
  return (
    <>
      <div className="canteen-tv"><Chip /></div>
      <div className="big-door" data-open=""><i /></div>
      <Worker who="susan" className="boss" />
      <div className="filing-out">
        {Array.from({ length: Math.max(7, geese.length) }, (_, i) => (
          <div key={i} className="filing" style={cssVars({ '--i': i })}><GooseArt kind={kindAt(geese, i)} /></div>
        ))}
      </div>
    </>
  );
}

const CROWD = 96;
/** Geese, until there's nothing else to see. */
function Replaced({ geese }: { readonly geese: readonly Goose[] }) {
  return (
    <>
      <div className="big-door" data-open=""><i /></div>
      <Art className="auto-stamp" name="stamp" box="0 0 120 132" style={cssVars({ '--c': 'var(--lgtm)' })} />
      <div className="crowd">
        {Array.from({ length: CROWD }, (_, i) => {
          const row = Math.floor(i / 12);
          return (
            <div key={i} className="in-crowd" style={{ ...cssVars({ '--wait': `${1200 + ((i * 61) % CROWD) * 62}ms` }), left: `${((i % 12) * 9.1) - 7 + (row % 2) * 4.5}%`, top: `${row * 13 - 16}%`, zIndex: row }}>
              <GooseArt kind={kindAt(geese, i)} pose={(['stare', 'side', 'honk', 'stare', 'side'] as const)[(i * 7) % 5] ?? 'side'} />
            </div>
          );
        })}
      </div>
    </>
  );
}

/** Nobody's here. If there was a gosling, it isn't here either. */
function Left({ hadGosling }: { readonly hadGosling: boolean }) {
  return (
    <>
      <div className="big-door" data-open=""><i /></div>
      <svg className="art empty-chair" viewBox="0 0 260 300" aria-hidden="true"><use href="#chair" /></svg>
      {hadGosling && (
        <svg className="art little-prints" viewBox="0 0 300 40" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => <path key={i} fill="none" stroke="#4b7d79" strokeWidth="3" strokeLinecap="round" transform={`translate(${i * 33} ${i % 2 ? 22 : 6})`} d="M0 6h14M14 6 5 0M14 6 5 12" />)}
        </svg>
      )}
      <Art className="put-down" name="stamp" box="0 0 120 132" style={cssVars({ '--c': 'var(--lgtm)' })} />
    </>
  );
}

/** Your chair, with somebody else in it. */
function Takeover({ geese }: { readonly geese: readonly Goose[] }) {
  return (
    <>
      <div className="staff-photo">
        {geese.slice(1, 10).map((goose, i) => <div key={goose.id} style={cssVars({ '--i': i })}><GooseArt kind={goose.kind} pose="stare" /></div>)}
      </div>
      <svg className="art your-chair" viewBox="0 0 260 300" aria-hidden="true"><use href="#chair" /></svg>
      <GooseArt className="new-boss" kind={kindAt(geese, 0)} pose="stare" legs={false} lanyard />
      <Art className="put-down upright" name="stamp" box="0 0 120 132" style={cssVars({ '--c': 'var(--lgtm)' })} />
    </>
  );
}

function sceneFor(ending: EndingId, { geese, gosling }: State): ReactNode {
  switch (ending) {
    case 'keep': return <Keep geese={geese} />;
    case 'replaced': return <Replaced geese={geese} />;
    case 'left': return <Left hadGosling={gosling} />;
    case 'takeover': return <Takeover geese={geese} />;
  }
}

type Props = { readonly ending: EndingId; readonly state: State; readonly note?: string | undefined; readonly children: ReactNode };

/** One full-screen picture, with the title on the yellow sign. */
export function Ending({ ending, state, note, children }: Props) {
  const { text } = endings[ending];
  const title = endingTitle(ending, state.clock);
  const [, above, number] = /^(.+): (\d+)$/.exec(title) ?? [];
  return (
    <main className="ending" data-ending={ending}>
      <section className="ending-scene wall-tiles" aria-hidden="true">{sceneFor(ending, state)}</section>
      <h1 className="ending-sign">{number ? <><span>{above}</span><span className="out-loud">: </span><b>{number}</b></> : title}</h1>
      <section className="ending-words">
        {text.map((line, i) => <p key={line} style={cssVars({ '--i': i })}>{line}</p>)}
        {note && <p className="note" style={cssVars({ '--i': text.length })}>{note}</p>}
        <div className="ending-buttons">{children}</div>
      </section>
    </main>
  );
}
