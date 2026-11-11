from decimal import Decimal
from pathlib import Path
from textwrap import dedent
from xml.sax.saxutils import escape
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph


ROOT = Path(__file__).resolve().parent.parent
PACK = ROOT / "docs" / "prueba-usuario"
FILES = PACK / "archivos"
BUSINESS_RFC = "XAXX010101000"
BUSINESS_NAME = "NEGOCIO SINTETICO DE PRUEBA"
DATE = "19 de octubre de 2026"
TEAL = colors.HexColor("#087F83")
INK = colors.HexColor("#163039")
MUTED = colors.HexColor("#52656C")
WIDTH, HEIGHT = 612, 792

TASKS = [
    (
        "1. Entiende dónde estás",
        "Entra a https://web-staging-b090.up.railway.app/demo. Sin cargar archivos, "
        "explora un momento y decide qué harías primero.",
        "¿De quién son los datos que ves? ¿Para qué te serviría FacturIA? "
        "¿Dónde trabajarías con tus propios archivos de prueba?",
    ),
    (
        "2. Empieza con un negocio de prueba",
        "Crea una cuenta nueva en /workspace. Usa un correo inventado que termine en "
        "@example.test y una contraseña nueva que no uses en otro sitio. Guarda la contraseña. "
        "Nombre: Negocio sintético de prueba. RFC: XAXX010101000. "
        "Si te pide régimen, usa 601 sólo para este ejercicio. "
        "Agrega 01-papeleria.xml y 02-venta-servicio.xml desde la carpeta archivos. "
        "Deja también cargados 03-publicidad-alfa.xml y 04-publicidad-beta.xml; "
        "los revisarás más adelante.",
        "¿Cuál documento es una compra y cuál una venta de tu negocio? "
        "¿Qué cambió al cargarlos? ¿Qué sabes del dinero a partir de esos documentos?",
    ),
    (
        "3. Carga los movimientos del banco",
        "Intenta cargar banco-con-error.csv. Averigua qué pasó y corrige la fecha "
        "imposible para que el movimiento de Imprenta diga 2026-10-04. Puedes editar "
        "una copia con Bloc de notas o una hoja de cálculo; conserva el formato CSV. "
        "Después revisa y termina la carga. Si no puedes editarlo, usa "
        "banco-corregido.csv y anota que necesitaste esa alternativa. "
        "Finalmente, intenta cargar el mismo archivo correcto otra vez.",
        "¿Cuántos movimientos se guardaron al fallar, al confirmar y al repetir? "
        "¿Cuánto entró y salió? ¿Qué representa la diferencia? ¿Se conectó tu banco?",
    ),
    (
        "4. Completa un pendiente",
        "Busca el pago a Imprenta por $348 MXN. Consigue que quede explicado con "
        "05-imprenta.xml. Cambia de sección y vuelve para revisar el resultado.",
        "¿Qué estaba pendiente? ¿Qué cambió con el documento? "
        "¿La app conservó el movimiento que estabas revisando?",
    ),
    (
        "5. Decide entre coincidencias",
        "Agrega 06-mantenimiento.xml y revisa las coincidencias pendientes. "
        "En el pago de Publicidad, usa la referencia del banco para elegir un documento. "
        "Para Mantenimiento, el proveedor confirma que la factura corresponde a la "
        "TRANSFERENCIA, no al CARGO TARJETA. Resuelve la relación que corresponda. "
        "Después quita la relación de Papelería y pide que se vuelva a buscar.",
        "¿Por qué tuviste que elegir? ¿Una factura puede explicar ambos movimientos "
        "de Mantenimiento a la vez? ¿Qué pasó con Papelería al quitar la relación "
        "y al volver a buscar?",
    ),
    (
        "6. Registra un ticket PDF",
        "Revisa 10-ticket-cafeteria.pdf y agrégalo a tu cuenta. En la revisión, cambia "
        "el nombre del proveedor a Cafetería de prueba - revisado. Comprueba fecha "
        "e importes contra el PDF antes de guardar. No adivines datos que no puedas "
        "confirmar. Si la lectura falla, anota el mensaje exacto.",
        "¿Qué tipo de registro quedó? ¿Qué datos tuviste que corregir? "
        "¿Conservas el archivo original? ¿Qué podrías hacer con este registro?",
    ),
    (
        "7. Lee un pago parcial y un ajuste",
        "Agrega 07-venta-parcialidades.xml, 08-pago-parcial.xml y 09-nota-credito.xml. "
        "Abre los documentos y busca qué factura menciona cada uno.",
        "Según el pago, ¿cuánto quedaba antes, cuánto se pagó y cuánto quedó "
        "después, en qué fecha y moneda? ¿Qué declara la nota? "
        "¿Cambió el dinero del banco por cargar estos documentos?",
    ),
    (
        "8. Revisa lo que está confirmado",
        "Elige una factura que tenga un movimiento relacionado. Revisa qué dice la "
        "app del SAT y si hay fuente o fecha de consulta. Si quieres, intenta la "
        "consulta desde ese XML de prueba y registra la respuesta literal. "
        "No uses una factura real. La consulta es opcional; la explicación no.",
        "¿Tener un documento relacionado equivale a una confirmación del SAT? "
        "¿Qué dice realmente la respuesta? ¿Qué sabes y qué no sabes "
        "sobre los impuestos de este gasto?",
    ),
    (
        "9. Conserva y recupera tu trabajo",
        "Consigue un reporte para revisar en una hoja de cálculo y una copia para "
        "recuperar tu trabajo. Conserva también el original del ticket. Intenta "
        "recuperar la copia en tu cuenta ya ocupada y anota qué permite la app. "
        "No borres registros. Cierra sesión, vuelve a entrar y revisa tus datos.",
        "¿Para qué sirve cada descarga? ¿Incluye el PDF original la copia de "
        "recuperación? ¿Por qué se permite o rechaza recuperar sobre esa cuenta? "
        "¿Qué sobrevivió al cerrar sesión?",
    ),
]


def write_text(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content.rstrip() + "\n", encoding="utf-8")


def uuid_for(number):
    return f"FACA0000-2026-4000-8000-{number:012d}"


def invoice(number, day, issuer, issuer_name, subtotal, description, issued=False, credit=False, related=None, deferred=False):
    base = Decimal(subtotal)
    vat = (base * Decimal("0.16")).quantize(Decimal("0.01"))
    total = base + vat
    receiver = "COS010101AA1" if issued else BUSINESS_RFC
    receiver_name = "CLIENTE SINTETICO SOL" if issued else BUSINESS_NAME
    relation = "" if related is None else (
        f'<cfdi:CfdiRelacionados TipoRelacion="01"><cfdi:CfdiRelacionado UUID="{uuid_for(related)}"/></cfdi:CfdiRelacionados>'
    )
    return dedent(f'''\
        <?xml version="1.0" encoding="UTF-8"?>
        <!-- DATOS SINTETICOS. SIN VALIDEZ FISCAL. Sellos y certificados de prueba. -->
        <cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4" xmlns:tfd="http://www.sat.gob.mx/TimbreFiscalDigital"
          Version="4.0" Fecha="2026-10-{day:02d}T12:00:00" SubTotal="{base:.2f}" Moneda="MXN" Total="{total:.2f}"
          TipoDeComprobante="{'E' if credit else 'I'}" FormaPago="{'99' if deferred else '03'}" MetodoPago="{'PPD' if deferred else 'PUE'}"
          Exportacion="01" LugarExpedicion="06000" NoCertificado="00000000000000000000" Certificado="VEVTVA==" Sello="VEVTVA==">
          {relation}
          <cfdi:Emisor Rfc="{issuer}" Nombre="{escape(issuer_name)}" RegimenFiscal="601"/>
          <cfdi:Receptor Rfc="{receiver}" Nombre="{receiver_name}" DomicilioFiscalReceptor="06000" RegimenFiscalReceptor="601" UsoCFDI="{'G02' if credit else 'G03'}"/>
          <cfdi:Conceptos>
            <cfdi:Concepto ClaveProdServ="01010101" Cantidad="1" ClaveUnidad="E48" Descripcion="{escape(description)} - SIN VALIDEZ FISCAL"
              ValorUnitario="{base:.2f}" Importe="{base:.2f}" ObjetoImp="02">
              <cfdi:Impuestos><cfdi:Traslados><cfdi:Traslado Base="{base:.2f}" Impuesto="002" TipoFactor="Tasa" TasaOCuota="0.160000" Importe="{vat:.2f}"/></cfdi:Traslados></cfdi:Impuestos>
            </cfdi:Concepto>
          </cfdi:Conceptos>
          <cfdi:Impuestos TotalImpuestosTrasladados="{vat:.2f}"><cfdi:Traslados><cfdi:Traslado Base="{base:.2f}" Impuesto="002" TipoFactor="Tasa" TasaOCuota="0.160000" Importe="{vat:.2f}"/></cfdi:Traslados></cfdi:Impuestos>
          <cfdi:Complemento><tfd:TimbreFiscalDigital Version="1.1" UUID="{uuid_for(number)}" FechaTimbrado="2026-10-{day:02d}T12:01:00"
            RfcProvCertif="AAA010101AAA" NoCertificadoSAT="00000000000000000000" SelloCFD="VEVTVA==" SelloSAT="VEVTVA=="/></cfdi:Complemento>
        </cfdi:Comprobante>
    ''')


def build_xml():
    records = [
        ("01-papeleria.xml", (1, 1, "PAP010101AA1", "PAPELERIA SINTETICA", "100", "Compra de papeleria"), {}),
        ("02-venta-servicio.xml", (2, 2, BUSINESS_RFC, BUSINESS_NAME, "2000", "Venta de servicio"), {"issued": True}),
        ("03-publicidad-alfa.xml", (3, 3, "ALF010101AA1", "PUBLICIDAD ALFA SINTETICA", "500", "Campana ALFA"), {}),
        ("04-publicidad-beta.xml", (4, 3, "BET010101AA1", "PUBLICIDAD BETA SINTETICA", "500", "Campana BETA"), {}),
        ("05-imprenta.xml", (5, 4, "IMP010101AA1", "IMPRENTA SINTETICA", "300", "Impresion de material"), {}),
        ("06-mantenimiento.xml", (6, 5, "MAN010101AA1", "MANTENIMIENTO SINTETICO", "400", "Mantenimiento de equipo"), {}),
        ("07-venta-parcialidades.xml", (7, 9, BUSINESS_RFC, BUSINESS_NAME, "1000", "Venta en parcialidades"), {"issued": True, "deferred": True}),
        ("09-nota-credito.xml", (9, 12, "PAP010101AA1", "PAPELERIA SINTETICA", "20", "Ajuste de papeleria"), {"credit": True, "related": 1}),
    ]
    for name, args, options in records:
        write_text(FILES / name, invoice(*args, **options))
    payment = (ROOT / "tests" / "fixtures" / "sample-payment20.xml").read_text(encoding="utf-8")
    replacements = {
        "Synthetic test data. Certificate and seal placeholders are not valid fiscal signatures.": "DATOS SINTETICOS. SIN VALIDEZ FISCAL. Sellos y certificados de prueba.",
        "2026-10-02": "2026-10-10",
        'Rfc="AAA010101AAA" Nombre="PROVEEDOR SINTETICO DE PRUEBAS"': f'Rfc="{BUSINESS_RFC}" Nombre="{BUSINESS_NAME}"',
        'Rfc="XAXX010101000" Nombre="PUBLICO EN GENERAL"': 'Rfc="COS010101AA1" Nombre="CLIENTE SINTETICO SOL"',
        "12345678-ABCD-4321-8ABC-123456789ABC": uuid_for(7),
        "22222222-ABCD-4321-8ABC-123456789ABC": uuid_for(8),
        '"58.00"': '"580.00"',
        '"116.00"': '"1160.00"',
    }
    for old, new in replacements.items():
        if old not in payment:
            raise ValueError(f"El fixture de pago cambió: {old}")
        payment = payment.replace(old, new)
    write_text(FILES / "08-pago-parcial.xml", payment)


def build_csv():
    correct = dedent("""\
        fecha,descripcion,monto,moneda
        2026-10-01,Papeleria compra de material,-116.00,MXN
        2026-10-02,Cliente Sol pago de servicio,2320.00,MXN
        2026-10-03,Publicidad referencia ALFA,-580.00,MXN
        2026-10-04,Imprenta impresion de material,-348.00,MXN
        2026-10-05,Mantenimiento TRANSFERENCIA,-464.00,MXN
        2026-10-05,Mantenimiento CARGO TARJETA,-464.00,MXN
        2026-10-07,Comision bancaria sin factura,-90.00,MXN
    """)
    write_text(FILES / "banco-corregido.csv", correct)
    write_text(FILES / "banco-con-error.csv", correct.replace("2026-10-04", "2026-02-30"))


def paragraph(pdf, text, x, top, width=516, size=11, color=INK, bold=False):
    style = ParagraphStyle("body", fontName="Helvetica-Bold" if bold else "Helvetica", fontSize=size,
                           leading=size * 1.4, textColor=color, alignment=TA_LEFT, spaceAfter=0)
    content = Paragraph(escape(text), style)
    _, height = content.wrap(width, HEIGHT)
    content.drawOn(pdf, x, top - height)
    return top - height


def page_header(pdf, title, page_number):
    pdf.setFillColor(TEAL)
    pdf.rect(0, HEIGHT - 12, WIDTH, 12, fill=1, stroke=0)
    paragraph(pdf, "FacturIA / Prueba de uso", 48, 754, size=11, color=TEAL, bold=True)
    paragraph(pdf, title, 48, 726, size=20, bold=True)
    pdf.setStrokeColor(colors.HexColor("#CFDBDF"))
    pdf.line(48, 46, WIDTH - 48, 46)
    paragraph(pdf, "Sólo datos sintéticos / " + DATE, 48, 34, size=8, color=MUTED)
    pdf.drawRightString(WIDTH - 48, 24, str(page_number))


def field(pdf, name, label, top, height=42):
    paragraph(pdf, label, 48, top, size=10, color=MUTED)
    y = top - 19 - height
    pdf.acroForm.textfield(name=name, tooltip=label, x=48, y=y, width=516, height=height,
                          fontName="Helvetica", fontSize=10, borderWidth=0.7,
                          borderColor=colors.HexColor("#B0C3CA"), fillColor=colors.white,
                          textColor=INK, fieldFlags="multiline", forceBorder=True, maxlen=4000)
    return y - 14


def status_fields(pdf, number, top):
    paragraph(pdf, "Resultado (marca uno):", 48, top, size=10, color=MUTED)
    for index, label in enumerate(["Listo", "Con dudas", "Atorado", "No intentado"]):
        position = 48 + 129 * index
        pdf.acroForm.checkbox(name=f"tarea_{number}_estado_{index}", tooltip=label,
                              x=position, y=top - 34, size=12, checked=False,
                              borderWidth=0.8, borderColor=MUTED, buttonStyle="check")
        paragraph(pdf, label, position + 18, top - 21, width=105, size=10)
    return top - 48


def task_block(pdf, number, top):
    title, goal, question = TASKS[number - 1]
    top = paragraph(pdf, title, 48, top, size=14, bold=True) - 10
    top = paragraph(pdf, goal, 48, top, size=10.5) - 9
    top = paragraph(pdf, question, 48, top, size=10.5, color=TEAL) - 12
    top = status_fields(pdf, number, top)
    top = field(pdf, f"tarea_{number}_explicacion", "Explícalo con tus palabras:", top, height=64)
    top = field(pdf, f"tarea_{number}_dudas", "Dudas, errores, ayuda pedida y tiempo aproximado:", top, height=80)
    if top < 60:
        raise ValueError(f"La tarea {number} no cabe en la página: {top}")
    return top


def build_worksheet():
    path = PACK / "HOJA-DE-TAREAS.pdf"
    pdf = canvas.Canvas(str(path), pagesize=(WIDTH, HEIGHT), invariant=1)
    pdf.setTitle("FacturIA - Prueba de uso sin ayuda")
    pdf.setAuthor("FacturIA")
    page_header(pdf, "Empieza por aquí", 1)
    top = 674
    sections = [
        ("Tu experiencia es lo que estamos probando", "Usa la app sin un recorrido guiado. Si algo te confunde, anótalo: esa duda sirve para mejorar FacturIA. No es un examen de finanzas ni una evaluación tuya."),
        ("Sólo datos de prueba", "No uses RFC, facturas, estados de cuenta ni contraseñas reales. Todos los archivos de este paquete son inventados, sin validez fiscal. Los UUID y sellos son de prueba."),
        ("Dónde y cuánto tiempo", "https://web-staging-b090.up.railway.app/demo y /workspace. La primera carga puede tardar al despertar. Reserva unos 60 minutos. Puedes pausar; con 5 minutos de atasco basta para anotar el problema y seguir."),
        ("Cómo anotar", "Puedes rellenar este PDF en un lector compatible y guardarlo con otro nombre, imprimirlo, o escribir en HOJA-DE-TAREAS.md. Confirma guardando y reabriendo una nota antes de empezar. No escribas tu contraseña en esta hoja."),
        ("Sin pistas durante las tareas", "No leas la documentación ni PARA-REVISAR-DESPUES.md antes de terminar. No pidas a Claude qué botón usar. Si la app te ayuda, anota cuál ayuda usaste. El archivo banco-corregido.csv es una alternativa; indica si lo necesitaste."),
    ]
    for title, body in sections:
        top = paragraph(pdf, title, 48, top, size=12, bold=True) - 6
        top = paragraph(pdf, body, 48, top, size=11) - 21
    top = field(pdf, "sesion", "Fecha, navegador y dispositivo (sin correo ni contraseña):", top, height=28)
    if top < 60:
        raise ValueError("La portada no cabe")
    pdf.showPage()
    for number in range(1, 10):
        page_header(pdf, f"Tarea {number} de 9", number + 1)
        task_block(pdf, number, 676)
        pdf.showPage()
    page_header(pdf, "Tu impresión al terminar", 11)
    bottom = field(pdf, "cierre_utilidad", "¿Para qué usarías FacturIA? ¿Qué te impediría confiar en ella?", 672, height=72)
    bottom = field(pdf, "cierre_mejoras", "Las tres cosas que más te confundieron o cambiarías:", bottom, height=72)
    bottom = field(pdf, "cierre_consecuencias", "¿Qué creíste que había pasado y luego resultó distinto?", bottom, height=72)
    bottom = field(pdf, "cierre_tiempo", "Tiempo total, tareas que omitiste y capturas que quieras compartir:", bottom, height=50)
    paragraph(pdf, "Comparte esta hoja con tus notas, incluso si no terminaste. No incluyas contraseñas ni cookies. Aún no hemos evaluado tu experiencia: esas respuestas las escribes tú.", 48, bottom - 5, size=11, color=TEAL)
    pdf.showPage()
    pdf.save()


def build_ticket():
    pdf = canvas.Canvas(str(FILES / "10-ticket-cafeteria.pdf"), pagesize=(WIDTH, HEIGHT), invariant=1)
    pdf.setTitle("Ticket sintético de cafetería - Sin validez fiscal")
    pdf.setAuthor("FacturIA")
    pdf.setFillColor(TEAL)
    pdf.rect(48, 694, 516, 50, fill=1, stroke=0)
    paragraph(pdf, "TICKET DE PRUEBA / SIN VALIDEZ FISCAL", 64, 728, width=484, size=14, color=colors.white, bold=True)
    top = 652
    for line in ["Proveedor: CAFETERIA SINTETICA", "RFC Emisor: CAF010101AA1", "Fecha: 2026-10-08", "Moneda: MXN"]:
        top = paragraph(pdf, line, 64, top, width=484, size=14) - 14
    top -= 12
    top = paragraph(pdf, "Consumo de café para reunión de prueba", 64, top, width=484, size=14) - 26
    for line in ["Subtotal: 50.00", "IVA: 8.00", "Retenciones: 0.00", "Total: 58.00"]:
        top = paragraph(pdf, line, 64, top, width=484, size=16, bold=line.startswith("Total")) - 15
    paragraph(pdf, "Documento inventado para probar lectura de PDF. No es un CFDI, no tiene timbre fiscal y no acredita una operación real.", 64, top - 25, width=484, size=12, color=MUTED)
    pdf.showPage()
    pdf.save()


def build_markdown():
    intro = """# FacturIA: prueba de uso sin ayuda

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
"""
    text = intro
    for title, goal, question in TASKS:
        text += f"\n## {title}\n\n{goal}\n\n**Con tus palabras:** {question}\n\n"
        text += "Resultado (marca uno): [ ] Listo  [ ] Con dudas  [ ] Atorado  [ ] No intentado\n\n"
        text += "Mi explicación:\n\n\nDudas, errores o mensajes literales:\n\n\nAyuda que necesité (incluida la de la propia app):\n\n\nTiempo aproximado:\n\n"
    text += """## Al terminar

- ¿Para qué usarías FacturIA?
- ¿Qué te impediría confiar en lo que ves?
- ¿Qué tres cosas cambiarías primero?
- ¿Qué palabra no entendiste?
- ¿Qué creíste que había pasado y luego resultó distinto?

Tiempo de finalización:
Adjuntos o capturas (sin contraseñas):

Devuelve esta hoja o el PDF con tus notas. Las tareas incompletas también sirven.
"""
    write_text(PACK / "HOJA-DE-TAREAS.md", text)
    write_text(PACK / "00-EMPIEZA-AQUI.md", """# Tu paquete de prueba de FacturIA

1. Extrae el ZIP en una carpeta de tu PC. No trabajes con los archivos dentro del ZIP.
2. Abre `HOJA-DE-TAREAS.pdf`. Es rellenable en lectores compatibles; prueba guardar y reabrir una nota.
3. Si prefieres, escribe en `HOJA-DE-TAREAS.md` o imprime el PDF.
4. Empieza la tarea 1 y sigue el orden. La hoja te dice qué archivos usar, no qué botones pulsar.
5. Al terminar, comparte la hoja con tus respuestas y las capturas que quieras, sin contraseñas.

Dentro de `archivos` hay 9 XML de prueba, un ticket PDF y dos CSV (uno con un error a propósito).
No tienen validez fiscal ni usan información personal real. No son facturas emitidas por FacturIA.
No cargues `HOJA-DE-TAREAS.pdf` como comprobante: el PDF para cargar es el ticket de `archivos`.

No hace falta instalar nada para probar la app. El enlace es:
https://web-staging-b090.up.railway.app/demo

Si el registro o la app no están disponibles, anota el mensaje y avísame; no cambies a datos reales.
No leas `PARA-REVISAR-DESPUES.md` antes de completar la prueba. Esa clave no va en el ZIP.
""")


def build_zip():
    targets = [PACK / "00-EMPIEZA-AQUI.md", PACK / "HOJA-DE-TAREAS.md", PACK / "HOJA-DE-TAREAS.pdf"]
    targets += sorted(FILES.glob("*.xml")) + sorted(FILES.glob("*.csv")) + [FILES / "10-ticket-cafeteria.pdf"]
    with ZipFile(PACK / "FacturIA-prueba-usuario.zip", "w", compression=ZIP_DEFLATED) as archive:
        for path in targets:
            info = ZipInfo("FacturIA-prueba-usuario/" + path.relative_to(PACK).as_posix(), date_time=(2026, 10, 19, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            archive.writestr(info, path.read_bytes())
    print(f"Paquete creado: {len(targets)} archivos, sin clave de revisión ni credenciales.")


def main():
    FILES.mkdir(parents=True, exist_ok=True)
    build_xml()
    build_csv()
    build_ticket()
    build_worksheet()
    build_markdown()
    build_zip()


if __name__ == "__main__":
    main()
