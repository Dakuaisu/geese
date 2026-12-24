import { useEffect, useRef, type ReactNode } from 'react';

type Props = { readonly label: string; readonly className?: string; readonly onClose: () => void; readonly children: ReactNode };

export function Dialog({ label, className = '', onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} className={`dialog ${className}`} aria-label={label} onCancel={(event) => { event.preventDefault(); onClose(); }}>
      {children}
    </dialog>
  );
}

type QuestionProps = { readonly text: string; readonly yes?: string | undefined; readonly no: string; readonly onYes: () => void; readonly onNo: () => void };
export function Question({ text, yes, no, onYes, onNo }: QuestionProps) {
  return (
    <Dialog label={text} onClose={onNo}>
      <p>{text}</p>
      <div className="answers">
        {yes && <button className="button" onClick={onYes}>{yes}</button>}
        <button className="button plain" onClick={onNo}>{no}</button>
      </div>
    </Dialog>
  );
}
