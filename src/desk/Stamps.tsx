import { Art, cssVars } from '../ui/Art';
import { Hand } from './Hand';

type Props = {
  readonly showHand: boolean;
  readonly onStamp: (action: 'approve' | 'sendBack') => void;
  readonly onTouch: (touching: boolean) => void;
};

export function Stamps({ showHand, onStamp, onTouch }: Props) {
  const watched = {
    onPointerEnter: () => onTouch(true), onPointerLeave: () => onTouch(false), onFocus: () => onTouch(true), onBlur: () => onTouch(false),
  };
  return (
    <div className="stamps" role="group" aria-label="Stamps">
      {showHand && <Hand />}
      <button className="stamp" style={cssVars({ '--c': 'var(--lgtm)' })} aria-keyshortcuts="L" onClick={() => onStamp('approve')} {...watched}>
        <Art name="stamp" box="0 0 120 132" /><span>LGTM</span><kbd className="key" aria-hidden="true">L</kbd>
      </button>
      <button className="stamp" style={cssVars({ '--c': 'var(--back)' })} aria-keyshortcuts="B" onClick={() => onStamp('sendBack')} {...watched}>
        <Art name="stamp" box="0 0 120 132" /><span>Send back</span><kbd className="key" aria-hidden="true">B</kbd>
      </button>
    </div>
  );
}
