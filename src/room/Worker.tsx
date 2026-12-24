import type { Kind, WorkerId } from '../engine/content';
import { cssVars } from '../ui/Art';
import { GooseShapes } from './GooseArt';

export const chairs: Readonly<Record<WorkerId, string>> = {
  susan: '#c9793f', susan2: '#c9793f', todd: '#3d4c6e', kevin: '#8a93a6', brenda: '#5b3f7a', gary: '#3b3f47', nigel: '#2a6a6e',
};

type Props = {
  readonly who: WorkerId;
  readonly className?: string;
  /** A goose got to the chair first. The worker has to sit on it. */
  readonly on?: { readonly kind: Kind } | undefined;
};

export function Worker({ who, className = '', on }: Props) {
  return (
    <svg className={`art worker ${className}`} viewBox="0 0 260 300" style={cssVars({ '--c': chairs[who] })} aria-hidden="true">
      <use href="#chair" />
      {on && <g transform="translate(22 22) scale(.92)"><GooseShapes kind={on.kind} legs={false} /></g>}
      <g className="body" transform={on ? 'translate(18 -58) scale(.94)' : undefined}><use href={`#${who}`} /></g>
    </svg>
  );
}

export function Chip({ className = '' }: { readonly className?: string }) {
  return (
    <svg className={`art chip ${className}`} viewBox="0 0 300 230" aria-hidden="true">
      <path fill="#2a2f3a" d="M142-900h16V8h-16z" />
      <use href="#chip" />
    </svg>
  );
}
