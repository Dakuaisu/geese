import type { ItemId } from '../engine/content';
import { offer, type State } from '../engine';
import { Art } from '../ui/Art';

export function Offer({ shown, onPick }: { readonly shown: State; readonly onPick: (id: ItemId) => void }) {
  return (
    <section className="offer" aria-labelledby="offer-title">
      <h1 id="offer-title">Pick one for your desk</h1>
      <div className="offer-items">
        {offer(shown).map(({ id, name, text }) => (
          <button key={id} onClick={() => onPick(id)}>
            <Art name={`item-${id}`} box="0 0 100 100" /><b>{name}</b><span>{text}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
