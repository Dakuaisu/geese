import { useState } from 'react';

const hasShareSheet = () => matchMedia('(pointer: coarse)').matches && typeof navigator.share === 'function';

/** The old way, for browsers and pages where the clipboard is off limits. */
function copyByHand(text: string): boolean {
  const area = document.createElement('textarea');
  area.value = text;
  area.style.cssText = 'position:fixed;opacity:0';
  document.body.append(area);
  area.select();
  const copied = document.execCommand('copy');
  area.remove();
  return copied;
}

async function send(text: string): Promise<'sent' | 'copied' | 'cancelled' | 'failed'> {
  if (hasShareSheet()) {
    try {
      await navigator.share({ text });
      return 'sent';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      // This browser can't share it after all, so copy it instead.
      if (!(error instanceof DOMException) && !(error instanceof TypeError)) throw error;
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch (error) {
    if (!(error instanceof DOMException) && !(error instanceof TypeError)) throw error;
    return copyByHand(text) ? 'copied' : 'failed';
  }
}

type Props = { readonly text: string; readonly label: string; readonly shareLabel: string; readonly done?: string; readonly disabled?: boolean };

/** Copies on a computer, and opens the share sheet on a phone that has one. */
export function ShareButton({ text, label, shareLabel, done = 'Copied', disabled = false }: Props) {
  const [last, setLast] = useState<{ readonly text: string; readonly result: Awaited<ReturnType<typeof send>> } | null>(null);
  // Once the text has changed, whatever was copied is out of date.
  const result = last?.text === text ? last.result : null;
  return (
    <div className="share">
      <button className="button" disabled={disabled} aria-disabled={disabled || undefined} onClick={() => void send(text).then((sent) => setLast({ text, result: sent }))}>{hasShareSheet() ? shareLabel : label}</button>
      <p role="status">{result === 'copied' ? done : ''}</p>
      {result === 'failed' && <label>Copy this yourself:<textarea readOnly rows={4} value={text} onFocus={(event) => event.currentTarget.select()} /></label>}
    </div>
  );
}
