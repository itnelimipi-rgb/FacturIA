import type {ReactNode} from 'react';

/** Franja horizontal de la landing: margen lateral fluido; el relleno vertical lo pone cada sección. */
export function Section({id, className = '', children}: {id?: string; className?: string; children: ReactNode}) {
  return (
    <section id={id} className={`px-[clamp(20px,5.5vw,80px)] ${className}`}>
      {children}
    </section>
  );
}

export function Container({className = '', children}: {className?: string; children: ReactNode}) {
  return <div className={`mx-auto max-w-[1120px] ${className}`}>{children}</div>;
}

/** Antetítulo en mayúsculas, en cian de texto. */
export function Eyebrow({className = '', children}: {className?: string; children: ReactNode}) {
  return <p className={`m-0 text-[13px] font-semibold leading-[1.3] tracking-[.09em] text-cyan-deep uppercase ${className}`}>{children}</p>;
}

export function SectionTitle({className = '', children}: {className?: string; children: ReactNode}) {
  return <h2 className={`m-0 font-display text-[clamp(28px,1.8vw_+_21px,44px)] font-semibold leading-[1.12] tracking-[-0.025em] text-ink ${className}`}>{children}</h2>;
}
