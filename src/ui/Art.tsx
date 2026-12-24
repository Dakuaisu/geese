import type { CSSProperties, ReactNode } from 'react';
import sprites from '../../art/sprites.svg?raw';

/** Every drawing in the game, once. Everything else points at it with <use>. */
export function Sprites() {
  return <div aria-hidden="true" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }} dangerouslySetInnerHTML={{ __html: sprites }} />;
}

type ArtProps = {
  readonly box: string;
  readonly name?: string;
  readonly className?: string | undefined;
  readonly style?: CSSProperties | undefined;
  readonly children?: ReactNode;
};
export function Art({ box, name, className, style, children }: ArtProps) {
  return (
    <svg className={className ? `art ${className}` : 'art'} viewBox={box} style={style} aria-hidden="true">
      {name && <use href={`#${name}`} />}
      {children}
    </svg>
  );
}

export const cssVars = (vars: Readonly<Record<`--${string}`, string | number>>): CSSProperties => vars;
