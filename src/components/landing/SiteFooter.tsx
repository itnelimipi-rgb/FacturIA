import {brand} from '../../lib/brand';
import {Wordmark} from '../ui/Wordmark';

export function SiteFooter() {
  return (
    <footer className="px-[clamp(20px,5.5vw,80px)] pb-[clamp(32px,3.5vw,48px)]">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-x-8 gap-y-3.5 border-t border-frame pt-6">
        <Wordmark className="text-xl" />
        <p className="m-0 text-sm leading-normal font-semibold text-ink">{brand.demoNotice}</p>
        <p className="m-0 text-[13px] leading-normal text-ink-muted">Factura electrónica CFDI 4.0. Importes de ejemplo.</p>
      </div>
    </footer>
  );
}
