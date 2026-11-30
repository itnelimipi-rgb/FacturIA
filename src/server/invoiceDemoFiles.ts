import PDFDocument from 'pdfkit';
import {XMLBuilder} from 'fast-xml-parser';
import {fiscalNote, type InvoiceOutput} from '../lib/invoiceDemo';

type Status = 'saved' | 'canceled';

export function invoiceDemoXml(invoice: InvoiceOutput, status: Status) {
  const builder = new XMLBuilder({ignoreAttributes: false, format: true});
  const xml = builder.build({FacturaDemo: {
    '@_xmlns': 'urn:facturia:demo:1',
    '@_version': '1',
    '@_validezFiscal': 'false',
    '@_estado': status === 'canceled' ? 'Cancelada' : 'Guardada',
    Aviso: fiscalNote,
    FolioInterno: invoice.folioInterno,
    Tipo: invoice.tipo,
    Emisor: invoice.emisor,
    Receptor: invoice.receptor,
    Conceptos: {Concepto: invoice.conceptos},
    Pago: invoice.pago,
    Importes: invoice.importes,
  }});
  // XML 1.0 cannot represent these control characters, even when fields originate in a text form.
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + [...xml as string].filter(char => {
    const code = char.codePointAt(0)!;
    return code === 9 || code === 10 || code === 13 || (code >= 32 && !(code >= 0xD800 && code <= 0xDFFF) && code !== 0xFFFE && code !== 0xFFFF);
  }).join('');
}

export async function invoiceDemoPdf(invoice: InvoiceOutput, status: Status, createdAt: string): Promise<Buffer> {
  const doc = new PDFDocument({
    size: 'A4', margin: 50,
    info: {Title: 'FacturIA · ' + invoice.folioInterno, Subject: 'DEMO · Sin validez fiscal'},
  });
  const chunks: Buffer[] = [];
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', chunk => chunks.push(chunk));
    doc.once('end', () => resolve(Buffer.concat(chunks)));
    doc.once('error', reject);
  });

  const price = (amount: string) => '$' + Number(amount).toLocaleString('es-MX', {minimumFractionDigits: 2, maximumFractionDigits: 2}) + ' ' + invoice.pago.moneda;
  const label = (text: string) => doc.font('Helvetica-Bold').fontSize(10).fillColor('#555555').text(text);
  const body = (text: string) => doc.font('Helvetica').fontSize(11).fillColor('#151515').text(text);
  function divider() {
    doc.moveDown(.6);
    doc.strokeColor('#C8C8C8').moveTo(50, doc.y).lineTo(545, doc.y).stroke();
    doc.moveDown(1);
  }

  doc.font('Helvetica-Bold').fontSize(16).fillColor('#111111').text('FacturIA');
  doc.moveDown(.6);
  doc.fontSize(30).text('Factura de demostración');
  doc.fontSize(12).fillColor('#9B2B20').text('DEMO · SIN VALIDEZ FISCAL');
  body('Folio interno ' + invoice.folioInterno + '  ·  Borrador del ' + createdAt.slice(0, 10));
  if (status === 'canceled') doc.font('Helvetica-Bold').fillColor('#9B2B20').text('CANCELADA EN EL DEMO');
  divider();

  label('EMISOR');
  body(invoice.emisor.name);
  body('RFC ' + invoice.emisor.rfc + '  ·  Régimen ' + invoice.emisor.regime + '  ·  CP ' + invoice.emisor.postalCode);
  doc.moveDown(.7);
  label('RECEPTOR');
  body(invoice.receptor.name);
  body('RFC ' + invoice.receptor.rfc + '  ·  Régimen ' + invoice.receptor.regime + '  ·  CP ' + invoice.receptor.postalCode);
  body('Uso de CFDI ' + invoice.receptor.cfdiUse);
  divider();

  label('CONCEPTO');
  for (const item of invoice.conceptos) {
    body(item.descripcion);
    body(item.cantidad + ' ' + item.unidad + '  ·  Precio unitario ' + price(item.valorUnitario));
    body('Producto ' + item.claveProdServ + '  ·  Unidad ' + item.claveUnidad + '  ·  IVA ' + item.iva.tratamiento);
  }
  doc.moveDown(.7);
  label('PAGO');
  body('Forma ' + invoice.pago.forma + '  ·  Método ' + invoice.pago.metodo);
  divider();

  body('Subtotal   ' + price(invoice.importes.subtotal));
  body('IVA   ' + price(invoice.importes.iva));
  doc.font('Helvetica-Bold').fontSize(19).text('Total   ' + price(invoice.importes.total));
  doc.moveDown();
  doc.font('Helvetica').fontSize(10).fillColor('#555555').text('Documento de prueba. Carece de timbre fiscal y de validez ante el SAT.');
  doc.end();
  return done;
}
