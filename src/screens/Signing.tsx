import { cssVars } from '../ui/Art';

/** Closing time. Chip signs whatever is left, without reading it. */
export function Signing({ signed, of }: { readonly signed: number; readonly of: number }) {
  return (
    <section className="signing" aria-label={`Chip is signing the last ${of} reports`}>
      {Array.from({ length: signed }, (_, i) => (
        <div key={i} className="signed-paper" style={cssVars({ '--turn': `${((i * 47) % 13) - 6}deg`, '--shift': `${((i * 31) % 17) - 8}px` })}>
          <i /><i /><i /><p className="mark" data-stamp="lgtm">LGTM</p>
        </div>
      ))}
    </section>
  );
}
