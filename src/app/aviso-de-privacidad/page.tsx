import Link from 'next/link';
import type {Metadata} from 'next';

export const metadata: Metadata = {title: 'Aviso de privacidad', robots: {index: false, follow: false}};

export default function PrivacyPage() {
  return (
    <main className="landing-wrap legal-page stack">
      <Link href="/" className="wordmark">FacturIA</Link>
      <h1>Aviso de privacidad de la vista previa</h1>
      <p>Usa datos ficticios. FacturIA guarda en el borrador los datos de prueba, los últimos 10 intercambios del chat y el resumen del pago. La lectura de comprobantes se realiza en tu dispositivo. Del comprobante solo se conservan monto, moneda y fecha detectados.</p>
      <p>Cuando FacturIA necesita un análisis adicional, se comparte el mensaje actual con el proveedor de IA (Anthropic), enmascarando RFC, correos e identificadores numéricos largos. El navegador guarda tu preferencia de apariencia.</p>
      <p>Las cuentas de esta vista previa son de prueba. Usa datos ficticios.</p>
    </main>
  );
}
