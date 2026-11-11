# Tokens del diseño

Derivado de `fuente/*.dc.html` (10 de noviembre de 2026). En el código viven en un
solo archivo, `src/lib/brand.ts`; este documento es la referencia de los valores.

## Color

Cada pantalla define la paleta con `light-dark(claro, oscuro)` y `color-scheme`.
Tema claro y oscuro llevan los mismos roles:

| Rol (nombre en el diseño) | Claro | Oscuro | Uso |
| --- | --- | --- | --- |
| `bg` | `#f8fafd` | `#061226` | Fondo de página |
| `paper` | `#ffffff` | `#0d1d34` | Tarjetas, campos, superficies |
| `ink` | `#0b1d36` | `#edf2f8` | Texto principal |
| `ink2` | `#42546b` | `#abb9cb` | Texto secundario |
| `line` | `#c4cfdb` | `#25364f` | Separadores suaves |
| `frame` | `#b0bfcf` | `#35496a` | Marcos y separadores marcados |
| `edge` | `#6e8398` | `#5e738f` | Bordes de controles |
| `bubble` | `#102c5a` | `#223f6f` | Burbuja del usuario |
| `on-bubble` | `#ffffff` | `#f1f6fa` | Texto sobre la burbuja |
| `cyan` | `#49d2ea` | `#49d2ea` | Color de acción: relleno del botón principal |
| `cyan-h` | `#2dbed7` | `#5de2fb` | Botón principal al pasar el cursor |
| `cyan-p` | `#17aac1` | `#89f0ff` | Botón principal presionado |
| `on-cyan` | `#0b1d36` | `#0b1d36` | Texto sobre el relleno cian |
| `cyan-deep` | `#006a84` | `#5fd8e9` | Cian como texto, enlaces, foco, números |
| `cyan-tint` | `#e0f7fb` | `#00323e` | Fondo al pasar el cursor sobre controles de contorno |
| `violet` | `#6443cc` | `#b6aaff` | Rótulos «Demo», «Ejemplo» y «Borrador» |
| `violet-tint` | `#efedff` | `#2e2553` | Fondo de esos rótulos y banda superior del demo |
| `green` | `#106c3e` | `#72d699` | «Emitida», «Guardada en Mis facturas» |
| `green-tint` | `#defae6` | `#0c341e` | Fondo de esos avisos |

**En el código** (`src/lib/brand.ts`) tres roles cambian de nombre para leerse solos:
`ink2` → `inkMuted` (`--ink-muted`, clase `text-ink-muted`), `cyan-h` → `cyanHover` y
`cyan-p` → `cyanPressed`. Los demás conservan el nombre (`bg` → `--bg` y `bg-bg`;
`cyan-deep` → `--cyan-deep` y `text-cyan-deep`). `layout.tsx` publica las variables
(claro por defecto, oscuro con `prefers-color-scheme`) y `src/app/globals.css` las
expone a Tailwind descartando su paleta por defecto: solo existen las clases de color
de esta tabla. Para cambiar un color o el nombre del producto se edita solo `brand.ts`.

Contrastes (WCAG 2.x, calculados con estos valores):

| Par | Claro | Oscuro |
| --- | --- | --- |
| `on-cyan` sobre `cyan` | 9.40 : 1 | 9.40 : 1 |
| `cyan-deep` sobre `bg` | 5.92 : 1 | 11.13 : 1 |
| `ink` sobre `bg` | 16.15 : 1 | 16.62 : 1 |
| `ink2` sobre `bg` | 7.41 : 1 | 9.39 : 1 |
| `on-bubble` sobre `bubble` | 13.73 : 1 | 9.61 : 1 |
| `violet` sobre `violet-tint` | 5.67 : 1 | 6.76 : 1 |
| `green` sobre `green-tint` | 5.85 : 1 | 7.73 : 1 |
| `edge` sobre `paper` (borde de control) | 3.92 : 1 | 3.48 : 1 |

Reglas: el cian como **relleno** lleva texto marino (`on-cyan`); el cian como
**texto** sobre fondo claro es `cyan-deep` (el cian de relleno solo da 1.72 : 1
sobre `bg` claro y no sirve de texto). Un solo botón principal por pantalla.

## Tipografía

| Uso | Familia y peso |
| --- | --- |
| Títulos, cifras, wordmark | Sora 500 / 600 / 700 |
| Texto, etiquetas, botones, campos | Inter 400 / 500 / 600 (800 solo en la propuesta C del wordmark) |

Base: Inter 16 px, interlineado 1.55 (landing) y 1.5 (chat y facturas),
`text-wrap: pretty`. Cifras con `font-variant-numeric: tabular-nums`.

| Elemento | Especificación |
| --- | --- |
| Título del héroe | Sora 600, `clamp(34px, 3.2cqw + 22px, 68px)`, interlineado 1.06, espaciado −0.03 em |
| Título de sección | Sora 600, `clamp(28px, 1.8cqw + 21px, 44px)`, interlineado 1.12, espaciado −0.025 em |
| Título de tarjeta (paso) | Sora 600, 22 px, interlineado 1.2, espaciado −0.015 em |
| Numeral de paso | Sora 600, 44 px, `cyan-deep` |
| Antetítulo | Inter 13 px, 600, mayúsculas, espaciado 0.09 em, `cyan-deep` |
| Texto del héroe | `clamp(17px, 0.5cqw + 15px, 21px)`, interlineado 1.55, `ink2` |
| Chat: título de inicio | Sora 600, 30 px, interlineado 1.15 |
| Chat: total del resumen / de la factura | Sora 700, 28 px / 26 px |
| Mis facturas: título | Sora 600, 28 px (móvil) / 36 px (escritorio) |
| Mis facturas: total de una fila | Sora 600, 16 px, tabulares |
| Botones y campos | Inter 16 px (14 px en botones de fila), 600 en botones |

## Medidas y retícula

- Contenedor de la landing: máximo 1120 px, centrado; margen lateral `clamp(20px, 5.5cqw, 80px)`; secciones con relleno vertical `clamp(56px, 8cqw, 112px)`.
- Rejillas: `repeat(auto-fit, minmax(min(100%, N), 1fr))` con N = 440 px (héroe), 300 px (pasos), 460 px (datos fiscales), 340 px (contacto).
- Objetivos táctiles: mínimo 44 px de alto (botones principales 52–56 px; campos 48–52 px).
- Pantalla del chat: 390 × 844 px de referencia; «Mis facturas» de escritorio: 1280 px, columnas `2.4fr 112px 104px 128px 200px 184px` con huecos de 16 px.
- Todo con esquinas rectas (sin bordes redondeados) y bordes de 1 px.

## Marco «blueprint» (sistema Industry)

Tarjetas, figuras y el botón principal llevan un borde de 1 px (`frame`) y cuatro
marcas «+» de 11 px en las esquinas, a 6 px fuera del borde. Transcrito de
`_ds/…/styles.css` (sistema «Industry»), con la paleta de este diseño:

```css
.blueprint { position: relative; border: 1px solid var(--frame); border-radius: 0; }
.blueprint > .corner {
  position: absolute; width: 11px; height: 11px;
  color: color-mix(in srgb, var(--ink) 55%, transparent);
}
.blueprint > .corner::before, .blueprint > .corner::after { content: ""; position: absolute; background: currentColor; }
.blueprint > .corner::before { left: 5px; top: 0; width: 1px; height: 100%; }
.blueprint > .corner::after  { top: 5px; left: 0; width: 100%; height: 1px; }
.blueprint > .corner.tl { top: -6px; left: -6px; }
.blueprint > .corner.tr { top: -6px; right: -6px; }
.blueprint > .corner.bl { bottom: -6px; left: -6px; }
.blueprint > .corner.br { bottom: -6px; right: -6px; }
```

Marcado: `<div class="blueprint"><i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>…</div>`.
Iconos: Lucide, trazo de 1.5.

## Estados

- Foco visible: `outline: 2px solid cyan-deep`, separado 2–4 px.
- Controles de contorno: borde `edge`; al pasar el cursor, fondo `cyan-tint`; presionado, fondo `cyan`.
- Botón principal: relleno `cyan`, texto `on-cyan`; hover `cyan-h`; presionado `cyan-p`. Desactivado: opacidad 0.45 y cursor `not-allowed`.
- Rótulos: «Demo», «Ejemplo» y «Borrador» en violeta; «Emitida» y confirmaciones en verde.

## Wordmark y favicon

El nombre se parte en cabeza + cierre con las mayúsculas finales
(`^(.*?)([A-ZÁÉÍÓÚÑÜ]{2,})$`: «Factur» + «IA»); si no hay, con la última palabra.

| Propuesta | Familia y peso | Detalle |
| --- | --- | --- |
| **A · Directo** *(elegida)* | Sora 700, espaciado −0.04 em | Cierre en `cyan-deep` |
| B · Plano | Sora 500, mayúsculas, espaciado 0.14 em | Cierre en violeta 700 |
| C · Cercano | Inter 800, minúsculas, espaciado −0.03 em | Cierre sobre resaltador cian |

Favicon de la propuesta A: la inicial del nombre en Sora 700, color `#49d2ea`, sobre
un cuadrado `#102c5a` (se ve a 96, 32 y 16 px, igual en pestañas claras y oscuras).
