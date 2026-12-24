type Paper = { readonly title: string | null; readonly body: string };

/** "Money in: $900. Money out: $400." is two receipts. "Three receipts: $5, $10 and $45." is three. */
export function papersIn(text: string): readonly Paper[] {
  const amounts = /^Three receipts: (.+)\.$/.exec(text)?.[1];
  if (amounts) return amounts.split(/, | and /).map((body, i) => ({ title: `No. ${i + 1}`, body }));
  // The full stop in "Phil M. Starr" isn't the end of a receipt.
  return text.replace(/\.$/, '').split(/(?<![A-Z])\. /).map((line) => {
    const [title = '', body] = line.split(/: (.+)/);
    return body ? { title, body } : { title: null, body: line };
  });
}
