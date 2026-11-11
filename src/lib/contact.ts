/**
 * El formulario «Hablemos» no envía nada a ningún servidor: arma un enlace `mailto:` y lo abre
 * el programa de correo de quien lo usa. La dirección de destino sale de `brand.contactEmail`.
 */
export function buildContactMailto(to: string, visitorEmail: string): string {
  const subject = 'Hablemos de mi florícola';
  const body = `Hola, me gustaría ver cómo se vería con mis ventas.\n\nMi correo: ${visitorEmail.trim()}`;
  return `mailto:${to.trim()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
