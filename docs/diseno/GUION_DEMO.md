# Guion del demo

El demo (`/demo` y `/demo/facturas`) es una simulación que corre solo en el
navegador: guion fijo, **sin llamadas a ninguna API** (tampoco a la de Claude),
sin base de datos y sin facturas reales. Todo el estado vive en memoria y se
pierde al recargar. Cada pantalla muestra **Demo con datos de ejemplo. No emite
facturas reales.**

Derivado de `fuente/Chat.dc.html` y `fuente/Facturas.dc.html` (10 de noviembre de
2026). Los textos exactos están en [TEXTOS.md](TEXTOS.md).

## Flujo del chat (lo que define el diseño)

| Paso | Pantalla | Qué ve la persona | Cómo se avanza |
| --- | --- | --- | --- |
| a | Inicio | «¿Qué vendiste hoy?», tres frases sugeridas y el campo «Escribe tu venta» | Frase 1 o 2 → b · frase 3 → Mis facturas |
| b | Faltan datos del cliente | Su mensaje, la respuesta del asistente y tres campos: RFC, código postal, régimen fiscal | «Continuar» (activo solo con los tres datos) → c |
| c | Resumen para confirmar | Cliente, concepto, forma de pago, subtotal, IVA y total | «Confirmar» → d · «Corregir» → b |
| d | Factura lista | Folio de ejemplo, tarjeta, aviso «Guardada en Mis facturas» y descargas | «Hacer otra factura» → a |

Reglas del diseño:

- Un solo botón principal por pantalla; los demás van de contorno.
- «Continuar» está desactivado hasta tener los tres datos; el contador dice «Faltan N datos para continuar».
- El asistente no inventa nada: el RFC, el código postal y el régimen fiscal del cliente los escribe o elige la persona.
- Cada importe lleva «Importes de ejemplo»; el IVA se marca como «ilustrativo».

## Decisiones de implementación

Lo que el diseño no define se resolvió así el 10 de noviembre de 2026 (aprobado
junto con el plan; cambia estas reglas aquí y en `src/lib/demo/`).

### Ventas de ejemplo

| Frase | Cliente | Concepto | Subtotal | IVA 16 % | Total |
| --- | --- | --- | --- | --- | --- |
| 1 | Cliente Ejemplo, S.A. de C.V. | 200 ramos de clavel | $18,000.00 | $2,880.00 | $20,880.00 |
| 2 | Cliente Ejemplo, S.A. de C.V. | 50 cajas de rosa | $9,500.00 | $1,520.00 | $11,020.00 |

La frase 2 no aparece en las pantallas del diseño: sus importes son el cálculo
con IVA 16 % de lo que dice la frase. Forma de pago: Transferencia. Los importes
se calculan en centavos enteros.

### Paso b: validación ilustrativa

No valida nada ante el SAT; solo evita campos vacíos o con forma imposible.

- **RFC**: 12 o 13 caracteres (`3–4 letras + 6 dígitos + 3 alfanuméricos`), se pasa a mayúsculas. Mensaje: «Escribe el RFC con 12 o 13 caracteres. Ej. XXXX000000XXX».
- **Código postal**: 5 dígitos. Mensaje: «Escribe 5 dígitos. Ej. 00000».
- **Régimen fiscal**: elegir una de las tres opciones.
- El contador cuenta los campos sin un dato válido; con 0 dice «Datos completos» y «Continuar» se activa. Un error se muestra al salir de un campo con un valor inválido.
- «Corregir» (paso c) vuelve al paso b conservando lo escrito.

### Campo «Escribe tu venta»

- Una frase igual a la 1 o a la 2 (sin importar mayúsculas ni espacios de más) hace lo mismo que tocarla.
- Una frase igual a la 3 hace que el asistente conteste «Aquí las tienes.» con un enlace a Mis facturas.
- Cualquier otro texto: el asistente contesta con un mensaje fijo, «Este demo solo entiende las frases de ejemplo. Toca una para verla en acción.», y las frases siguen visibles. El texto no se interpreta ni sale del navegador.
- Un campo vacío no envía nada.

### Mis facturas

- Datos fijos (tabla en [TEXTOS.md](TEXTOS.md)); orden: más reciente primero. Los totales son subtotal + IVA 16 %.
- La frase 3 («Mostrar mis facturas de este mes») abre la lista con **Mes = Noviembre 2026**, el mes del demo. Entrar por «Mis facturas» o «Nueva factura» deja «Todos».
- Búsqueda por cliente o folio (sin importar mayúsculas), mes y cliente se combinan. Si no hay resultados: «No hay facturas con esos filtros. Prueba con otro mes o cliente.»
- **PDF, XML y «Enviar al cliente» no generan ni envían nada.** Muestran el aviso «En el demo no se genera ni se envía nada.» en una región `role="status"`.
- **«Completar datos»** (solo borradores) abre el chat en el paso b para ese cliente (el asistente dice «Casi listo. Para facturarle a {cliente} me faltan 3 datos. No los invento: escríbelos tú.»; no hay mensaje del usuario). El concepto es «Venta de flor (ejemplo)» y los importes son los del borrador. Al confirmar, el borrador pasa a «Emitida» con folio nuevo.
- **«Nueva factura»** abre el chat en el paso a.

### Facturas que crea el demo

- Al confirmar una venta (paso c → d), la factura entra en la lista en memoria como «Emitida», fechada el **08 nov 2026** (el «hoy» fijo del demo, para que el guion sea reproducible), con el siguiente folio libre: **EJ-0005**.
- El diseño muestra el folio `EJ-0001` en el paso d, pero ese folio ya existe en la lista (Cliente Ejemplo 2, 09 oct 2026); por eso el demo usa el siguiente libre.
- Todo se pierde al recargar la página.

### Presentación

- Móvil: la pantalla del chat ocupa todo el alto; escritorio: columna centrada de máximo 480 px con marco «blueprint». «Mis facturas» usa tarjetas por debajo de 1280 px y la tabla a partir de ahí.
- Al cambiar de paso, el foco pasa al título de la nueva pantalla y los avisos usan `role="status"`.
- El tema sigue al sistema (claro u oscuro); no hay interruptor.
