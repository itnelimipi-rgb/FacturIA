import {Pencil} from 'lucide-react';
import {Corners} from '../ui/Corners';
import {Tag} from '../ui/Tag';
import {Container, Eyebrow, Section, SectionTitle} from './parts';

const asked = [
  {n: '01', name: 'RFC del cliente', how: 'Lo escribes tú. Ej. XXXX000000XXX'},
  {n: '02', name: 'Código postal', how: 'Lo escribes tú. Ej. 00000'},
  {n: '03', name: 'Régimen fiscal', how: 'Lo eliges tú de una lista'},
];
const headCell = 'px-6 py-3 text-[13px] leading-6 font-semibold tracking-[.08em] uppercase';

export function FiscalData() {
  return (
    <Section id="datos" className="py-[clamp(56px,8vw,112px)]">
      <Container className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,460px),1fr))] items-center gap-[clamp(40px,5vw,80px)]">
        <div>
          <Eyebrow className="mb-3.5">Datos fiscales</Eyebrow>
          <SectionTitle>Si no lo dijiste, no lo inventa. Te lo pregunta.</SectionTitle>
          <p className="mt-5 mb-0 max-w-[30em] text-[clamp(16px,.3vw_+_15px,19px)] leading-[1.6] text-ink-muted">
            El asistente no rellena por su cuenta el RFC, el código postal ni el régimen fiscal de tu cliente. Si falta alguno, te lo pide y espera tu respuesta antes de seguir.
          </p>
          <p className="mt-[22px] mb-0 flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[15px] text-ink-muted">
            Mientras falte algo, la factura queda como
            <Tag tone="violet" icon={<Pencil aria-hidden="true" size={14} strokeWidth={1.5} className="flex-none" />}>Borrador: faltan datos</Tag>
          </p>
        </div>
        <div role="group" aria-label="Datos que el asistente te pide" className="blueprint min-w-0">
          <Corners />
          <div className="flex flex-wrap border-b border-frame">
            <span className={`${headCell} flex-[1_1_200px] text-ink`}>Datos que te pide</span>
            <span className={`${headCell} border-l border-frame text-ink-muted`}>Los pones tú</span>
          </div>
          {asked.map(item => (
            <div key={item.n} className="flex flex-wrap items-baseline gap-x-5 gap-y-1.5 border-b border-line px-6 py-5">
              <span className="w-7 text-[13px] font-semibold text-cyan-deep tabular-nums">{item.n}</span>
              <span className="flex-[1_1_150px] font-display text-[19px] leading-[1.3] font-semibold text-ink">{item.name}</span>
              <span className="flex-[1_1_190px] text-[15px] leading-normal text-ink-muted">{item.how}</span>
            </div>
          ))}
          <p className="m-0 border-t border-frame px-6 py-3.5 text-sm leading-normal text-ink-muted">Si falta uno, el asistente se detiene y te lo pregunta.</p>
        </div>
      </Container>
    </Section>
  );
}
