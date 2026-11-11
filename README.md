# FacturIA

Conciliación documental de movimientos bancarios y CFDI. Desarrollo en `sprint-1`;
la promoción a `main` requiere pruebas en staging y aprobación del usuario.
Los avances se publican como puntos de guardado en esa rama del repositorio
público, con la cuenta `d1512pb` y sin coautores de IA. `main` continúa intacto.

## Landing y demo (rama `demo-landing`)

Esta rama, creada desde `sprint-1`, reemplaza la interfaz anterior por una landing
y un demo simulado de «factura por chat» para florícolas de Villa Guerrero y
Tenancingo. El backend (`src/server`, `src/app/api`, migraciones y motores) no
cambió. El diseño aprobado está en [docs/diseno](docs/diseno/README.md).

| Ruta | Qué es |
| --- | --- |
| `/` | Landing: qué hace, cómo funciona y por qué el asistente no inventa datos fiscales |
| `/demo` | Chat simulado: pide RFC, código postal y régimen fiscal, muestra el resumen y «emite» una factura de ejemplo |
| `/demo/facturas` | «Mis facturas» con datos de ejemplo, búsqueda y filtros por mes y cliente |

El demo corre **sólo en el navegador** con un guion fijo: no llama a ninguna API
(tampoco a la de Claude), no usa base de datos, no guarda nada y no emite facturas
reales. Cada pantalla lo dice: «Demo con datos de ejemplo. No emite facturas
reales.» El nombre (provisional), el eslogan, la dirección de contacto y los
colores viven en `src/lib/brand.ts`; mientras `contactEmail` esté vacío no se
muestra la sección «Hablemos».

## Modos

- `/`, `/demo` y `/demo/facturas`: landing y demo simulado, sin base de datos.
- API (`/api/*`): cuentas, sesiones, perfil y registros persistentes en PostgreSQL.
  Requiere configurar la base y la autenticación; comienza vacía por usuario.
  **Esta rama no tiene pantallas para ella**: se retiró la interfaz de `/workspace`
  (registro, acceso, recuperación y panel). La API se usa directamente y con los
  scripts `scripts/verify-*-http.mjs`. `/api/health` no cambió.

El staging sigue publicado con la interfaz anterior hasta que se vuelva a anclar a
un commit nuevo: su [demo](https://web-staging-b090.up.railway.app/demo) y su
[espacio personal](https://web-staging-b090.up.railway.app/workspace) no son los de
esta rama.

## Prueba de uso sin ayuda

El [paquete de prueba](docs/prueba-usuario/00-EMPIEZA-AQUI.md) incluye un ZIP con
archivos sintéticos y una hoja de nueve tareas, en PDF rellenable o Markdown.
Extraer el ZIP y empezar por la hoja; no usar datos fiscales reales ni leer la
clave de revisión antes de terminar. Preparar el paquete no acredita que la
prueba de comprensión del propietario se haya realizado. El paquete describe la
interfaz anterior (la de staging): no aplica a la landing ni al demo de
`demo-landing`.

## Funciones implementadas

El incremento documental del **12 de octubre de 2026** está publicado y probado
en staging. Los resultados actuales y los checkpoints anteriores se distinguen
al final de este documento.

Las funciones de interfaz que se describen abajo (carga de archivos, Inicio guiado,
lectura de PDF/OCR y asistente local en el navegador, etc.) son las de la interfaz
de `sprint-1` (`b554c90`) y **no existen en `demo-landing`**; el backend y la API
que las respaldan sí se conservan.

- Importación XML CFDI 3.3/4.0: estructura, namespace, UUID, RFC, fechas, importes,
  descuentos e impuestos. Revalidación en servidor para el espacio persistente.
- CSV bancario con vista previa, errores por fila e importación idempotente.
- Conciliación por propietario, dirección, moneda, importe y ±3 días calendario.
  Un documento se vincula a un movimiento; resolución manual de ambigüedades,
  desvinculación y reanudación de búsqueda.
- Gastos manuales provisionales, sin inventar UUID ni timbre.
- Lectura local de PDF con PDF.js y OCR en español con Tesseract.js, ambos open
  source. Los campos son sugerencias editables: el usuario revisa RFC, proveedor,
  fecha, moneda, subtotal, IVA y retenciones antes de confirmar. No se calcula
  un IVA supuesto ni se convierte una imagen en un CFDI timbrado.
- Originales PDF/PNG/JPEG/WebP privados en PostgreSQL, sólo después de confirmar:
  hasta **5 MiB por archivo, 20 originales y 25 MiB por cuenta**. Descarga
  autenticada como adjunto, hash SHA-256 e idempotencia para reintentos.
- Descarga de respaldo JSON propio con XML originales y reporte CSV de movimientos.
- Restauración JSON v1 con vista previa, mismo RFC y espacio vacío; XML revalidado,
  perfil conservado y guardado completo en una transacción.
- Indicadores derivados de registros, separados por moneda, y asistente por
  reglas que resume los datos disponibles.
- Asistente de IA local **opcional y experimental** con WebLLM y Qwen2.5 0.5B.
  Requiere WebGPU y descarga aproximadamente 320 MB de modelo desde Hugging Face
  y MLC. Explica estados con contexto cualitativo en el dispositivo; no recibe
  importes, fechas, conteos ni referencias de registros. Las preguntas sobre cifras
  y resúmenes usan reglas verificadas, incluso con el modelo activo. No requiere
  clave de API ni servidor GPU. Las respuestas locales que no pasan los controles
  se descartan y se intenta responder con reglas. Las guías de revisión e
  importación también están disponibles por reglas, sin activar la IA.
- Consulta SOAP al servicio oficial SAT para un XML propio: vigencia, resultado,
  fecha y EFOS cuando la respuesta lo proporciona. Un documento no encontrado o
  una falla del servicio conserva `no_verificado`; una consulta no valida sellos.
- Notas de crédito y UUID relacionados, método PUE/PPD y lectura de Pagos 2.0
  (CFDI 4.0), con parcialidades, saldos y monedas declarados. Facturas I y notas E
  se muestran separadas; P tiene total XML cero/XXX y monto de pago independiente.
  E/P no se concilian automáticamente ni crean movimientos. CSV de comprobantes
  disponible; respaldo y restauración conservan metadatos con el XML original.
- Verificación de correo y recuperación de contraseña implementadas, desactivadas
  mientras falta configurar entrega. Adaptadores Resend HTTPS y SMTP con TLS;
  cuota diaria global y límites por cuenta almacenados en PostgreSQL.
- Autenticación, aislamiento por usuario, restricciones SQL, transacciones y
  auditoría de cambios. Pruebas del SQL y autenticación con PostgreSQL embebido.

PDF/OCR admite archivos de 5 MiB, imágenes de hasta 5 millones de píxeles,
PDF de hasta 10 páginas con texto o 3 escaneadas y lectura de hasta 60 segundos,
con cancelación. La demo conserva únicamente campos confirmados; los originales
privados pertenecen al espacio con cuenta.

**El respaldo JSON no incluye los bytes de PDF o imágenes.** Descarga esos
originales por separado; la recuperación completa de PostgreSQL debe incluir
`app_document_files`. Restaurar JSON no recupera cuentas, sesiones ni originales
de esos formatos.

## Pendiente

Validación de sellos/XSD/timbre, emisión y timbrado mediante PAC, reglas fiscales
revisadas, otros complementos e impuestos de Pagos 2.0, conciliación bancaria de
parcialidades, impuestos locales, bancos y WhatsApp. No hay descarga
masiva de CFDI ni lista EFOS completa sincronizada. La consulta implementada
informa únicamente lo que devuelve SAT para el comprobante seleccionado.
Conciliar no demuestra autenticidad ni deducibilidad. No se calculan ahorros
fiscales ni se capturan credenciales CIEC/CSD.

Falta activar y probar correo con una cuenta y remitente autorizados, ampliar
la revisión visual a todos los flujos y dispositivos objetivo, probar WebGPU
en esos dispositivos y ampliar pruebas de carga y recuperación de staging.
El ensayo de recuperación PostgreSQL local ya está registrado en el estado del sprint.

## Desarrollo local

Node.js 22.14 o superior.

```sh
npm ci
npm run dev
```

Abrir `http://localhost:3000/` (landing), `/demo` y `/demo/facturas`; no necesitan
variables de entorno ni base de datos. Para habilitar la API de cuentas, copiar
`.env.example` a `.env.local`, configurar un PostgreSQL **de pruebas**, URL de la aplicación y
un secreto aleatorio de al menos 32 caracteres. Activar `ALLOW_SIGNUP=true` sólo
durante el piloto supervisado. Después ejecutar:

```sh
npm run db:migrate
```

Las migraciones actuales viven en `db/migrations`. `supabase/migrations` conserva
el diseño inicial como referencia y no se aplica a este backend.

`predev` y `prebuild` preparan workers, WASM y datos de idioma desde paquetes npm
en `public/document-tools`, ignorado por Git. Los documentos no se envían a una
API OCR; se procesan en el navegador. El guardado confirmado envía el original
únicamente al backend de esta aplicación. La pantalla que los usaba se retiró de
esta rama; el código de apoyo se conserva.

Para correo, priorizar `MAIL_PROVIDER=resend`, `RESEND_API_KEY` y `EMAIL_FROM`
con remitente autorizado y un plan gratuito dentro de sus cuotas. No activar un
plan pago sin autorización. Railway Free/Trial/Hobby requiere correo por HTTPS:
[SMTP saliente sólo está disponible en Pro o superior](https://docs.railway.com/networking/outbound-networking).
`REQUIRE_EMAIL_VERIFICATION` permanece desactivado hasta verificar el envío real.

## Verificación

```sh
npm run check
npm audit
npm start
```

`check` ejecuta lint, TypeScript, pruebas del código real y compilación de
producción. Los scripts históricos de `tests/run_verification` delegan en la
misma suite. Los fixtures son sintéticos y no tienen validez fiscal. La compilación
descarga las fuentes Sora e Inter con `next/font` y las sirve desde la propia
aplicación: necesita red al compilar, no al ejecutar.

## Estado y próximo avance

El 10 de noviembre de 2026 la rama `demo-landing` reemplazó la interfaz por la
landing y el demo simulado (ver arriba y el [estado del sprint](docs/ESTADO_SPRINT_1.md)).
`npm run check` pasó en cada commit y la suite quedó en **427 pruebas**. Lo que
falta (dirección de contacto real, decidir si se redespliega staging con esta rama
y qué se hace con el paquete de prueba del dueño) está en ese estado. Los párrafos
siguientes narran la interfaz anterior.

El 13 de octubre se implementó la primera iteración de frontend para usuarios
sin conocimientos financieros: Inicio guiado, estados y acciones cotidianos,
contexto del movimiento al agregar documentos, importes/documentos separados,
plantilla bancaria y mejoras de lectura y teclado. Pasaron **407 pruebas**, lint,
TypeScript y compilación; la revisión local confirmó acciones y foco a 320 px.
Está desplegada en staging, fijada al código `8609744`, con
[CI aprobado](https://github.com/itnelimipi-rgb/FacturIA/actions/runs/38500342854).
Se comprobaron los datos anteriores, guías y primer uso con perfil vacío,
guardado, recarga y cierre de sesión. La evidencia se registra en el
[estado del sprint](docs/ESTADO_SPRINT_1.md). El plan completo y la prueba de
comprensión sin ayuda del dueño siguen pendientes.

El incremento documental del 12 de octubre pasó **373 pruebas**, lint, TypeScript
y build, con auditoría npm completa sin vulnerabilidades conocidas. Cubre Pagos
2.0, relaciones, separación I/E/P, CSV de comprobantes y restauración canónica.
Publicado como `561566c`, con CI aprobado y deployment confirmado SUCCESS en
staging. Pasaron **22 comprobaciones HTTPS adicionales**, incluidas persistencia
tras reiniciar web y compatibilidad de las cuentas anteriores. La interfaz
confirmó relaciones, saldos declarados, separación I/E/P y descarga real del CSV.
La demo volvió a sus seis comprobantes y cinco movimientos iniciales después
de las pruebas. La evidencia está en [staging](docs/STAGING.md).
La evidencia siguiente corresponde al checkpoint previo:

El incremento del 11 de octubre y sus mejoras del asistente pasaron **281 pruebas**, lint, TypeScript y build, con
auditoría npm completa sin vulnerabilidades conocidas. Los motores PDF/OCR
leyeron fixtures sintéticos y hubo **14 comprobaciones HTTP locales** con
PostgreSQL, descarga privada y respuesta SAT N602. La recuperación completa
local coincidió en 11 tablas e incluyó el PDF original; también pasó una
comprobación breve de carga en el clon. CI aprobó y el incremento está desplegado
en staging, con **43 comprobaciones HTTPS**, incluida persistencia después de
reiniciar web. PDF/OCR, login, consulta SAT y revisión móvil se probaron en la
interfaz. WebLLM cargó y generó texto en el navegador. La revisión encontró un
resumen inventado: por ello el modelo quedó limitado a explicaciones cualitativas,
con pruebas de regresión y respuestas de cifras por reglas. Las guías de revisión
tienen una respuesta determinista útil. La interfaz confirmó esa guía sin IA y
el resumen calculado con IA activa. La evidencia está en [staging](docs/STAGING.md).
El checkpoint anterior tuvo **36 comprobaciones HTTPS** de sus flujos y
restauración JSON; se conserva su evidencia en el estado del sprint.

Dominio/remitente, correo real y WhatsApp quedan pospuestos por indicación del usuario.
El proveedor de correo permanece desactivado.

Leer [estado del sprint](docs/ESTADO_SPRINT_1.md), [plan de avance](docs/PLAN_AVANCE.md),
[plan de frontend y experiencia de usuario](docs/PLAN_FRONTEND_UX.md),
[staging](docs/STAGING.md) y [coordinación con Claude Code](docs/COORDINACION.md).
`railway.json` configura build, migración y healthcheck. Railway mantiene un
límite duro de USD 10 para recursos de todo el workspace. El servicio está
fijado al commit probado; publicar nuevos puntos de guardado no lo redespliega
automáticamente. El [entorno PostgreSQL local](docs/DESARROLLO_LOCAL.md) permite
desarrollar en la PC. La restauración acepta respaldos de cuentas, con XML
originales y documentos manuales; no importa respaldos de la demostración.
No incluir secretos ni documentos reales en Git ni admitir datos reales en este piloto.
