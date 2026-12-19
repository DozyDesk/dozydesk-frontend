import { useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { MdClose } from 'react-icons/md';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** A panel from the side for forms; a small box for questions. */
  variant?: 'sheet' | 'dialog';
  /** Shown beside the title, such as a status badge. */
  aside?: ReactNode;
}

export function Modal({ title, onClose, children, variant = 'sheet', aside }: ModalProps) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    // showModal traps focus and closes on Escape; test browsers may not have it.
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  }, []);

  return (
    <dialog
      ref={ref}
      className={variant}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // A click on the dimmed area outside the panel closes it.
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="modal-frame">
        <div className="modal-head">
          <h2>{title}</h2>
          {aside}
          <button type="button" className="icon-button" aria-label={t('close')} onClick={onClose}>
            <MdClose aria-hidden />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </dialog>
  );
}
