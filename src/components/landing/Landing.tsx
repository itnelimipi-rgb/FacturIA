import Image from 'next/image';
import Link from 'next/link';
import {Check, CircleCheck, FileCheck, FileText, Flower2, FolderOpen, LockKeyhole, Pencil, Play, Plus, ShieldCheck, Smartphone, Users} from 'lucide-react';
import {brand} from '../../lib/brand';
import {SALES} from '../../lib/demo/script';
import {centsToMoney, totalCents} from '../../lib/demo/money';
import {ThemeToggle} from '../ui/Theme';

const benefits = [
  {icon: Users, title: 'Tus clientes, guardados', text: 'Reutiliza su RFC, código postal y régimen en la próxima factura.'},
  {icon: FileText, title: 'PDF y XML al momento', text: 'Descarga o envía el comprobante desde la pantalla de la factura.'},
  {icon: FolderOpen, title: 'Mis facturas, en orden', text: 'Busca por cliente, folio o mes y vuelve a tus borradores.'},
  {icon: Smartphone, title: 'En el celular o la computadora', text: 'Usa el mismo espacio en la bodega o en la oficina.'},
  {icon: LockKeyhole, title: 'Tu sello digital', text: 'Gestiona el certificado que usarás para timbrar tus facturas.'},
  {icon: Pencil, title: 'Corriges antes de timbrar', text: 'Revisa y cambia los datos antes de confirmar.'},
];

const examples = [
  '200 ramos de clavel a Cliente Ejemplo 4 por 18,000',
  'Factura a Cliente Ejemplo 2: 30 paquetes de gerbera, 6,600',
  'Vendí 100 docenas de rosa a Cliente Ejemplo 3 por 12,000',
];

const questions = [
  ['¿Qué necesito para empezar?', 'Puedes recorrer el demo con datos de ejemplo. Para el flujo de facturación se contemplan los datos de tu florícola y el certificado de sello digital.'],
  ['¿La factura es válida ante el SAT?', 'Las facturas del demo son de ejemplo. El timbrado de CFDI 4.0 se integrará en la siguiente etapa.'],
  ['¿Qué pasa si me equivoco?', 'Puedes corregir el borrador antes de confirmar. El demo también incluye el recorrido para cancelar una factura.'],
  ['¿Puedo compartir mis facturas con mi contador?', 'La pantalla de detalle incluye las acciones para descargar PDF y XML. En el demo puedes ver cómo se usarán.'],
  ['¿Cuánto cuesta?', 'Puedes probar el demo gratis y sin tarjeta. El precio del producto está por definirse.'],
];

const paths = [
  {title: 'Como se hace hoy', steps: ['Anotas la venta en una libreta.', 'Le pides a tu cliente su constancia otra vez.', 'Capturas campo por campo en el portal.', 'Buscas el PDF entre tus correos.']},
  {title: 'Con FacturIA', steps: ['Escribes la venta en un mensaje.', 'Reutilizas los datos guardados de tu cliente.', 'Revisas la hoja y confirmas.', 'La encuentras en Mis facturas.']},
];

function CallsToAction() {
  return (
    <div className="actions landing-actions">
      <Link className="button primary" href="/crear-cuenta"><Plus aria-hidden="true" />Crear cuenta</Link>
      <Link className="button" href="/demo"><Play aria-hidden="true" />Probar demo</Link>
    </div>
  );
}

function HeroPreview() {
  const sale = SALES[0];
  return (
    <div className="hero-visual">
      <div className="hero-photo">
        <Image src="/facturia/ramo-en-preparacion.webp" alt="Manos de una florista recortando los tallos de un ramo sobre una mesa de trabajo" fill sizes="(max-width: 900px) 100vw, 48vw" preload />
        <span className="photo-status"><CircleCheck aria-hidden="true" />Factura EJ-0005 timbrada · Ejemplo</span>
      </div>
      <div className="phone" role="img" aria-label="Ejemplo de un mensaje de venta y su factura lista para confirmar">
        <div className="phone-header">Nueva factura</div>
        <div className="phone-content" aria-hidden="true">
          <p className="phone-message">{sale.prompt}</p>
          <p>Listo. Revisa la factura y confírmala.</p>
          <div className="phone-paper">
            <div className="between"><strong>Factura</strong><span className="status success">Lista</span></div>
            <p>RFC CEC2107013M8</p>
            <p>Régimen 601</p>
            <div className="between phone-total"><strong>Total</strong><strong>{centsToMoney(totalCents(sale.subtotalCents))}</strong></div>
          </div>
          <span className="phone-action"><Check aria-hidden="true" />Confirmar</span>
        </div>
      </div>
    </div>
  );
}

export function Landing() {
  return (
    <div className="landing">
      <header className="landing-header landing-wrap">
        <Link href="/" className="wordmark">{brand.name}</Link>
        <nav aria-label="Sitio" className="landing-nav">
          <a href="#como">Cómo funciona</a><a href="#floricolas">Para florícolas</a><a href="#preguntas">Preguntas</a>
        </nav>
        <div className="actions">
          <ThemeToggle />
          <Link className="landing-login" href="/iniciar-sesion">Iniciar sesión</Link>
          <Link className="button" href="/crear-cuenta">Crear cuenta</Link>
        </div>
      </header>
      <main>
        <section className="landing-wrap landing-hero">
          <div className="hero-copy">
            <p className="audience"><Flower2 aria-hidden="true" />Para {brand.audience}</p>
            <h1><span>Escribe lo que vendiste.</span><span>Recibe tu factura lista.</span></h1>
            <p className="hero-lead">Le cuentas la venta al asistente como si mandaras un mensaje. Él arma el borrador, te pregunta lo que falte y tú lo revisas.</p>
            <CallsToAction />
            <ul className="hero-benefits">
              <li><FileCheck aria-hidden="true" />Factura CFDI 4.0</li>
              <li><LockKeyhole aria-hidden="true" />Sello digital</li>
              <li><Smartphone aria-hidden="true" />Desde tu celular</li>
            </ul>
          </div>
          <HeroPreview />
        </section>
        <section className="landing-section" id="como">
          <div className="landing-wrap landing-flow">
            <div className="landing-copy"><h2>De tu mensaje a tu factura.</h2><p>Tres pasos y ningún formulario largo. Si algo falta, el asistente te lo pregunta en el camino.</p></div>
            <ol className="landing-steps">
              <li><h3>Escribes la venta</h3><p>A quién, qué y por cuánto, con tus palabras.</p><div className="step-preview message-preview">50 cajas de rosa a Cliente Ejemplo por 9,500 más IVA</div></li>
              <li><h3>Revisas la hoja</h3><p>Ves la factura completa antes de confirmarla.</p><div className="step-preview white-paper"><div className="between"><span>50 cajas de rosa</span><strong>$9,500.00</strong></div><div className="between"><span>IVA</span><span>$1,520.00</span></div><div className="between paper-total"><strong>Total</strong><strong>$11,020.00</strong></div></div></li>
              <li><h3>Confirmas y la envías</h3><p>La encuentras en Mis facturas junto con PDF y XML.</p><div className="step-preview"><span className="status success"><CircleCheck aria-hidden="true" />Emitida · EJ-0006</span><div className="actions preview-actions"><span>PDF</span><span>XML</span><span>Enviar</span></div></div></li>
            </ol>
          </div>
        </section>
        <section className="landing-section" id="floricolas">
          <div className="landing-wrap landing-split">
            <div className="grower-photo"><Image src="/facturia/florista.webp" alt="Florista con mandil recortando un ramo envuelto en papel" fill sizes="(max-width: 900px) 100vw, 50vw" /></div>
            <div className="landing-copy">
              <h2>Escríbelo como lo dices en la bodega.</h2>
              <p>Por ramo, por caja o por paquete. Clavel, rosa, gerbera o crisantemo. Describe el concepto y el importe con tus palabras.</p>
              <div className="landing-examples"><span className="muted">Ejemplos de mensajes</span>{examples.map(example => <p key={example}>{example}</p>)}</div>
            </div>
          </div>
        </section>
        <section className="landing-section shaded" id="datos">
          <div className="landing-wrap landing-split">
            <div className="landing-copy">
              <ShieldCheck className="section-icon" aria-hidden="true" />
              <h2>Si no lo dijiste, no lo inventa. Te lo pregunta.</h2>
              <p>Si falta el RFC, el código postal o el régimen fiscal de tu cliente, la factura se queda como borrador hasta que completes esos datos.</p>
            </div>
            <div className="stack">
              <div className="white-paper landing-draft">
                <div className="between"><h3>Factura</h3><span className="status warning">Borrador: faltan datos</span></div>
                <div><span className="muted">Cliente</span><br /><strong>Cliente Ejemplo 4</strong></div>
                <div className="between detail-row"><span>RFC del cliente</span><strong>CEC2107013M8</strong></div>
                <div className="between detail-row paper-missing"><span>Código postal</span><strong>Falta</strong></div>
                <div className="between detail-row paper-missing"><span>Régimen fiscal</span><strong>Falta</strong></div>
                <div className="between paper-total"><strong>Total</strong><strong>$20,880.00</strong></div>
              </div>
              <p>Me faltan 2 datos de Cliente Ejemplo 4. Escríbelos como aparecen en su constancia.</p>
            </div>
          </div>
        </section>
        <section className="landing-section">
          <div className="landing-wrap landing-flow">
            <h2>Lo que necesitas para facturar. Nada más.</h2>
            <ul className="landing-benefits">{benefits.map(({icon: Icon, title, text}) => <li key={title}><Icon aria-hidden="true" /><div><h3>{title}</h3><p>{text}</p></div></li>)}</ul>
          </div>
        </section>
        <section className="landing-section">
          <div className="landing-wrap landing-flow">
            <h2>Menos vueltas por cada factura.</h2>
            <div className="landing-compare">{paths.map(({title, steps}) => <div key={title}><h3>{title}</h3><ul>{steps.map(step => <li key={step}>{step}</li>)}</ul></div>)}</div>
          </div>
        </section>
        <section className="landing-section" id="preguntas">
          <div className="landing-wrap landing-split faq">
            <h2>Preguntas frecuentes</h2>
            <div>{questions.map(([question, answer]) => <details key={question}><summary>{question}<Plus aria-hidden="true" /></summary><p>{answer}</p></details>)}</div>
          </div>
        </section>
        <section className="landing-section">
          <div className="landing-wrap landing-copy landing-close">
            <h2>Factura tu próxima venta desde el chat.</h2>
            <p>Explora el recorrido con una venta de ejemplo.</p>
            <CallsToAction />
          </div>
        </section>
      </main>
      <footer className="landing-section">
        <div className="landing-wrap landing-footer">
          <div><Link className="wordmark" href="/">{brand.name}</Link><p className="small">{brand.demoNotice}</p></div>
          <nav className="actions" aria-label="Información legal">
            <Link href="/aviso-de-privacidad">Aviso de privacidad</Link><Link href="/terminos">Términos</Link>
            {brand.contactEmail && <a href={`mailto:${brand.contactEmail}`}>Contacto</a>}
          </nav>
          <p className="small">Fotografías de <a href="https://www.direct2florist.co.uk/">direct2Florist</a>, <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>, vía <a href="https://commons.wikimedia.org/wiki/Special:ListFiles/Direct2Florist">Wikimedia Commons</a>. Recortadas para la portada.</p>
        </div>
      </footer>
    </div>
  );
}
