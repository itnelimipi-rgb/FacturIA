import type {ReactNode} from 'react';

/** Burbuja de la persona (a la derecha). `note` va debajo, como «Importes de ejemplo». */
export function UserBubble({note, children}: {note?: string; children: ReactNode}) {
  return (
    <div className="max-w-[88%] self-end">
      <div className="mb-1 text-right text-xs font-semibold text-ink-muted">Tú</div>
      <div className="bg-bubble px-3.5 py-3 text-[15px] leading-[1.45] text-on-bubble">{children}</div>
      {note && <div className="mt-1 text-right text-xs leading-[1.3] text-ink-muted">{note}</div>}
    </div>
  );
}

/** Respuesta del asistente (a la izquierda, con borde). */
export function AssistantBubble({children}: {children: ReactNode}) {
  return (
    <div className="max-w-[94%] self-start">
      <div className="mb-1 text-xs font-semibold text-ink-muted">Asistente</div>
      <div className="border border-edge px-3.5 py-3 text-[15px] leading-[1.45] text-ink">{children}</div>
    </div>
  );
}
