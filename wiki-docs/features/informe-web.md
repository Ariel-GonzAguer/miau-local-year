# Informe web autocontenido

Genera una página HTML única con estilos embebidos, accesibilidad reforzada, un gato interactivo con sonido y un servidor local loopback con cabeceras de seguridad.

## ¿Qué es y por qué está aquí?

El recap se comparte como un archivo o se muestra desde una URL local. Para que funcione offline y sea portable, el HTML incluye CSS y JavaScript mínimos inline, el sprite del gato, la pose frontal SVG y el audio del maullido como data URIs; no carga fuentes, CDN ni recursos de terceros. `--html` guarda el archivo de forma atómica y `--serve` levanta un servidor HTTP mínimo solo en loopback con CSP y cabeceras defensivas.

## Cómo funciona (flujo técnico)

```
WrappedReport
   │
   ▼
renderHtml(data)
   ├─ esc() de todo valor dinámico
   ├─ HTML_STYLE + CAT_SPRITE (WebP data URI)
   ├─ CAT_FRONT_SVG + CAT_SCRIPT + MEOW_SOUND (OGG data URI)
   ├─ CSP en <meta> + markup accesible (skip link, landmarks, aria-live)
   │
   ├─ --html FILE ──▶ atomicWriteText: mkdir + writeFileSync(.tmp-pid) + renameSync
   │
   └─ --serve [--port] ──▶ serveHtml(content, port, "127.0.0.1")
                            ├─ métodos GET/HEAD; otros ──▶ 405
                            ├─ Host no loopback ──▶ 403
                            ├─ GET / o /index.html (sin query) ──▶ 200 HTML + cabeceras
                            └─ otra ruta ──▶ 404 text/plain
```

`renderHtml` arma las secciones: header con autoría de Gato Rojo Lab, totales en `<dl>`, premios, tarjetas de repos con barra proporcional, top archivos, lenguajes, tipos de commit, footer con créditos y el gato interactivo.

`atomicWriteText` en `src/cli.ts` escribe primero en `.${basename}.tmp-${pid}` dentro del directorio destino, hace `renameSync` al destino final y limpia el temporal en `finally`.

### Gato interactivo

El gato del borde inferior es un `<button type="button">` con `id="cat-button"` y etiqueta accesible. Al hacer click, tocar o activar con Enter/Espacio:

1. Se agrega la clase `is-greeting` a `#cat-lane`: se pausa el recorrido (`animation-play-state: paused`).
2. Se oculta el sprite caminante (`.cat-walk`) y se muestra la pose frontal SVG (`.cat-front`).
3. La burbuja `#cat-bubble` (`role="status"`, `aria-live="polite"`, `aria-atomic="true"`) cambia de vacía a «miau» en el siguiente `requestAnimationFrame` para que el lector de pantalla lo anuncie en cada toque.
4. Se reproduce el audio embebido `#cat-meow`: `pause()`, `currentTime = 0`, `volume = 0.28` y `play()`; un rechazo de autoplay se ignora silenciosamente.
5. A los 1900 ms se quita `is-greeting` y se vacía la burbuja; el gato retoma el recorrido.

| Pieza | Regla | Comportamiento |
|---|---|---|
| Recorrido | `@keyframes cat-cross` en `.cat-lane` | Va de `0` a `calc(100vw - 92px)` y vuelve en un ciclo lineal de 48 s |
| Giro | `@keyframes cat-turn` en `.cat-walk` | `scaleX` pasa por 0 y cambia de signo en los extremos (1,5% del ciclo por lado) |
| Paso | `@keyframes cat-gait` en `.cat-body` | Cambia `background-position` cada 80 px con `steps(1, end)` en 0,64 s; frames A, C, B, D |
| Rebote | `@keyframes cat-bob` en `.cat-body` | `translateY` de 0 a -2 px en 0,32 s alternado |
| Sombra | `@keyframes cat-shadow` en `.cat-shadow` | Elipse que escala y cambia opacidad en 0,32 s alternado |
| Saludo | `.is-greeting` + `@keyframes cat-greet` / `cat-tail-sway` | Pose frontal con rebote y cola moviéndose; burbuja visible |
| Tamaño | `.cat-walk` / `.cat-front` | 80×63 px y 80×67 px, `transform-origin: center bottom` |
| Interacción | `.cat-lane` / `.cat-button` | Lane `pointer-events: none`; botón `pointer-events: auto`, `cursor: pointer`, `touch-action: manipulation` |
| Movimiento reducido | `@media (prefers-reduced-motion: reduce)` | Sin animaciones; el gato queda fijo a la izquierda y sigue siendo interactivo |
| Impresión | `@media print` | Se ocultan gato, burbuja y skip link |

## Archivos involucrados

| Archivo | Rol en esta funcionalidad |
|---|---|
| `src/html.ts` | `esc`, `CSP`, `HTML_STYLE`, `renderHtml`, markup accesible y CSS del gato |
| `src/cat-sprite.ts` | Sprite WebP base64 con los cuatro frames del gato (orden A, C, B, D) |
| `src/cat-front.ts` | `CAT_FRONT_SVG` (pose frontal) y `CAT_SCRIPT` (click, burbuja y audio) |
| `src/cat-sound.ts` | `MEOW_SOUND` como data URI del `miau.ogg` de MichiCoins |
| `src/server.ts` | `serveHtml` con `node:http`, validación de método/Host y cabeceras |
| `src/cli.ts` | `atomicWriteText`, opciones `--html`, `--serve`, `--port` |
| `test/miau-local-year.test.ts` | Tests de render HTML, escapado, accesibilidad, CSP, audio y `--html` |

## API / Interfaz pública

```ts
export const CSP: string
export const HTML_STYLE: string
export function renderHtml(data: WrappedReport): string
export function serveHtml(content: string, port: number, host = "127.0.0.1"): void
```

| Parámetro / Opción | Tipo | Requerido | Descripción |
|---|---|---|---|
| `data` | `WrappedReport` | Sí | Reporte generado por `buildWrapped` |
| `content` | `string` | Sí | HTML ya renderizado |
| `port` | `number` | Sí | Puerto 1024–65535 validado por el CLI |
| `host` | `string` | No (`127.0.0.1`) | Interfaz de escucha; el CLI no lo expone |
| `--html FILE` | ruta | No | Guarda HTML; crea directorios padre |
| `--serve` | flag | No | Sirve el HTML en memoria hasta Ctrl+C |

## Diseño de la página

- **CSS inline** en `HTML_STYLE`: tema oscuro con `color-scheme`, gradiente de fondo, grilla responsive con `auto-fit`, media query para móvil, `forced-colors` y estilo de impresión.
- **JavaScript inline mínimo**: solo `CAT_SCRIPT`, estático y sin interpolar datos del reporte. El resto de la página no ejecuta scripts.
- **Atribución**: enlaces a `https://gatorojolab.com` en header y footer; crédito del maullido y del arte ASCII en el footer.

### Accesibilidad

- Skip link visible al foco que salta a `#contenido`.
- Landmarks `header`, `main` y `footer`; un solo `h1`; secciones con `aria-labelledby` y jerarquía `h2` → `h3` → `h4`.
- Totales como lista de definiciones (`dl` con `dt`/`dd`), no como cajas sin semántica.
- Tarjetas de repo como `article` con `aria-labelledby`; barras y gráficos decorativos con `aria-hidden="true"`.
- Valores numéricos acompañados de texto equivalente `.sr-only` («N cambios», «N líneas agregadas», «N commits»).
- Foco visible global con `:focus-visible` (contorno cian), incluido el botón del gato; en `forced-colors` se usa `Highlight`.
- El gato es un botón nativo (Enter/Espacio funcionan) con `aria-label` descriptivo; la burbuja usa `role="status"` + `aria-live="polite"`.
- `prefers-reduced-motion` desactiva todas las animaciones del gato sin ocultarlo; `prefers-color-scheme`/`color-scheme` declara esquema oscuro.
- Enlaces externos de créditos con `target="_blank"` y `rel="noopener noreferrer"`.
- Colores `--muted` y `--accent` ajustados para mejor contraste sobre el fondo oscuro.

### Cabeceras del servidor local

`serveHtml` envía en 200, 404, 403 y 405:

| Cabecera | Valor |
|---|---|
| `Content-Security-Policy` | `default-src 'none'; img-src data:; media-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `no-referrer` |
| `X-Frame-Options` | `DENY` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |

Además, la misma CSP viaja en `<meta http-equiv="Content-Security-Policy">` para que el archivo guardado con `--html` tenga la misma protección al abrirse localmente.

## Créditos del maullido

El audio embebido es `miau.ogg` de MichiCoins (14 KB, OGG Vorbis mono, 0,78 s): grabación de Silas, el gato de Dan Crosby, subida a [Wikimedia Commons (File:Meow.ogg)](https://commons.wikimedia.org/wiki/File:Meow.ogg), licencia [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Se distribuye bajo la misma licencia; el resto del proyecto no está alcanzado. Atribución presente en el footer del HTML y en `README.md`.

## Dependencias externas

- Módulos nativos `node:fs`, `node:path` y `node:http`.
- Ninguna librería de plantillas, CSS, servidor o audio.
- Datos embebidos: sprite WebP del gato, SVG frontal, script inline y audio OGG, todos inline en el HTML.

## Limitaciones y consideraciones

- El HTML es una foto del momento de ejecución; no se actualiza solo.
- El gato es un sprite de cuatro frames: la fluidez depende del ciclo CSS (0,64 s) y no hay interpolación entre frames.
- El saludo dura 1,9 s fijos y no tiene control de volumen propio; si el navegador rechaza `play()`, el fallo es silencioso.
- La CSP permite `'unsafe-inline'` en `style-src` y `script-src` porque el archivo es autocontenido; el script inline es estático y no usa datos del reporte.
- El servidor no tiene autenticación ni TLS: es exclusivamente para uso local en loopback y valida que el `Host` sea loopback.
- Un error de `listen` (por ejemplo puerto ocupado) se informa por stderr y marca código de salida 2.
- `--serve` no escribe archivo salvo que se combine con `--html`.

## Referencias

- [`src/html.ts`](../../src/html.ts)
- [`src/cat-front.ts`](../../src/cat-front.ts)
- [`src/cat-sound.ts`](../../src/cat-sound.ts)
- [`src/cat-sprite.ts`](../../src/cat-sprite.ts)
- [`src/server.ts`](../../src/server.ts)
- [`src/cli.ts`](../../src/cli.ts)
- [`test/miau-local-year.test.ts`](../../test/miau-local-year.test.ts)
- [`README.md`](../../README.md)
- [Seguridad](../security/implementation.md)
- [Flujo de datos](../architecture/data-flow.md)
- [Troubleshooting](../deployment/troubleshooting.md)
