# Textos del diseño

Derivado de `fuente/*.dc.html` (10 de noviembre de 2026). Si algo difiere, manda el HTML.
Entre `[corchetes]` van marcadores que el diseño deja pendientes. Los importes y
nombres son siempre de ejemplo.

## Avisos fijos

| Aviso | Dónde aparece |
| --- | --- |
| **Demo con datos de ejemplo. No emite facturas reales.** | Banda violeta superior de `/demo` y `/demo/facturas`; nota bajo el botón del héroe y pie de la landing |
| Importes de ejemplo | Bajo el mensaje del usuario, junto a «Prueba con una frase», en resúmenes, tarjetas y en el contador de «Mis facturas» |
| Importes de ejemplo. El IVA es ilustrativo. | Tarjeta «Resumen de la factura» |
| Ejemplo ilustrativo. Importes de ejemplo. | Pie del chat de ejemplo de la landing |
| Factura electrónica CFDI 4.0. Importes de ejemplo. | Pie de la landing |

## Landing

**Cabecera:** wordmark · «Cómo funciona» y «Datos fiscales» (solo escritorio) · «Hablemos».

**Héroe**
- Antetítulo: Para florícolas de Villa Guerrero y Tenancingo
- Título: Escribe lo que vendiste. / Recibe tu factura lista.
- Texto: Cuéntale tu venta al asistente como si mandaras un mensaje. Revisas, confirmas y la factura queda guardada.
- Botón principal: Probar demo →
- Enlace: Ver cómo funciona ↓
- Nota: Demo con datos de ejemplo. No emite facturas reales.

**Chat de ejemplo del héroe**
- Rótulo «Chat de ejemplo» y sello «Demo»
- Tú: Vendí 200 ramos de clavel a Cliente Ejemplo por 18,000 más IVA, pago por transferencia
- Asistente: Me faltan 3 datos de tu cliente para hacer la factura. No los invento: dímelos tú.
- Tres recuadros punteados: RFC · Falta / Código postal · Falta / Régimen fiscal · Falta
- Pie: Ejemplo ilustrativo. Importes de ejemplo.

**Cómo funciona**
- Antetítulo: Cómo funciona
- Título: De tu mensaje a tu factura, en tres pasos
- 1 · **Escribes lo que vendiste** — Cuéntalo con tus palabras: a quién, qué y por cuánto. Si falta un dato, el asistente te lo pregunta. Ejemplo: «Vendí 200 ramos de clavel a Cliente Ejemplo…» con cursor
- 2 · **Confirmas** — Revisas el resumen: cliente, concepto, importes y forma de pago. Si algo no cuadra, lo corriges. Ejemplo: Cliente Ejemplo, S.A. de C.V. · Total $20,880.00 · Importes de ejemplo
- 3 · **Descargas y se guarda** — Bajas tu PDF y tu XML, o la envías a tu cliente. Queda guardada en Mis facturas. Ejemplo: PDF · XML · Guardada en Mis facturas

**Datos fiscales**
- Antetítulo: Datos fiscales
- Título: Si no lo dijiste, no lo inventa. Te lo pregunta.
- Texto: El asistente no rellena por su cuenta el RFC, el código postal ni el régimen fiscal de tu cliente. Si falta alguno, te lo pide y espera tu respuesta antes de seguir.
- Mientras falte algo, la factura queda como [Borrador: faltan datos]
- Tabla «Datos que te pide» / «Los pones tú»:
  - 01 RFC del cliente — Lo escribes tú. Ej. XXXX000000XXX
  - 02 Código postal — Lo escribes tú. Ej. 00000
  - 03 Régimen fiscal — Lo eliges tú de una lista
  - Pie: Si falta uno, el asistente se detiene y te lo pregunta.

**Hablemos**
- Antetítulo: Hablemos
- Título: Hablemos de tu florícola
- Texto: Déjanos tu correo y te escribimos para mostrarte cómo se vería con tus ventas.
- Campo: Correo de contacto (ejemplo: nombre@correo.com)
- Botón: Quiero que me escriban →
- Nota: ¿Prefieres escribirnos directo? **[CORREO DE CONTACTO]** ← marcador pendiente

**Pie:** wordmark · Demo con datos de ejemplo. No emite facturas reales. · Factura electrónica CFDI 4.0. Importes de ejemplo.

## Demo del chat (`/demo`)

Barra superior: wordmark · enlace «Mis facturas».

**a · Inicio**
- Título: ¿Qué vendiste hoy?
- Texto: Escríbelo como en un mensaje. Yo armo la factura y te pregunto lo que falte.
- Rótulo: Prueba con una frase · Importes de ejemplo
- Frases:
  1. Vendí 200 ramos de clavel a Cliente Ejemplo por 18,000 más IVA, pago por transferencia
  2. Factura a Cliente Ejemplo: 50 cajas de rosa por 9,500 más IVA, pago por transferencia
  3. Mostrar mis facturas de este mes
- Campo: Escribe tu venta (ejemplo: Ej. Vendí 50 ramos de rosa a…) · botón «Enviar mensaje»

**b · Faltan datos del cliente**
- Tú: Vendí 200 ramos de clavel a Cliente Ejemplo por 18,000 más IVA, pago por transferencia (+ Importes de ejemplo)
- Asistente: Casi listo. Para facturarle a Cliente Ejemplo me faltan 3 datos. No los invento: escríbelos tú.
- Campos: RFC del cliente (XXXX000000XXX) · Código postal del cliente (00000) · Régimen fiscal del cliente (Elige una opción)
- Opciones de régimen: General de Ley Personas Morales · Personas Físicas con Actividades Empresariales y Profesionales · Régimen Simplificado de Confianza
- Ayuda: Los encuentras en su constancia de situación fiscal.
- Estado: Faltan 3 datos para continuar · botón «Continuar» (desactivado)

**c · Resumen para confirmar**
- Asistente: Ya tengo todo. Revisa el resumen y, si está bien, confirma.
- Tarjeta «Resumen de la factura» con sello «Ejemplo»: Cliente — Cliente Ejemplo, S.A. de C.V. · RFC XXXX000000XXX · CP 00000; Concepto — 200 ramos de clavel; Forma de pago — Transferencia; Subtotal $18,000.00; IVA $2,880.00; Total $20,880.00
- Botones: Corregir · Confirmar

**d · Factura lista**
- Título: Tu factura está lista · Folio de ejemplo: EJ-0001
- Tarjeta: Cliente Ejemplo, S.A. de C.V. · 200 ramos de clavel · Transferencia · Total $20,880.00 · Importes de ejemplo.
- Aviso: Guardada en Mis facturas — La encuentras por cliente o por fecha.
- Botones: Descargar PDF · Descargar XML · Enviar al cliente · Hacer otra factura

## Mis facturas (`/demo/facturas`)

- Título: Mis facturas · botón «Nueva factura» · en móvil, enlace «Chat»; en escritorio, navegación «Chat» / «Mis facturas»
- Filtros: Buscar (Cliente o folio) · Mes (Todos / Noviembre 2026 / Octubre 2026 / Septiembre 2026) · Cliente (Todos / Cliente Ejemplo, S.A. de C.V. / Cliente Ejemplo 2, S. de R.L. de C.V. / Cliente Ejemplo 3, S.A.P.I. de C.V.). En escritorio: «Todos los meses» y «Todos los clientes»
- Contador: «N facturas · Importes de ejemplo» («1 factura» en singular)
- Vacío: No hay facturas con esos filtros. Prueba con otro mes o cliente.
- Columnas (escritorio): Cliente · Fecha · Folio · Total · Estado · Descargas
- Estados: Emitida · Borrador: faltan datos · folio «Sin folio» en borradores
- Botones por fila: PDF · XML (con «Descargar PDF de …» / «Descargar XML de …» para lectores de pantalla) · Completar datos («Completar datos de …»)

| Folio | Cliente | Fecha | Total | Estado |
| --- | --- | --- | --- | --- |
| EJ-0004 | Cliente Ejemplo, S.A. de C.V. | 07 nov 2026 | $20,880.00 | Emitida |
| Sin folio | Cliente Ejemplo 2, S. de R.L. de C.V. | 06 nov 2026 | $11,600.00 | Borrador |
| EJ-0003 | Cliente Ejemplo 3, S.A.P.I. de C.V. | 29 oct 2026 | $34,800.00 | Emitida |
| EJ-0002 | Cliente Ejemplo, S.A. de C.V. | 21 oct 2026 | $8,700.00 | Emitida |
| EJ-0001 | Cliente Ejemplo 2, S. de R.L. de C.V. | 09 oct 2026 | $29,000.00 | Emitida |
| Sin folio | Cliente Ejemplo 3, S.A.P.I. de C.V. | 03 oct 2026 | $14,500.00 | Borrador |

## Marca (lienzo `FacturIA.dc.html`)

Decisiones que el lienzo declara:
- El cian es el color de acción: relleno cian con texto marino (9.4:1). Como texto sobre fondo claro se usa #006A84 (5.9:1).
- Un solo botón principal por pantalla; los demás van de contorno.
- Retícula, marcos y marcas de registro del sistema Industry, con Sora e Inter y la paleta del brief.
- Todo el demo lleva el rótulo de ejemplo; el IVA y los importes se marcan como ilustrativos.
- Nombre, tema y wordmark se cambian en un solo lugar y todas las pantallas se actualizan.

Propuestas de wordmark (el nombre se parte en «cabeza» + «cierre» con las mayúsculas finales: Factur + IA):
- **A · Directo** — Sora 700, tal como se escribe; el cierre en cian. *(elegida)*
- **B · Plano** — Sora 500 en mayúsculas espaciadas; el cierre en violeta.
- **C · Cercano** — Inter 800 en minúsculas, cierre con resaltador cian.
