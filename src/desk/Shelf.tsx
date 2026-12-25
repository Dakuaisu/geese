import { useEffect, useRef } from 'react';
import { tools, type Kind, type ToolId } from '../engine/content';
import { fits, fullPrice, isBlocked, minutesLeft, movePrice, onDesk, price, toolsToday, type State } from '../engine';
import type { Stage } from '../play/stage';
import { isCalm } from '../ui/layout';
import { Hand } from './Hand';
import { ToolArt } from './toolArt';

export const toolKeys: Readonly<Record<ToolId, string>> = { scale: 'Q', tub: 'W', phone: 'E', lens: 'R', receipts: 'A', cards: 'S', test: 'D', camera: 'F' };

export type ToolLook = 'no-time' | 'picked' | 'lit' | 'dim' | 'plain';

/** Lit tools can check the picked claim. If nothing can check it any more, nothing is dimmed. */
export function lookOf(stage: Stage, tool: ToolId): ToolLook {
  const { shown, claim } = stage;
  const job = onDesk(shown);
  if (fullPrice(shown, tool) > minutesLeft(shown)) return 'no-time';
  if (!job || stage.paper !== 'here') return 'plain';
  if (claim === null) return stage.tool === null ? 'plain' : stage.tool === tool ? 'picked' : 'dim';
  if (fits(job, claim, tool)) return 'lit';
  return toolsToday(shown).some((id) => fits(job, claim, id)) ? 'dim' : 'plain';
}

const notes: Readonly<Record<ToolLook, string>> = {
  'no-time': 'No time', picked: 'Now tap a claim it can check', lit: 'Can check this claim', dim: 'Can’t check this claim', plain: '',
};

type Props = {
  readonly stage: Stage;
  readonly guests: Readonly<Partial<Record<ToolId, Kind>>>;
  readonly showHand: boolean;
  /** The day hasn't started. A goose can be moved, and that's all. */
  readonly resting: boolean;
  /** On a phone, the tools that can check the picked claim move to the front. */
  readonly frontFirst: boolean;
  readonly onPick: (tool: ToolId) => void;
  readonly onPoint: (tool: ToolId | null) => void;
};

const sitterOn = (shown: State, tool: ToolId) => shown.geese.find((goose) => goose.id === shown.sitting[tool])?.kind;

export function Shelf({ stage, guests, showHand, resting, frontFirst, onPick, onPoint }: Props) {
  const { shown, claim } = stage;
  const shelf = useRef<HTMLDivElement>(null);
  // The tools that fit have just moved to the front, so go there.
  useEffect(() => {
    if (frontFirst && claim !== null) shelf.current?.scrollTo({ left: 0, behavior: isCalm() ? 'auto' : 'smooth' });
  }, [frontFirst, claim]);
  const all = toolsToday(shown).map((tool) => ({ tool, look: lookOf(stage, tool) }));
  const job = onDesk(shown);
  const first = (tool: ToolId) => job !== null && stage.claim !== null && fits(job, stage.claim, tool);
  const ordered = frontFirst ? [...all].sort((a, b) => Number(first(b.tool)) - Number(first(a.tool))) : all;
  return (
    <div className="shelf" ref={shelf} role="group" aria-label="Tools" data-rows={Math.ceil(all.length / 2)}>
      {ordered.map(({ tool, look }) => {
        const { name } = tools[tool];
        const blocked = isBlocked(shown, tool);
        const useless = look === 'no-time' || (resting && !blocked);
        const minutes = `${price(shown, tool)}${blocked && movePrice(shown) > 0 ? ` + ${movePrice(shown)}` : ''} min`;
        return (
          <button
            key={tool} className="tool" data-tool={tool} data-look={look} data-goose={blocked || undefined} aria-disabled={useless || undefined}
            aria-pressed={look === 'picked'} aria-keyshortcuts={toolKeys[tool]}
            onClick={() => { if (!useless) onPick(tool); }}
            onPointerEnter={() => onPoint(tool)} onPointerLeave={() => onPoint(null)} onFocus={() => onPoint(tool)} onBlur={() => onPoint(null)}
          >
            {showHand && tool === 'tub' && <Hand />}
            <ToolArt tool={tool} sitter={blocked ? sitterOn(shown, tool) : undefined} guest={guests[tool]} />
            <b>{name}</b>
            <small>{look === 'no-time' ? 'No time' : minutes}</small>
            <kbd className="key" aria-hidden="true">{toolKeys[tool]}</kbd>
            {blocked && <span className="out-loud">. There’s a goose on it</span>}
            {notes[look] && look !== 'no-time' && <span className="out-loud">. {notes[look]}</span>}
          </button>
        );
      })}
    </div>
  );
}
