import { expect, it } from 'vitest';
import { claims as written } from '../../content/game.mjs';
import { random } from '../../src/engine/content';
import { papersIn } from '../../src/toys/papers';

const context = { n: 200, place: 'Bath', model: 'classic', who: 'Gary' };
const results: readonly string[] = written.flatMap((claim) => [0, 1, 2].flatMap((difficulty) => {
  const { checks } = claim.make(context, random(claim.id), difficulty);
  return 'receipts' in checks ? (checks.receipts as string[]) : [];
}));

it('puts every number and name on a receipt', () => {
  expect(results.length).toBeGreaterThan(60);
  for (const text of results) {
    const papers = papersIn(text).map(({ title, body }) => `${title ?? ''} ${body}`).join(' ');
    const words = text.replace(/^Three receipts: /, '').split(/[\s:,]+|\.(?=\s|$)/).filter((word) => word && word !== 'and');
    expect(words.filter((word) => !papers.includes(word))).toEqual([]);
  }
});

it('gives each receipt its own paper', () => {
  expect(papersIn('Three receipts: $5, $10 and $45.').map((paper) => paper.body)).toEqual(['$5', '$10', '$45']);
  expect(papersIn('Money in: $900. Money out: $1400.')).toEqual([{ title: 'Money in', body: '$900' }, { title: 'Money out', body: '$1400' }]);
  expect(papersIn('Sold: one duck, to a Mr Phil M. Starr.')).toEqual([{ title: 'Sold', body: 'one duck, to a Mr Phil M. Starr' }]);
});
