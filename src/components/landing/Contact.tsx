import {Corners} from '../ui/Corners';
import {ContactForm} from './ContactForm';
import {Eyebrow, Section, SectionTitle} from './parts';

/** Solo se monta si `brand.contactEmail` tiene una dirección real. */
export function Contact({email}: {email: string}) {
  return (
    <Section id="hablemos" className="pt-[clamp(24px,3vw,40px)] pb-[clamp(56px,8vw,112px)]">
      <div className="blueprint mx-auto grid max-w-[1120px] grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] items-center gap-[clamp(28px,4vw,64px)] p-[clamp(24px,4vw,64px)]">
        <Corners />
        <div>
          <Eyebrow className="mb-3.5">Hablemos</Eyebrow>
          <SectionTitle>Hablemos de tu florícola</SectionTitle>
          <p className="mt-[18px] mb-0 max-w-[26em] text-[clamp(16px,.3vw_+_15px,19px)] leading-[1.6] text-ink-muted">
            Déjanos tu correo y te escribimos para mostrarte cómo se vería con tus ventas.
          </p>
        </div>
        <ContactForm email={email} />
      </div>
    </Section>
  );
}
