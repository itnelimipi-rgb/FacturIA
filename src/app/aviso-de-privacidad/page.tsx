import Link from 'next/link';
import type {Metadata} from 'next';

export const metadata: Metadata = {title: 'Aviso de privacidad', robots: {index: false, follow: false}};

export default function PrivacyPage() {
  return (
    <main className="landing-wrap legal-page stack">
      <Link href="/" className="wordmark">FacturIA</Link>
      <h1>Aviso de privacidad de la vista previa</h1>
      <p>Usa datos ficticios para probar las pantallas. El demo mantiene temporalmente los datos del recorrido en la pestaña y guarda en el navegador tu preferencia de apariencia.</p>
      <p>El aviso del producto se publicará antes de habilitar el registro de cuentas reales.</p>
    </main>
  );
}
