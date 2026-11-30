import Link from 'next/link';
import type {Metadata} from 'next';

export const metadata: Metadata = {title: 'Términos', robots: {index: false, follow: false}};

export default function TermsPage() {
  return (
    <main className="landing-wrap legal-page stack">
      <Link href="/" className="wordmark">FacturIA</Link>
      <h1>Términos de la vista previa</h1>
      <p>Esta versión es un recorrido de demostración con datos ficticios. El espacio con cuenta guarda estructuras de prueba con folios internos. Las descargas PDF y XML son de demostración y carecen de validez fiscal. El demo no envía ni timbra facturas.</p>
    </main>
  );
}
