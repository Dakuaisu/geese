// Nothing about a tool may give the answer away before it's used, because it can still be put back for free.
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { claims as written } from '../../content/game.mjs';
import { random, toolIds, type Kind, type ToolId } from '../../src/engine/content';
import type { ToyProps } from '../../src/toys/toy';

const orders = [100, 120, 160, 200, 240, 300, 400];
const nothing = () => {};
let toys: Readonly<Record<ToolId, ComponentType<ToyProps>>>;
let Footage: ComponentType<{ id: string; say: string; text: string; lie: boolean; who: 'kevin' }>;
beforeAll(async () => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: nothing });
  ({ toys } = await import('../../src/toys/ToyPanel'));
  ({ Footage } = await import('../../src/toys/footage'));
});

const unused = (tool: ToolId, id: string, kind: Kind, say: string, text: string, lie: boolean) =>
  renderToStaticMarkup(createElement(toys[tool], { claim: { id, kind, say, lie, sticker: false, checks: { [tool]: { text } } }, text, byBrenda: false, who: 'kevin', playing: false, play: nothing, finish: nothing, calm: false }));

describe.each(toolIds)('%s', (tool) => {
  it('looks the same for a true claim and a lie until it’s used', () => {
    let looked = 0;
    for (const claim of written) for (const difficulty of [0, 1, 2]) for (const n of orders) {
      const { say, checks } = claim.make({ n, place: 'Bath', model: 'classic', who: 'Kevin' }, random(`${claim.id}${n}`), difficulty);
      const [ifTrue, ifLie] = (checks as unknown as Partial<Record<ToolId, readonly [string, string]>>)[tool] ?? [];
      if (ifTrue === undefined || ifLie === undefined) continue;
      looked++;
      const kind = claim.kind as Kind;
      expect(unused(tool, claim.id, kind, say, ifLie, true) === unused(tool, claim.id, kind, say, ifTrue, false), `${claim.id}, difficulty ${difficulty}: “${say}”`).toBe(true);
    }
    expect(looked).toBeGreaterThan(0);
  });
});

it('the security camera shows as many pages as the worker says', () => {
  for (const pages of [300, 480, 900]) {
    const seen = renderToStaticMarkup(createElement(Footage, { id: 'read', say: `I read all ${pages} pages.`, text: '', lie: true, who: 'kevin' }));
    expect(seen.replaceAll('<!-- -->', '')).toContain(`>${pages} pages<`);
  }
});
