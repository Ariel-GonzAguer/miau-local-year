# miau-local-year

Creado por [Gato Rojo Lab](https://gatorojolab.com).

Recap tipo Spotify Wrapped de tu trabajo Git del año: commits, líneas, autores, días pico, rachas, archivos mimados, lenguajes y premios. Funciona en la terminal, como HTML autocontenido o como JSON.

Sin dependencias de runtime: solo Node.js 20+, TypeScript en desarrollo y `git`. No hace llamadas de red: lee únicamente el historial local de los repos que le indiques.

## Uso rápido

```bash
git clone https://github.com/Ariel-GonzAguer/miau-local-year.git
cd miau-local-year
pnpm install
pnpm dev -- ~/repos
```

Acepta repos individuales o directorios que contengan repos como hijos directos. Si no pasás rutas, escanea el directorio actual y sus subdirectorios inmediatos.

```bash
pnpm dev --                                   # año actual, desde el directorio actual
pnpm dev -- ~/proyectos ~/otro-repo --year 2026
pnpm dev -- . --json                          # informe completo como JSON
pnpm dev -- . --html wrapped.html             # página HTML autocontenida
pnpm dev -- . --serve --port 8765             # http://127.0.0.1:8765
pnpm dev -- . --no-color                      # terminal sin ANSI
```

En terminal usa colores automáticamente si la salida es una TTY; respeta `NO_COLOR`.

### Instalar como comando

```bash
pnpm install
pnpm build
pnpm link --global
miau-local-year ~/repos
```

También podés ejecutar el build directo con Node:

```bash
node dist/cli.js ~/repos
```

## Qué mide

- Commits, líneas agregadas y borradas por repo y en total.
- Autores, días activos, día y hora pico, y racha más larga de días consecutivos.
- Archivos más tocados y lenguajes por líneas agregadas.
- Tipos de commit convencionales (`feat`, `fix`, `docs`, `refactor`, …).
- Premios: repo estrella, día épico, hora pico, archivo mimado, lenguaje estrella, primer y último commit del año, entre otros.

El filtro de año se hace por fecha local de cada commit y se refina en TypeScript, así que no se cuelan commits de diciembre del año anterior ni del siguiente.

## Salidas

| Opción | Resultado |
|---|---|
| (ninguna) | Resumen colorido en la terminal |
| `--json` | Objeto JSON con totales, repos, premios y rankings |
| `--html FILE` | Página HTML autocontenida, sin CDN ni recursos externos |
| `--serve [--port N]` | Sirve el HTML en `127.0.0.1` (solo loopback) hasta Ctrl+C |

El HTML es responsive, se ve bien en móvil y se puede imprimir o compartir como archivo único.

En el HTML, el gatito del borde inferior es un botón accesible: al tocarlo o activarlo con teclado se detiene, mira al frente, muestra la burbuja «miau» y reproduce el maullido. Respeta `prefers-reduced-motion` (queda quieto, pero sigue siendo interactivo).

## Accesibilidad y seguridad del HTML

- Skip link, landmarks (`header`, `main`, `footer`), jerarquía de encabezados, totales como lista de definiciones y foco visible.
- El gato es un `<button>` con etiqueta accesible; la burbuja es una región `role="status"` con `aria-live="polite"`.
- Los textos decorativos y barras están marcados `aria-hidden`; los valores numéricos tienen texto equivalente para lectores de pantalla.
- Todo valor dinámico se escapa antes de insertarse.
- CSP estricta embebida y enviada por el servidor local: sin recursos externos, solo data URIs e inline permitidos para el estilado y el script estático del gato.
- El servidor local solo acepta `GET`/`HEAD`, valida `Host` loopback y agrega `nosniff`, `Referrer-Policy`, `X-Frame-Options` y `Permissions-Policy`.

## Datos y seguridad

- Solo lectura: ejecuta `git log` sobre lo que ya está en tu disco.
- No lee credenciales, no usa red y no modifica los repositorios.
- `--serve` escucha únicamente en `127.0.0.1`, nunca en interfaces públicas.

## Desarrollo

```bash
pnpm install
pnpm build
pnpm test
```

El código fuente vive en `src/` (TypeScript estricto, ESM) y se compila a `dist/`. Los tests usan `node:test` con `tsx` y crean repos temporales con `git init` y fechas fijas; no dependen de tu historial.

## Créditos

El gato ASCII de la terminal es obra de [Hayley Jane Wakenshaw (Flump)](https://www.asciiart.eu/art/8c5113000921d06a), de ASCII Art Archive:

```text
,-.       _,---._ __  / \
 /  )    .-'       `./ /   \
(  (   ,'            `/    /|
 \  `-"             \'\   / |
  `.              ,  \ \ /  |
   /`.          ,'-`----Y   |
  (            ;        |   '
  |  ,-.    ,-'         |  /
  |  | (   |        hjw | /
  )  |  \  `.___________|/
  `--'   `--'
```

El maullido que suena al tocar al gato es la grabación de Silas, el gato de Dan Crosby, usada también en MichiCoins:

- Obra: `<cite>Meow.ogg</cite>`
- Autor: Dan Crosby (usuario Dcrosby)
- Fuente: [File:Meow.ogg en Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Meow.ogg)
- Licencia: [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Modificación: se normalizó el volumen del archivo incluido; el clip se embebe como data URI en el HTML generado.

El audio se distribuye bajo la misma licencia CC BY-SA 3.0; el resto de `miau-local-year` no está alcanzado por ella.

## Licencia

MIT. Ver [LICENSE](LICENSE).
