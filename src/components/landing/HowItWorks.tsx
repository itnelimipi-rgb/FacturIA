import type {LucideIcon} from 'lucide-react';
import {CircleCheck, Download, FileCode, FileText, FolderCheck, MessageSquareText} from 'lucide-react';
import {Corners} from '../ui/Corners';
import {Container, Eyebrow, Section, SectionTitle} from './parts';

const icon = {'aria-hidden': true, strokeWidth: 1.5, className: 'flex-none'} as const;
const exampleBox = 'mt-auto border border-edge bg-paper px-3.5 py-3 text-sm leading-normal text-ink';
const fileChip = 'inline-flex items-center gap-1.5 border border-edge bg-paper px-[11px] py-[7px] text-[13px] leading-none font-semibold text-ink';

function Step({n, Icon, title, text, children}: {n: number; Icon: LucideIcon; title: string; text: string; children: React.ReactNode}) {
  return (
    <li className="blueprint flex flex-col gap-3.5 p-[clamp(20px,2.2vw,32px)]">
      <Corners />
      <div className="flex items-start justify-between text-ink">
        <span className="font-display text-[44px] leading-none font-semibold text-cyan-deep tabular-nums">{n}</span>
        <Icon {...icon} size={30} />
      </div>
      <h3 className="m-0 font-display text-[22px] leading-[1.2] font-semibold tracking-[-0.015em] text-ink">{title}</h3>
      <p className="m-0 text-base leading-[1.6] text-ink-muted">{text}</p>
      {children}
    </li>
  );
}

export function HowItWorks() {
  return (
    <Section id="como" className="py-[clamp(56px,8vw,112px)]">
      <Container>
        <Eyebrow className="mb-3.5">Cómo funciona</Eyebrow>
        <SectionTitle className="max-w-[20em]">De tu mensaje a tu factura, en tres pasos</SectionTitle>
        <ol className="mt-[clamp(32px,4vw,56px)] mb-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-[clamp(32px,3vw,44px)] p-0">
          <Step n={1} Icon={MessageSquareText} title="Escribes lo que vendiste" text="Cuéntalo con tus palabras: a quién, qué y por cuánto. Si falta un dato, el asistente te lo pregunta.">
            <div className={exampleBox}>
              Vendí 200 ramos de clavel a Cliente Ejemplo…
              <span aria-hidden="true" className="ml-0.5 inline-block h-[1.1em] w-0.5 bg-cyan-deep align-text-bottom" />
            </div>
          </Step>
          <Step n={2} Icon={CircleCheck} title="Confirmas" text="Revisas el resumen: cliente, concepto, importes y forma de pago. Si algo no cuadra, lo corriges.">
            <div className={exampleBox}>
              <div>Cliente Ejemplo, S.A. de C.V.</div>
              <div className="mt-1 flex items-baseline justify-between gap-3">
                <span className="text-ink-muted">Total</span>
                <strong className="font-display text-[17px] font-semibold tabular-nums">$20,880.00</strong>
              </div>
              <div className="mt-1 text-[12.5px] text-ink-muted">Importes de ejemplo</div>
            </div>
          </Step>
          <Step n={3} Icon={Download} title="Descargas y se guarda" text="Bajas tu PDF y tu XML, o la envías a tu cliente. Queda guardada en Mis facturas.">
            <div className="mt-auto grid gap-2.5">
              <div className="flex flex-wrap gap-2">
                <span className={fileChip}><FileText {...icon} size={16} />PDF</span>
                <span className={fileChip}><FileCode {...icon} size={16} />XML</span>
              </div>
              <div className="flex items-center gap-2 bg-green-tint px-3 py-2.5 text-sm leading-[1.3] font-semibold text-green">
                <FolderCheck {...icon} size={18} />
                Guardada en Mis facturas
              </div>
            </div>
          </Step>
        </ol>
      </Container>
    </Section>
  );
}
