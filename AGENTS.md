# AGENTS.md — miau-local-year

Guía para agentes de IA que trabajen en este repositorio. Un humano puede pedir un cambio en lenguaje natural y el agente debe seguirlas sin improvisar arquitectura ni convenciones.

## Contexto

- CLI en TypeScript (Node.js >= 20, ESM) que genera un recap tipo Spotify Wrapped del trabajo Git de un año.
- Salidas: terminal con ANSI, HTML autocontenido, JSON y servidor HTTP local en `127.0.0.1`.
- Sin dependencias de runtime. Solo `git` del sistema, módulos nativos de Node y devDependencies (`typescript`, `tsx`, `@types/node`).
- Creado por Gato Rojo Lab (https://gatorojolab.com). Repositorio público `Ariel-GonzAguer/miau-local-year`.

## Comandos

| Objetivo | Comando |
|---|---|
| Instalar dependencias | `pnpm install` |
| Ejecutar sin compilar | `pnpm dev -- ~/repo --year 2026 --no-color` |
| Compilar | `pnpm build` |
| Ejecutar compilado | `node dist/cli.js ~/repo --year 2026` |
| Tests (gate obligatorio) | `pnpm test` |
| Verificación de diff | `git diff --check` |
| Instalar comando global | `pnpm link --global` |

`pnpm test` ejecuta `tsc -p tsconfig.json && tsx --test test/*.test.ts`. Los tests crean repositorios temporales con `git init`; no usan red ni tocan repos reales.

## Mapa del repositorio

| Archivo | Responsabilidad |
|---|---|
| `src/cli.ts` | `parseArgs`, validaciones (año 1970–2100, puerto 1024–65535), `atomicWriteText`, `main` y entrypoint con manejo de `EPIPE` |
| `src/git.ts` | `discoverRepos`, `runGit` (sin shell, rechaza caracteres de control), `parseLog`, `collectCommits`, `expandHome`, `pad2` |
| `src/wrapped.ts` | `summarize`, `longestStreak`, `awards`, `buildWrapped`, `fmt`, `dayKey`, `hourOf`, mapeo `EXT_LANG`, regex de tipos de commit |
| `src/types.ts` | Contratos `CommitRecord`, `WrappedReport`, `RepoSummary`, `Award`, rankings y resúmenes |
| `src/text.ts` | `CAT_ART`, `paint`, `renderText` (ANSI condicionado por TTY/`NO_COLOR`) |
| `src/html.ts` | `esc`, `CSP`, `HTML_STYLE`, `renderHtml`, accesibilidad y markup del gato interactivo |
| `src/cat-front.ts` | `CAT_FRONT_SVG` (pose frontal del gato) y `CAT_SCRIPT` (interacción de click, burbuja y audio) |
| `src/cat-sound.ts` | `MEOW_SOUND` como data URI del `miau.ogg` de MichiCoins (CC BY-SA 3.0) |
| `src/cat-sprite.ts` | Sprite WebP en base64 con los 4 frames del gato (orden A, C, B, D) |
| `src/server.ts` | `serveHtml` con `node:http`, solo `127.0.0.1` |
| `test/miau-local-year.test.ts` | Suite `node:test`, fixture Git temporal y test del binario `dist/cli.js` |
| `wiki-docs/` | Documentación técnica de la skill wiki-docs; actualizarla si cambia el comportamiento |
| `README.md` | Uso, instalación, salidas, créditos y licencia |
| `package.json`, `tsconfig.json`, `pnpm-workspace.yaml` | Metadatos, build ESM estricto y aprobación de build de esbuild |

## Reglas no negociables

- **No crear commits, tags ni push sin autorización explícita del humano.** Se puede editar y correr tests; el commit lo pide el humano.
- **No agregar dependencias de runtime.** Ante una necesidad nueva, resolver con módulos nativos de Node o pedir autorización.
- **Solo lectura sobre Git.** Ejecutar únicamente `git log` mediante `runGit`; nunca `checkout`, `fetch`, `push`, `config` ni escritura de repos.
- **Sin red saliente.** No introducir `fetch` ni clientes HTTP hacia afuera. `--serve` debe quedar en `127.0.0.1`; no agregar opción CLI de host público.
- **HTML autocontenido.** Sin CDN, fuentes remotas, imágenes externas ni JavaScript de terceros. El único script admitido es el inline estático de `CAT_SCRIPT` para el gato; el gato debe seguir usando sprite y audio embebidos como data URI.
- **CSP sincronizada.** `CSP` en `src/html.ts` debe mantenerse igual en la meta del HTML y en la cabecera de `src/server.ts`. No ampliar `default-src` ni agregar orígenes externos.
- **Escapado obligatorio.** Todo valor dinámico que entre al HTML debe pasar por `esc()` (nombres de repo, autores, subjects, rutas, lenguajes). El script del gato no debe interpolar datos del reporte.
- **Atribución intacta.** Mantener el enlace a https://gatorojolab.com en README, HTML, terminal, `package.json` y LICENSE, el crédito del arte ASCII a Hayley Jane Wakenshaw (Flump) y la atribución del maullido a Dan Crosby / Wikimedia Commons / CC BY-SA 3.0 en README y footer del HTML.
- **Contrato JSON estable.** Las claves de `WrappedReport` están en `snake_case`; no renombrarlas sin actualizar tests, HTML, terminal y wiki.
- **Versión sincronizada.** `package.json` (`version`) y `VERSION` en `src/cli.ts` deben coincidir.
- **Idioma.** Mensajes del CLI, errores, HTML, README y wiki en español. Identificadores de código en inglés/camelCase.
- **No editar artefactos generados.** `dist/` y `node_modules/` están ignorados; se regeneran con `pnpm build` / `pnpm install`.
- **No agregar comentarios innecesarios ni emojis** en código, salida o documentación.

## Comportamiento intencional (no romper)

- Filtro de año doble: `--since/--until` en Git y verificación local con `new Date(timestamp).getFullYear() === year`.
- Repos sin commits en el año se omiten; si no queda ninguno, error `No hay commits en <año>` con código 2.
- Repos ordenados por commits descendente y nombre ascendente; empates de rankings por clave ascendente.
- `--html` escribe el archivo antes de imprimir el resumen y luego muestra `Wrapped guardado en <ruta>`.
- `--serve` sirve el HTML en memoria; solo `GET`/`HEAD`; `Host` debe ser loopback; `/` y `/index.html` devuelven 200, el resto 404. Cabeceras: CSP, `nosniff`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`.
- Canalizar la salida no debe romper por `EPIPE` (el entrypoint termina con código 0).
- Gato web: botón accesible (`id="cat-button"`); al click o Enter/Espacio se pausa el recorrido, se oculta el sprite caminante, aparece `CAT_FRONT_SVG`, se muestra la burbuja «miau» en `role="status"`/`aria-live="polite"` y suena `MEOW_SOUND` (volumen 0.28). Vuelve a caminar a los 1,9 s. Animación base: ciclo de 48 s, giro con `scaleX` pasando por 0, paso con 4 frames en 0,64 s (`steps(1, end)`), rebote y sombra en 0,32 s. En `prefers-reduced-motion` el gato queda estático pero sigue siendo interactivo; en impresión se oculta.

## Dónde hacer cada cambio

| Pedido típico | Archivos a tocar | Documentación a actualizar |
|---|---|---|
| Cambiar métricas, rankings, rachas o premios | `src/wrapped.ts` (+ `src/git.ts` si cambia la extracción) | `wiki-docs/features/metricas-por-ano.md`, `wiki-docs/architecture/data-flow.md` |
| Cambiar salida de terminal o colores | `src/text.ts` (+ `src/cli.ts` si cambian flags) | `wiki-docs/features/salida-terminal.md` |
| Cambiar HTML, estilos, accesibilidad o gato animado | `src/html.ts` (+ `src/cat-front.ts`, `src/cat-sound.ts`, `src/cat-sprite.ts`) | `wiki-docs/features/informe-web.md`, `wiki-docs/security/implementation.md` |
| Cambiar cabeceras o comportamiento del servidor local | `src/server.ts` (+ `CSP` en `src/html.ts`) | `wiki-docs/security/implementation.md`, `wiki-docs/features/informe-web.md` |
| Agregar o cambiar flags/validaciones | `src/cli.ts` | `wiki-docs/quickstart.md`, `wiki-docs/development/workflow.md` |
| Cambiar descubrimiento de repos o parsing de Git | `src/git.ts` | `wiki-docs/features/metricas-por-ano.md`, `wiki-docs/development/testing.md` |
| Cambiar tests o fixture | `test/miau-local-year.test.ts` | `wiki-docs/development/testing.md` |
| Cambiar distribución, scripts o build | `package.json`, `tsconfig.json`, `pnpm-workspace.yaml` | `wiki-docs/deployment/platform.md`, `wiki-docs/development/workflow.md` |

Al agregar un módulo nuevo en `src/`, sumarlo al inventario de `wiki-docs/architecture/overview.md`.

## Flujo de trabajo recomendado

1. Leer el archivo fuente afectado y el documento de `wiki-docs/` correspondiente antes de editar.
2. Implementar el cambio mínimo y agregar o ajustar tests en `test/miau-local-year.test.ts`.
3. Ejecutar `pnpm test` (incluye `tsc`) y `git diff --check`.
4. Si cambió el comportamiento, actualizar la wiki y, cuando aplique, `README.md`.
5. Si el humano pidió explícitamente commitear, commitear en inglés imperativo como el historial del repo y pushear a `main`.
6. Reportar qué archivos cambiaron, qué verificaciones corrieron y cualquier limitación pendiente.

## Referencias

- [`README.md`](README.md)
- [`wiki-docs/quickstart.md`](wiki-docs/quickstart.md)
- [`wiki-docs/architecture/overview.md`](wiki-docs/architecture/overview.md)
- [`wiki-docs/development/workflow.md`](wiki-docs/development/workflow.md)
- [`package.json`](package.json)
