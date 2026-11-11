import {Corners} from '../ui/Corners';
import {Tag} from '../ui/Tag';

const missing = ['RFC', 'Código postal', 'Régimen fiscal'];

/** Conversación de ejemplo del héroe: texto fijo, sin ninguna lógica. */
export function ChatExample() {
  return (
    <figure aria-label="Ejemplo de conversación con el asistente" className="blueprint m-0 min-w-0 bg-paper">
      <Corners />
      <div className="flex items-center justify-between gap-3 border-b border-line px-[18px] py-3">
        <span className="text-[13px] font-semibold tracking-[.06em] text-ink-muted uppercase">Chat de ejemplo</span>
        <Tag tone="violet" size="sm">Demo</Tag>
      </div>
      <div className="grid gap-4 p-[clamp(16px,2vw,24px)]">
        <div className="max-w-[88%] justify-self-end">
          <div className="mb-1 text-right text-xs font-semibold text-ink-muted">Tú</div>
          <div className="bg-bubble px-3.5 py-3 text-[15px] leading-normal text-on-bubble">
            Vendí 200 ramos de clavel a Cliente Ejemplo por 18,000 más IVA, pago por transferencia
          </div>
        </div>
        <div className="max-w-[94%] justify-self-start">
          <div className="mb-1 text-xs font-semibold text-ink-muted">Asistente</div>
          <div className="border border-edge px-3.5 py-3 text-[15px] leading-normal text-ink">
            Me faltan 3 datos de tu cliente para hacer la factura. No los invento: dímelos tú.
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {missing.map(label => (
              <div key={label} className="border border-dashed border-edge px-2.5 py-[9px] text-[13px] leading-[1.3] font-semibold text-ink">
                {label}
                <span className="block font-normal text-ink-muted">Falta</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <figcaption className="border-t border-line px-[18px] pt-2.5 pb-3.5 text-[12.5px] text-ink-muted">Ejemplo ilustrativo. Importes de ejemplo.</figcaption>
    </figure>
  );
}
