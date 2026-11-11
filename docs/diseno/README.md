# Diseño aprobado: landing, demo del chat y Mis facturas

Origen: `FacturIA_ landing y demo.zip` (lienzo de Claude Design), recibido el 8 de
noviembre de 2026 (SHA-256 `AD47708E62BFCF51FE4783F65281D6C9584DA2CA78723A63C15E73560FE307C3`).
El nombre del producto, **FacturIA**, es provisional y vive en `src/lib/brand.ts`.

## Qué hay aquí

| Archivo | Qué es |
| --- | --- |
| `fuente/Landing.dc.html` | Landing en escritorio (1440 px) y móvil (390 px) |
| `fuente/Chat.dc.html` | Demo del chat en cuatro pasos (a–d), móvil 390 × 844 |
| `fuente/Facturas.dc.html` | «Mis facturas», escritorio 1280 px y móvil |
| `fuente/FacturIA.dc.html` | Lienzo que reúne las pantallas, el tema claro/oscuro, las tres propuestas de wordmark y el favicon |
| `fuente/miniatura.webp` | Miniatura del lienzo |
| [TEXTOS.md](TEXTOS.md) | Todos los textos por pantalla |
| [GUION_DEMO.md](GUION_DEMO.md) | Guion fijo del chat simulado y decisiones de implementación |
| [TOKENS.md](TOKENS.md) | Colores, tipografía, medidas y el marco «blueprint» |

La fuente de verdad son los HTML de `fuente/`. Los tres `.md` se escribieron a
mano a partir de ellos (10 de noviembre de 2026) para localizar textos, guion y
valores sin abrir el lienzo. Si un `.md` y un HTML difieren, manda el HTML y se
corrige el `.md`.

## Lo que no está

- **No hay imágenes ni fotografías.** El diseño es solo tipografía, líneas y color.
- No se incluyen `support.js` (runtime generado del lienzo, 69 KB) ni la carpeta
  `_ds/` (sistema «Industry»). Sin ellos los `.dc.html` no se renderizan solos:
  ábrelos en Claude Design con el zip original. Del sistema Industry solo se usa
  el marco `.blueprint` con marcas «+» en las esquinas; su CSS está transcrito en
  [TOKENS.md](TOKENS.md) y portado a `src/app/globals.css`. Sus fuentes (Barlow)
  y su paleta de acero **no** se usan: cada pantalla fija Sora, Inter y la paleta
  cian/marino.
- Tampoco hay contenido que el diseño no defina (qué hacen PDF/XML en el demo,
  texto libre en el chat, etc.): esas decisiones están en
  [GUION_DEMO.md](GUION_DEMO.md), apartado «Decisiones de implementación».
