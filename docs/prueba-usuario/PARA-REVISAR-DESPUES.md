# Clave de revisión: abrir sólo después de la prueba

Este archivo no se incluye en el ZIP para no dar respuestas al participante.
No rellenar la hoja por él, no calificar conocimientos fiscales ni dar por
completadas tareas que necesitaron indicaciones externas.

## Escenario y resultados técnicos esperados

Todos los archivos son sintéticos. Perfil del ejercicio: RFC `XAXX010101000`,
nombre libre y régimen `601` sólo como dato de prueba, no recomendación fiscal.
Las pruebas parten de una cuenta nueva y vacía. La demo usa su propio escenario:
no se debe mezclar con esta cuenta ni reiniciarla para preparar el ejercicio.

- Tarea 2: cuatro documentos, cero movimientos. Papelería es factura recibida
  por $116 y Servicio es factura emitida por $2,320. Cargar XML no demuestra
  cobro/pago ni emite una factura. Las dos facturas de publicidad se cargan antes
  del CSV para ofrecer dos candidatos desde la primera búsqueda, sin una relación
  previa que el motor deba conservar. Todos empiezan sin consultar al SAT.
- Tarea 3: `banco-con-error.csv` tiene una fecha imposible en la línea 5
  (30 de febrero). Nada debe guardarse. Corregirla a `2026-10-04` produce
  exactamente `banco-corregido.csv`. La vista previa no guarda nada: la
  confirmación carga siete movimientos y repetir el mismo CSV no agrega otros.
  Con los cuatro XML anteriores: dos con documento, uno por revisar y cuatro
  sin documento.
- Dinero cargado: entradas $2,320; salidas $2,062; diferencia $258 MXN. No es
  el saldo disponible del banco: no hay saldo inicial ni conexión bancaria.
- Tarea 4: agregar el XML de Imprenta vincula ese pago de $348. Quedan tres
  movimientos con documento, uno por revisar y tres sin documento.
- Tarea 5, antes de resolver: tres vinculados, tres por revisar y uno sin
  documento. Publicidad tiene dos candidatos ($580); ALFA es el que coincide
  con la referencia escrita. Los dos pagos de Mantenimiento compiten por el
  mismo XML de $464; sólo uno puede usarlo. La confirmación externa del proveedor
  en la tarea autoriza elegir TRANSFERENCIA, no CARGO TARJETA.
- Tarea 5, después de resolver ALFA y TRANSFERENCIA: cinco vinculados, cero
  por revisar y dos sin documento (CARGO TARJETA y comisión de $90).
  Quitar Papelería no borra nada: pausa la búsqueda y deja ese movimiento sin
  vínculo. Volver a buscar lo vincula otra vez, si se conservaron los archivos.
- Tarea 6: PDF de cafetería: fecha `2026-10-08`, subtotal $50, IVA $8,
  retenciones $0, total $58 MXN. El nombre corregido es
  `Cafetería de prueba - revisado`. Registro provisional, sin UUID ni
  consulta SAT. No cambia los movimientos y no reemplaza un CFDI.
- Tarea 7: factura emitida de parcialidades $1,160. El pago declara que el
  10 de octubre quedaban $1,160, se pagaron $580 y quedaron $580 MXN.
  Es un saldo declarado en esa fecha, no saldo actual de banco ni cartera.
  La nota declara un ajuste de $23.20 sobre Papelería. Ninguno agrega una
  entrada/devolución al banco ni modifica los siete movimientos cargados.
  Al final, si se completó todo: nueve XML y un provisional, siete movimientos.
- Tarea 8: un vínculo documental no equivale a vigencia, autenticidad del sello,
  deducibilidad ni impuestos calculados. Una consulta oficial puede responder
  no encontrado o indisponible: registrar la fuente, fecha y respuesta real, no
  exigir una respuesta concreta del SAT a documentos inventados. La consulta
  es opcional para no bloquear la prueba por el proveedor externo.
- Tarea 9: reporte CSV para lectura; copia JSON para restauración con campos
  y XML originales. La copia no contiene los bytes del PDF, cuentas ni sesiones.
  El original PDF se conserva aparte. No se restaura sobre un espacio ocupado;
  se requiere espacio vacío con mismo RFC. No borrar la cuenta para superar
  esa protección. Los registros deben sobrevivir cerrar sesión y volver a entrar.

Si el usuario elige BETA u otro movimiento, conservar la observación en vez de
corregirla silenciosamente. Los conteos esperados dependen de haber completado
las tareas anteriores: no exigirlos ante una tarea omitida o fallida.

## Cómo registrar la evaluación humana

Por tarea: resultado observado, explicación literal, dudas, errores, ayuda
solicitada (incluida la propia app), tiempo aproximado y captura si hace falta.
La duración de 60 minutos y el atasco de 5 minutos son orientativos, no criterios
de conformidad ni una medición automatizada de comprensión.

Bloquean el cierre: creer que se emitió una factura, se movió dinero, se conoce
el saldo real, se confirmó una deducción o se guardó un cambio que falló.
No llamar aprobado a una tarea que necesitó explicaciones del desarrollador.
La prueba del propietario no se ha realizado aún; este paquete sólo la prepara.

## Reproducción técnica

Generar con Python y ReportLab: `python scripts/build-user-test-pack.py`.
Los PDF, XML, CSV, hoja Markdown y ZIP quedan en esta carpeta. No se añaden
dependencias a la app ni cambian APIs o despliegues.

Validar con el parser, esquemas, motor de relaciones y almacenamiento demo reales:
`node --import tsx --test tests/userTestPack.test.ts`.
El script de generación necesita ReportLab; las pruebas Node usan dependencias
ya incluidas en el proyecto. El test no llama al SAT ni necesita una cuenta.

Validación del 19 de octubre: `npm run check` aprobado con 422 pruebas; nueve
comprobaciones HTTP contra la compilación local y revisión en navegador de PDF,
pago parcial y error CSV. Se revisaron las 11 páginas de la hoja, los 59 campos
vacíos y una copia de guardado/reapertura. El ticket se extrajo y sus datos se
pasaron al lector de campos real. ZIP de 15 archivos íntegro y regeneración idéntica.
Las respuestas del dueño siguen sin recoger; no convertir estas comprobaciones
técnicas en resultados de comprensión ni afirmar publicación nueva en staging.
