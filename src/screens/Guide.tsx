import { useState } from 'react';
import { guide } from '../engine/content';
import { GooseArt } from '../room/GooseArt';
import { useSave } from '../save';
import { Page } from './Page';

const siteOf = (source: string) => new URL(source).hostname.replace(/^www\./, '');

/** Eight kinds of lie, eight geese. A page opens the first time the player meets one. */
export function Guide() {
  const { seen } = useSave().earned;
  const [open, setOpen] = useState(() => Math.max(0, guide.findIndex((page) => seen.includes(page.kind))));
  const page = guide[open];
  if (!page) return null;
  const known = seen.includes(page.kind);
  return (
    <Page title="Field guide to geese" className="guide">
      <p className="guide-count">{seen.length} of {guide.length} seen</p>
      <article className="book" aria-labelledby="goose-name">
        <figure className="plate" data-unseen={known ? undefined : ''}>
          <GooseArt kind={page.kind} />
          <figcaption>{known ? `Plate ${open + 1}. Wearing ${page.hat}.` : `Plate ${open + 1}`}</figcaption>
        </figure>
        <div className="leaf-text" key={open}>
          <h2 id="goose-name">{known ? page.name : 'Not seen yet'}</h2>
          {known ? (
            <>
              <p>{page.text}</p>
              <h3>Seen in the wild</h3>
              <p>{page.wild}</p>
              {page.source && <p><a className="link" href={page.source} target="_blank" rel="noreferrer">Source: {siteOf(page.source)}</a></p>}
            </>
          ) : <p>Catch one, or let one in, and it goes in the book.</p>}
        </div>
      </article>
      <nav className="tabs" aria-label="Pages">
        {guide.map(({ kind, name }, i) => {
          const met = seen.includes(kind);
          return (
            <button key={kind} aria-current={i === open ? 'page' : undefined} aria-label={met ? name : `Page ${i + 1}, not seen yet`} data-unseen={met ? undefined : ''} onClick={() => setOpen(i)}>
              <GooseArt kind={kind} />
            </button>
          );
        })}
      </nav>
    </Page>
  );
}
