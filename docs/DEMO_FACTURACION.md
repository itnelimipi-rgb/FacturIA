# FacturIA · Demo conectado de facturación por chat

El demo usa cuentas, sesiones y registros de PostgreSQL. Recibe una venta en
español, prepara un borrador editable y genera un PDF y un XML de demostración al confirmar.
Cada estructura tiene un folio interno `DEMO-…`, `demo: true` y
`validezFiscal: false`. El demo no integra timbrado, CSD, generación de CFDI ni PDF fiscal, envío al comprador ni cancelación ante el SAT. Usa datos ficticios.

## Revisión manual

1. Abre `http://127.0.0.1:3000/iniciar-sesion` con la cuenta local preparada.
   Puedes ver la primera estructura en **Mis facturas** o registrar otra cuenta
   de prueba para empezar con un espacio vacío.
2. En **Facturar**, pulsa **Cargar venta de ejemplo**. Aparece el
   mensaje y se agregan una ficha de emisor y una de cliente ficticios si
   faltaban. Pulsa **Enviar a FacturIA**.
   El perfil ficticio aporta la clave de producto 10326000 y la de unidad H87.
   Puedes cambiar ambas en Ajustes o en el borrador. Al crear una cuenta se
   solicitan como claves habituales opcionales.
3. Revisa cantidad, concepto, ficha del comprador y resumen. La operación de
   ejemplo declara 200 ramos, $18,000 MXN antes de IVA y una tasa de 16% elegida
   para ilustrar el cálculo. El total esperado es $20,880.00 MXN.
4. Pulsa **Revisar factura**, luego **Guardar factura demo** y descarga
   los archivos PDF y XML. Al volver a iniciar sesión debe seguir en **Mis facturas**.
5. Prueba **Vendí 24 cajas de rosa a Cliente Ficticio por 900 pesos mexicanos**.
   La cantidad existe en la frase, pero el tipo de importe y la tasa de IVA
   son ambiguos. Busca los campos pendientes y verifica que no se pueda
   confirmar hasta completarlos. Puedes guardar el borrador y reanudarlo.
6. Prueba **Captura manual** y pregunta en el chat qué te falta. Los datos
   inequívocos se guardan directamente en campos editables del borrador. Usa
   **Volver a Facturar** para salir o **Eliminar borrador** para quitarlo del
   espacio de prueba. También puedes eliminarlo desde **Mis facturas**.
7. En **Leer transferencia**, pega el texto, carga un PDF o una captura, o usa
   el comprobante de ejemplo. Revisa el monto y aplica la forma de pago. El
   comprobante se lee localmente. Su importe solo se usa como subtotal si
   confirmas que corresponde a esta venta antes de IVA.

El demo admite un concepto de ingreso nacional en MXN por estructura. Las
claves de producto, unidad, régimen y uso se revisan por formato y son
ilustrativas. Las tasas de ejemplo son 0%, 16% y exento. Se necesita revisión
humana de todas las propuestas, incluidos los datos detectados en texto libre.

## Configuración local

1. Revisa [desarrollo local](DESARROLLO_LOCAL.md) para iniciar PostgreSQL.
   Usa una base de pruebas y el mismo origen de la aplicación que declaraste
   en `BETTER_AUTH_URL`. Para el entorno local preparado usa
   `http://127.0.0.1:3000`.
2. Agrega `ANTHROPIC_API_KEY` a `.env.local`. Si tu clave no está limitada a
   un workspace, agrega `ANTHROPIC_WORKSPACE_ID`. El ID de organización es una
   referencia opcional. La clave la lee el servidor y permanece fuera de Git.
   [Autenticación de Claude](https://platform.claude.com/docs/en/manage-claude/authentication)
3. `FACTURIA_INVOICE_MODEL` define el modelo de facturación. El valor por defecto
   es `claude-sonnet-5-5` con razonamiento adaptativo. También admite
   `claude-haiku-5-5`. El formulario permite análisis normal o alto.
   El análisis respeta el límite diario del servidor y el límite por cuenta.
   Sin Claude se usa la detección local de expresiones explícitas y la
   captura manual sigue disponible. Reinicia la app al editar `.env.local`.
4. Ejecuta `npm run db:migrate` y `npm run dev`. Activa `ALLOW_SIGNUP=true`
   solo en la base de pruebas si quieres registrar cuentas. El correo de
   recuperación usa el proveedor configurado. Si está desactivado, el flujo
   de recuperación se puede recorrer con un correo simulado.

`node --env-file=.env.local scripts/verify-invoice-demo.mjs` comprueba el flujo
HTTP contra el servidor local, utiliza ventas ficticias con Claude y prepara
una cuenta de revisión. Escribe las credenciales generadas en
`.facturia-local/cuenta-revision-demo.txt`, un archivo ignorado por Git.

## Cómo se decide qué guardar

El asistente propone nombre del comprador, producto, cantidad y unidad en
salida estructurada. La aplicación conserva citas literales del mensaje y
descarta propuestas sin respaldo verificable. Las citas prueban que una
cadena aparece en el texto, por lo que el usuario confirma su interpretación.
Se envía solamente el texto de la venta a Claude, con RFC y correos
enmascarados. Nunca se envían al modelo fichas de clientes, archivos de sello
ni datos de la cuenta. [Salidas estructuradas de Claude](https://platform.claude.com/docs/es/build-with-claude/structured-outputs)

Los importes provienen de expresiones explícitas o de la captura. Por ejemplo,
`140 con IVA incluido` con tasa de 16% produce subtotal $120.69, IVA $19.31 y
total $140.00. Si dices explícitamente «cada ramo», el importe es por unidad.
Una ficha guardada completa el receptor si coincide
sin ambigüedad con la venta. Los datos faltantes quedan visibles en el
formulario. El backend revalida al confirmar, impide contradicciones de
importe y guarda una copia de la estructura con el folio en una única
transacción. Repetir la confirmación conserva el folio. Cada consulta y
modificación de registros se limita a la cuenta autenticada.

## Si la persona que pagó es desconocida

Para una factura nominativa solicita nombre fiscal, RFC, código postal fiscal,
régimen y uso de CFDI del receptor. Puede darte esos datos por mensaje. El CEP
permite documentar un pago SPEI y puede descargarse en PDF o XML, pero la cuenta
que pagó puede ser de otra persona. El XML del CEP acredita el pago y es un
documento distinto del XML fiscal de la venta.
[Datos del receptor según el SAT](https://wwwmat.sat.gob.mx/aplicacion/75169/servicio-de-facturacion-cfdi-version-4.0-)
[Comprobante electrónico de pago de Banxico](https://www.banxico.org.mx/footer-es/preguntas-frecuentes-dudas-ba.html)

Cuando corresponda facturar operaciones con el público en general, registra
las ventas para la factura global del periodo que corresponda. El demo actual
permite guardar la operación pendiente y explica esa opción. La factura
global requiere su propio flujo, con periodo y los demás campos del SAT.
[RMF 2026](https://sat.gob.mx/minisitio/NormatividadRMFyRGCE/documentos2026/rmf/rmf/RMF_2026-DOF-28122025.pdf)

## Qué tendría que resolver la versión fiscal

- **Operación florícola.** Para flor de corte de Villa Guerrero y Tenancingo,
  representa la unidad que usa quien vende, como caja, ramo, docena o tallo.
  Mantén un catálogo por empresa con equivalencias y claves confirmadas para
  los productos que realmente maneja. Valida con usuarios cómo registran
  mayoreo, variedades, mermas y ventas mixtas. Son hipótesis de producto para
  entrevistas, no resultados de encuestas. [Agricultura Estado de México](https://www.gob.mx/agricultura/edomex/articulos/las-flores-de-nuestro-estado)
- **Impuestos.** La Ley del IVA contempla tratamientos que dependen de la
  operación, entre ellos supuestos para vegetales no industrializados y
  exportaciones. La descripción «flores» por sí sola no determina una tasa.
  Integra reglas revisadas con el contador para producto, transformación,
  complementos, exportación y objeto de impuesto. Conserva el dato fiscal
  aplicado y su origen en cada operación. [Ley del IVA](https://portalhcd.diputados.gob.mx/LeyesBiblio/PortalWeb/Leyes/Vigentes/PDF/77_230421.pdf)
- **Validación CFDI 4.0.** Requiere verificar datos fiscales del emisor y
  receptor, domicilio de expedición, uso de CFDI, moneda y campos de unidad,
  producto e impuestos contra los catálogos y sus compatibilidades. Agrega
  descuentos, varios conceptos y redondeo de acuerdo con el Anexo 20. Valida
  el XML completo antes de enviarlo al servicio de certificación.
  [Anexo 20 del SAT](https://wwwmat.sat.gob.mx/consultas/35025/formato-de-factura-electronica-%28anexo-20%29)
  [Datos del receptor](https://wwwmat.sat.gob.mx/cs/Satellite?blobcol=urldata&blobkey=id&blobtable=MungoBlobs&blobwhere=1461175167996&ssbinary=true)
- **Timbrado y entrega.** Usa un CSD del emisor con resguardo privado de
  certificados y llaves, y una integración de pruebas con un PAC autorizado.
  Implementa reintentos que no dupliquen timbres, conserva XML y respuesta de
  certificación, y genera el PDF representativo a partir del XML timbrado antes
  de habilitar el envío. [CSD del SAT](https://www.sat.gob.mx/portal/public/tramites/certificado-de-sello-digital)
  [PAC autorizados](https://www.sat.gob.mx/portal/public/tramites/lista-de-proveedores-autorizados-de-certificacion-de-cfdi)
- **Posventa.** Conserva el historial y las relaciones de cada comprobante.
  Diferencia el estado obtenido del PAC de la acción del usuario. Gestiona
  pagos diferidos y solicitudes de cancelación con sus motivos, aceptación y
  comprobantes relacionados cuando corresponda.
  [Recepción de pagos](https://www.sat.gob.mx/portal/public/tramites/complemento-recepcion-de-pagos)
  [Cancelación de facturas](https://wwwmat.sat.gob.mx/consultas/91447/nuevo-esquema-de-cancelacion)

Antes de operar con datos reales, prueba integración con un PAC en un entorno
aislado, restablecimiento y verificación de correo, respaldo y restauración
de las nuevas tablas, tratamiento de datos, observabilidad sin secretos y
control de acceso en el entorno desplegado.
