import Link from 'next/link';
import {ArrowDown, ArrowRight} from 'lucide-react';
import {brand} from '../../lib/brand';
import {PrimaryLink} from '../ui/buttons';
import {ChatExample} from './ChatExample';
import {Container, Eyebrow, Section} from './parts';

/** El eslogan son dos frases; cada una va en su propia línea. */
const taglineLines = brand.tagline.match(/[^.]+\./g) ?? [brand.tagline];

export function Hero() {
  return (
    <Section className="pt-[clamp(20px,3.5vw,56px)] pb-[clamp(56px,8vw,112px)]">
      <Container>
        <Eyebrow className="mb-[clamp(14px,1.6vw,22px)] flex items-center gap-2.5">
          <span aria-hidden="true" className="size-2 flex-none bg-cyan" />
          Para {brand.audience}
        </Eyebrow>
        <h1 className="m-0 font-display text-[clamp(34px,3.2vw_+_22px,68px)] font-semibold leading-[1.06] tracking-[-0.03em] text-ink">
          {taglineLines.map(line => (
            <span key={line} className="block">{line.trim()}</span>
          ))}
        </h1>
        <div className="mt-[clamp(28px,3.6vw,52px)] grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] items-center gap-[clamp(40px,5vw,72px)]">
          <div>
            <p className="m-0 max-w-[32em] text-[clamp(17px,.5vw_+_15px,21px)] leading-[1.55] text-ink-muted">{brand.description}</p>
            <div className="mt-[clamp(24px,2.6vw,36px)] flex flex-wrap items-center gap-x-7 gap-y-3">
              <PrimaryLink href="/demo" size="lg" className="gap-3">
                Probar demo
                <ArrowRight aria-hidden="true" size={20} strokeWidth={1.5} className="flex-none" />
              </PrimaryLink>
              <Link href="#como" className="inline-flex min-h-11 items-center gap-2 text-base font-medium text-ink underline underline-offset-4 hover:text-cyan-deep">
                Ver cómo funciona
                <ArrowDown aria-hidden="true" size={18} strokeWidth={1.5} className="flex-none" />
              </Link>
            </div>
            <p className="mt-5 mb-0 text-sm text-ink-muted">{brand.demoNotice}</p>
          </div>
          <ChatExample />
        </div>
      </Container>
    </Section>
  );
}
