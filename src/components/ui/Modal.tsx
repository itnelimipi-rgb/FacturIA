'use client';

import {X} from 'lucide-react';
import {useEffect, useId, useRef, type ReactNode} from 'react';

export function Modal({title, onClose, children, drawer = false}: {title: string; onClose: () => void; children: ReactNode; drawer?: boolean}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog ref={ref} className={drawer ? 'modal drawer' : 'modal'} aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="modal-body">
        <header className="between">
          <h2 id={titleId}>{title}</h2>
          <button className="button icon-button" type="button" aria-label={drawer ? 'Cerrar menú' : 'Cerrar'} onClick={onClose}><X aria-hidden="true" /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
