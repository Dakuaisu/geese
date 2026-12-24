import { useEffect, useRef, type ReactNode } from 'react';

type Props = { readonly label: string; readonly className?: string; readonly onClose: () => void; readonly children: ReactNode };

export function Dialog({ label, className = '', onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // Browsers pick the first button, whatever it does.
    dialog?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true });
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} className={`dialog ${className}`} aria-label={label} onCancel={(event) => { event.preventDefault(); onClose(); }}>
      {children}
    </dialog>
  );
}

type QuestionProps = {
  readonly text: string;
  readonly yes?: string | undefined;
  readonly no: string;
  /** Yes can't be undone, so pressing Enter twice says no. */
  readonly final?: boolean;
  readonly onYes: () => void;
  readonly onNo: () => void;
};
export function Question({ text, yes, no, final = false, onYes, onNo }: QuestionProps) {
  return (
    <Dialog label={text} onClose={onNo}>
      <p>{text}</p>
      <div className="answers">
        {yes && <button className="button" onClick={onYes}>{yes}</button>}
        <button className="button plain" data-first={final || undefined} onClick={onNo}>{no}</button>
      </div>
    </Dialog>
  );
}
