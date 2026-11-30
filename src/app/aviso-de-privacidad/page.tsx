import Link from 'next/link';
import type {Metadata} from 'next';

export const metadata: Metadata = {title: 'Aviso de privacidad', robots: {index: false, follow: false}};

export default function PrivacyPage() {
  return (
    <main className="landing-wrap legal-page stack">
      <Link href="/" className="wordmark">FacturIA</Link>
      <h1>Aviso de privacidad de la vista previa</h1>
      <p>Usa datos ficticios para probar las pantallas. El espacio con cuenta guarda tus datos de prueba en PostgreSQL. Cuando analizas una venta con Claude, se comparte el texto con el proveedor y se enmascaran RFC, correos e identificadores numéricos largos. La lectura de comprobantes se realiza en tu dispositivo. El navegador guarda tu preferencia de apariencia.</p>
      <p>Las cuentas de esta vista previa son de prueba. Usa datos ficticios.</p>
    </main>
  );
}
