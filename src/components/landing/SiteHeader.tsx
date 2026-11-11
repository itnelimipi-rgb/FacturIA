import {Wordmark} from '../ui/Wordmark';

const link = 'min-h-11 items-center px-3.5 text-[15px] font-medium text-ink no-underline hover:text-cyan-deep';

/** «Cómo funciona» y «Datos fiscales» solo cuentan en pantallas anchas; «Hablemos» solo si hay dirección de contacto. */
export function SiteHeader({showContact}: {showContact: boolean}) {
  return (
    <header className="px-[clamp(20px,5.5vw,80px)] py-[clamp(10px,1.4vw,20px)]">
      <div className="mx-auto flex min-h-[60px] max-w-[1120px] flex-wrap items-center justify-between gap-x-4">
        <Wordmark className="text-2xl" />
        <nav aria-label="Principal" className="flex items-center gap-1">
          <a href="#como" className={`${link} hidden md:inline-flex`}>Cómo funciona</a>
          <a href="#datos" className={`${link} hidden md:inline-flex`}>Datos fiscales</a>
          {showContact && <a href="#hablemos" className={`${link} inline-flex`}>Hablemos</a>}
        </nav>
      </div>
    </header>
  );
}
