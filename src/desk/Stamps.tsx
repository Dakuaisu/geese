import { Art, cssVars } from '../ui/Art';
import { Hand } from './Hand';

type Props = {
  readonly showHand: boolean;
  /** There's nothing to stamp yet. */
  readonly resting: boolean;
  readonly onStamp: (action: 'approve' | 'sendBack') => void;
  readonly onTouch: (touching: boolean) => void;
};

export function Stamps({ showHand, resting, onStamp, onTouch }: Props) {
  const both = {
    'aria-disabled': resting || undefined,
    onPointerEnter: () => onTouch(true), onPointerLeave: () => onTouch(false), onFocus: () => onTouch(true), onBlur: () => onTouch(false),
  };
  return (
    <div className="stamps" role="group" aria-label="Stamps">
      {showHand && <Hand />}
      <button className="stamp" style={cssVars({ '--c': 'var(--lgtm)' })} aria-keyshortcuts="L" onClick={() => onStamp('approve')} {...both}>
        <Art name="stamp" box="0 0 120 132" /><span>LGTM</span><kbd className="key" aria-hidden="true">L</kbd>
      </button>
      <button className="stamp" style={cssVars({ '--c': 'var(--back)' })} aria-keyshortcuts="B" onClick={() => onStamp('sendBack')} {...both}>
        <Art name="stamp" box="0 0 120 132" /><span>Send back</span><kbd className="key" aria-hidden="true">B</kbd>
      </button>
    </div>
  );
}
