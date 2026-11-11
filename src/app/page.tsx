import {Contact} from '../components/landing/Contact';
import {FiscalData} from '../components/landing/FiscalData';
import {Hero} from '../components/landing/Hero';
import {HowItWorks} from '../components/landing/HowItWorks';
import {SiteFooter} from '../components/landing/SiteFooter';
import {SiteHeader} from '../components/landing/SiteHeader';
import {brand} from '../lib/brand';

export default function LandingPage() {
  // Sin dirección de contacto real no se muestra «Hablemos» (ni su enlace): nunca se publica un marcador.
  const contactEmail = brand.contactEmail.trim();
  return (
    <>
      <SiteHeader showContact={contactEmail !== ''} />
      <main>
        <Hero />
        <HowItWorks />
        <FiscalData />
        {contactEmail !== '' && <Contact email={contactEmail} />}
      </main>
      <SiteFooter />
    </>
  );
}
