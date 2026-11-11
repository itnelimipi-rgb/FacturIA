# FacturIA: prueba de uso sin ayuda

Preparado el 19 de octubre de 2026 para la versión de staging `e096353`.
Esta hoja está en blanco: la prueba técnica del paquete no sustituye tus respuestas.

## Antes de empezar

- Abre primero la demo: https://web-staging-b090.up.railway.app/demo.
- Para la cuenta de prueba: https://web-staging-b090.up.railway.app/workspace.
- Usa únicamente datos inventados. Nunca tus documentos ni contraseñas reales.
- No leas documentación ni la clave de revisión antes de terminar.
- Reserva unos 60 minutos; si te atoras más de 5 minutos, anótalo y sigue.
- Puedes rellenar el PDF, imprimirlo o editar esta hoja. Guarda una copia con tus notas.
- No anotes contraseña ni cookies en esta hoja ni en capturas.

Fecha de tu prueba:
Navegador y dispositivo:
Tiempo de inicio:

## Archivos

Los XML, el ticket PDF y los CSV están en la carpeta `archivos`, junto a esta hoja.
Usa los archivos cuando los pida cada tarea, no todos al principio.
El CSV corregido es una alternativa si no logras editar el que tiene un error.
Todos los importes del ejercicio son MXN; los nombres, RFC, UUID y sellos son sintéticos.

## 1. Entiende dónde estás

Entra a https://web-staging-b090.up.railway.app/demo. Sin cargar archivos, explora un momento y decide qué harías primero.

**Con tus palabras:** ¿De quién son los datos que ves? ¿Para qué te serviría FacturIA? ¿Dónde trabajarías con tus propios archivos de prueba?

Resultado (marca uno): [ ] Listo  [ ] Con dudas  [ ] Atorado  [ ] No intentado

Mi explicación:


Dudas, errores o mensajes literales:


Ayuda que necesité (incluida la de la propia app):


Tiempo aproximado:


## 2. Empieza con un negocio de prueba

Crea una cuenta nueva en /workspace. Usa un correo inventado que termine en @example.test y una contraseña nueva que no uses en otro sitio. Guarda la contraseña. Nombre: Negocio sintético de prueba. RFC: XAXX010101000. Si te pide régimen, usa 601 sólo para este ejercicio. Agrega 01-papeleria.xml y 02-venta-servicio.xml desde la carpeta archivos. Deja también cargados 03-publicidad-alfa.xml y 04-publicidad-beta.xml; los revisarás más adelante.

**Con tus palabras:** ¿Cuál documento es una compra y cuál una venta de tu negocio? ¿Qué cambió al cargarlos? ¿Qué sabes del dinero a partir de esos documentos?

Resultado (marca uno): [ ] Listo  [ ] Con dudas  [ ] Atorado  [ ] No intentado

Mi explicación:


Dudas, errores o mensajes literales:


Ayuda que necesité (incluida la de la propia app):


Tiempo aproximado:


## 3. Carga los movimientos del banco

Intenta cargar banco-con-error.csv. Averigua qué pasó y corrige la fecha imposible para que el movimiento de Imprenta diga 2026-10-04. Puedes editar una copia con Bloc de notas o una hoja de cálculo; conserva el formato CSV. Después revisa y termina la carga. Si no puedes editarlo, usa banco-corregido.csv y anota que necesitaste esa alternativa. Finalmente, intenta cargar el mismo archivo correcto otra vez.

**Con tus palabras:** ¿Cuántos movimientos se guardaron al fallar, al confirmar y al repetir? ¿Cuánto entró y salió? ¿Qué representa la diferencia? ¿Se conectó tu banco?

Resultado (marca uno): [ ] Listo  [ ] Con dudas  [ ] Atorado  [ ] No intentado

Mi explicación:


Dudas, errores o mensajes literales:


Ayuda que necesité (incluida la de la propia app):


Tiempo aproximado:


## 4. Completa un pendiente

Busca el pago a Imprenta por $348 MXN. Consigue que quede explicado con 05-imprenta.xml. Cambia de sección y vuelve para revisar el resultado.

**Con tus palabras:** ¿Qué estaba pendiente? ¿Qué cambió con el documento? ¿La app conservó el movimiento que estabas revisando?

Resultado (marca uno): [ ] Listo  [ ] Con dudas  [ ] Atorado  [ ] No intentado

Mi explicación:


Dudas, errores o mensajes literales:


Ayuda que necesité (incluida la de la propia app):


Tiempo aproximado:


## 5. Decide entre coincidencias

Agrega 06-mantenimiento.xml y revisa las coincidencias pendientes. En el pago de Publicidad, usa la referencia del banco para elegir un documento. Para Mantenimiento, el proveedor confirma que la factura corresponde a la TRANSFERENCIA, no al CARGO TARJETA. Resuelve la relación que corresponda. Después quita la relación de Papelería y pide que se vuelva a buscar.

**Con tus palabras:** ¿Por qué tuviste que elegir? ¿Una factura puede explicar ambos movimientos de Mantenimiento a la vez? ¿Qué pasó con Papelería al quitar la relación y al volver a buscar?

Resultado (marca uno): [ ] Listo  [ ] Con dudas  [ ] Atorado  [ ] No intentado

Mi explicación:


Dudas, errores o mensajes literales:


Ayuda que necesité (incluida la de la propia app):


Tiempo aproximado:


## 6. Registra un ticket PDF

Revisa 10-ticket-cafeteria.pdf y agrégalo a tu cuenta. En la revisión, cambia el nombre del proveedor a Cafetería de prueba - revisado. Comprueba fecha e importes contra el PDF antes de guardar. No adivines datos que no puedas confirmar. Si la lectura falla, anota el mensaje exacto.

**Con tus palabras:** ¿Qué tipo de registro quedó? ¿Qué datos tuviste que corregir? ¿Conservas el archivo original? ¿Qué podrías hacer con este registro?

Resultado (marca uno): [ ] Listo  [ ] Con dudas  [ ] Atorado  [ ] No intentado

Mi explicación:


Dudas, errores o mensajes literales:


Ayuda que necesité (incluida la de la propia app):


Tiempo aproximado:


## 7. Lee un pago parcial y un ajuste

Agrega 07-venta-parcialidades.xml, 08-pago-parcial.xml y 09-nota-credito.xml. Abre los documentos y busca qué factura menciona cada uno.

**Con tus palabras:** Según el pago, ¿cuánto quedaba antes, cuánto se pagó y cuánto quedó después, en qué fecha y moneda? ¿Qué declara la nota? ¿Cambió el dinero del banco por cargar estos documentos?

Resultado (marca uno): [ ] Listo  [ ] Con dudas  [ ] Atorado  [ ] No intentado

Mi explicación:


Dudas, errores o mensajes literales:


Ayuda que necesité (incluida la de la propia app):


Tiempo aproximado:


## 8. Revisa lo que está confirmado

Elige una factura que tenga un movimiento relacionado. Revisa qué dice la app del SAT y si hay fuente o fecha de consulta. Si quieres, intenta la consulta desde ese XML de prueba y registra la respuesta literal. No uses una factura real. La consulta es opcional; la explicación no.

**Con tus palabras:** ¿Tener un documento relacionado equivale a una confirmación del SAT? ¿Qué dice realmente la respuesta? ¿Qué sabes y qué no sabes sobre los impuestos de este gasto?

Resultado (marca uno): [ ] Listo  [ ] Con dudas  [ ] Atorado  [ ] No intentado

Mi explicación:


Dudas, errores o mensajes literales:


Ayuda que necesité (incluida la de la propia app):


Tiempo aproximado:


## 9. Conserva y recupera tu trabajo

Consigue un reporte para revisar en una hoja de cálculo y una copia para recuperar tu trabajo. Conserva también el original del ticket. Intenta recuperar la copia en tu cuenta ya ocupada y anota qué permite la app. No borres registros. Cierra sesión, vuelve a entrar y revisa tus datos.

**Con tus palabras:** ¿Para qué sirve cada descarga? ¿Incluye el PDF original la copia de recuperación? ¿Por qué se permite o rechaza recuperar sobre esa cuenta? ¿Qué sobrevivió al cerrar sesión?

Resultado (marca uno): [ ] Listo  [ ] Con dudas  [ ] Atorado  [ ] No intentado

Mi explicación:


Dudas, errores o mensajes literales:


Ayuda que necesité (incluida la de la propia app):


Tiempo aproximado:

## Al terminar

- ¿Para qué usarías FacturIA?
- ¿Qué te impediría confiar en lo que ves?
- ¿Qué tres cosas cambiarías primero?
- ¿Qué palabra no entendiste?
- ¿Qué creíste que había pasado y luego resultó distinto?

Tiempo de finalización:
Adjuntos o capturas (sin contraseñas):

Devuelve esta hoja o el PDF con tus notas. Las tareas incompletas también sirven.
