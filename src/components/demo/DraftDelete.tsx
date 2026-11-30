'use client';

import {Trash2} from 'lucide-react';
import {useState} from 'react';
import {Modal} from '../ui/Modal';

export function DraftDelete({disabled, remove}: {disabled?: boolean; remove: () => Promise<boolean>}) {
  const [open, setOpen] = useState(false);
  return <>
    <button className="button text-button error" type="button" disabled={disabled} onClick={() => setOpen(true)}><Trash2 aria-hidden="true" />Eliminar borrador</button>
    {open && <Modal title="¿Eliminar este borrador?" onClose={() => {if (!disabled) setOpen(false);}}>
      <p>Se quitará de Mis facturas junto con sus datos.</p>
      <div className="actions">
        <button className="button" type="button" disabled={disabled} onClick={() => setOpen(false)}>Conservar</button>
        <button className="button danger-button" type="button" disabled={disabled} onClick={async () => {if (await remove()) setOpen(false);}}>Sí, eliminar borrador</button>
      </div>
    </Modal>}
  </>;
}
