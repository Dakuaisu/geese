import type { ReactNode } from 'react';
import type { Kind, ToolId } from '../engine/content';
import { GooseShapes } from '../room/GooseArt';
import { Art } from '../ui/Art';

type Picture = { readonly name: string; readonly x: number; readonly y: number; readonly w: number; readonly h: number };
const pictures: Readonly<Record<ToolId, Picture>> = {
  scale: { name: 'scale', x: 0, y: 14, w: 200, h: 172 },
  tub: { name: 'tub', x: 0, y: 0, w: 220, h: 160 },
  phone: { name: 'phone', x: -10, y: -14, w: 200, h: 164 },
  lens: { name: 'lens', x: -16, y: -8, w: 170, h: 156 },
  receipts: { name: 'receipts', x: -20, y: 0, w: 180, h: 172 },
  cards: { name: 'cards', x: -4, y: 0, w: 188, h: 136 },
  test: { name: 'bench', x: 0, y: 30, w: 180, h: 126 },
  camera: { name: 'camera', x: 0, y: 0, w: 170, h: 146 },
};

type Props = {
  readonly tool: ToolId;
  /** Sitting on it, so it can't be used. */
  readonly sitter?: Kind | undefined;
  /** In the bath, or on the phone. Doesn't get in the way. */
  readonly guest?: Kind | undefined;
  readonly className?: string;
};

export function ToolArt({ tool, sitter, guest, className }: Props) {
  const { name, x, y, w, h } = pictures[tool];
  const middle = x + w / 2;
  const back: ReactNode = guest && (
    <g className="guest" transform={tool === 'tub' ? 'translate(96 -58) scale(.62)' : 'translate(62 -74) scale(.7)'}><GooseShapes kind={guest} legs={false} pose={tool === 'phone' ? 'honk' : 'side'} /></g>
  );
  return (
    <Art className={className} box={`${x} ${y} ${w} ${h}`}>
      {back}
      {tool === 'scale' && <use href="#crate" x="50" y="18" />}
      <use href={`#${name}`} />
      {sitter && <g className="sitter" transform={`translate(${middle - 76} ${y + h * 0.78 - 128}) scale(.65)`}><GooseShapes kind={sitter} legs={false} /></g>}
    </Art>
  );
}
