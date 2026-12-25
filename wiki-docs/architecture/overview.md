# Arquitectura general

Arquitectura de `miau-local-year`: un CLI de proceso único, sin dependencias de runtime, que transforma historial Git en un reporte estructurado y lo renderiza en terminal, HTML o JSON.

## 1. Resumen

El proyecto se divide en tres etapas: entrada CLI (`src/cli.ts`), recolección y agregación de datos (`src/git.ts`, `src/wrapped.ts`) y renderizado/salida (`src/text.ts`, `src/html.ts`, `src/server.ts`). Los tipos compartidos viven en `src/types.ts`.

No hay capa de red saliente ni persistencia. Todo se ejecuta en un proceso Node que invoca `git log` como subproceso y, si se pide `--serve`, levanta un servidor HTTP local en `127.0.0.1`.

## 2. Componentes / Archivos

Inventario completo de fuentes y configuración:

| Nombre | Ubicación | Descripción |
|---|---|---|
| `cli.ts` | `src/cli.ts` | Parser manual de argumentos, validación de rangos, orquestación y `main`. |
| `git.ts` | `src/git.ts` | Descubrimiento de repos, invocación segura de `git log` y parsing de `CommitRecord`. |
| `wrapped.ts` | `src/wrapped.ts` | Rankings, métricas globales/por repo, rachas, premios y `buildWrapped`. |
| `text.ts` | `src/text.ts` | Render de terminal con ANSI, barras y `CAT_ART`. |
| `html.ts` | `src/html.ts` | Render de página HTML autocontenida, accesibilidad, CSP, CSS embebido y markup del gato interactivo. |
| `cat-sprite.ts` | `src/cat-sprite.ts` | Sprite WebP en base64 con los cuatro frames del gato caminando. |
| `cat-front.ts` | `src/cat-front.ts` | SVG frontal del gato y script inline estático de interacción (burbuja y audio). |
| `cat-sound.ts` | `src/cat-sound.ts` | Data URI del maullido `miau.ogg` (CC BY-SA 3.0). |
| `server.ts` | `src/server.ts` | Servidor `node:http` solo loopback para el HTML generado. |
| `types.ts` | `src/types.ts` | Interfaces de `CommitRecord`, `WrappedReport`, resúmenes y premios. |
| `miau-local-year.test.ts` | `test/miau-local-year.test.ts` | Suite de cinco tests con fixture Git temporal. |
| `package.json` | `package.json` | Metadatos, bin `miau-local-year`, scripts y devDependencies. |
| `tsconfig.json` | `tsconfig.json` | Compilación estricta ESM de `src/` a `dist/`. |
| `pnpm-workspace.yaml` | `pnpm-workspace.yaml` | Aprobación de build de `esbuild` para pnpm 12. |

## 3. Relación con otros dominios

```
┌─────────────────────────────────────────────────────────────┐
│ cli.ts · parseArgs / main                                   │
│  paths, year, --json, --html, --serve, --port, --no-color   │
└───────────────┬─────────────────────────────────────────────┘
                │
                ▼
┌──────────────────────────────┐      ┌──────────────────────────────┐
│ git.ts                       │─────▶│ wrapped.ts                   │
│ discoverRepos / collectCommits│      │ buildWrapped / summarize     │
│ spawn git log --numstat      │      │ awards / longestStreak       │
└──────────────────────────────┘      └───────────────┬──────────────┘
                                                      │ WrappedReport
                    ┌─────────────────────────────────┼──────────────────────────┐
                    ▼                                 ▼                          ▼
        ┌──────────────────────┐         ┌──────────────────────┐      ┌──────────────────┐
        │ text.ts renderText   │         │ html.ts renderHtml   │      │ stdout JSON      │
        └──────────┬───────────┘         └──────────┬───────────┘      └──────────────────┘
                   ▼                                ▼
             terminal ANSI            ┌─────────────┴─────────────┐
                                      ▼                           ▼
                           cli.ts atomicWriteText        server.ts serveHtml
                           (--html FILE)                  (--serve, 127.0.0.1)
```

Módulos y responsabilidades:

- `src/git.ts` solo conoce repos, fechas y formato de `git log`; no sabe nada de salidas.
- `src/wrapped.ts` consume `CommitRecord[]` y produce `WrappedReport`; no toca disco ni stdout.
- `src/text.ts`, `src/html.ts` y `src/server.ts` consumen `WrappedReport`.
- `src/cli.ts` es el único punto que escribe archivos, imprime errores/mensajes y decide opciones.

## 4. Decisiones y convenciones

- **Cero dependencias de runtime**: solo módulos nativos de Node (`node:child_process`, `node:fs`, `node:http`, `node:path`, `node:os`, `node:url`). Las devDependencies son `typescript`, `tsx` y `@types/node`.
- **ESM con `NodeNext`**: los imports relativos usan extensión `.js` (`./git.js`) tanto en `src/` como en tests; `tsc` emite `dist/` ejecutable por Node.
- **`strict: true`**: sin `any` explícito en las interfaces públicas; los datos de git se modelan con `CommitRecord` y el reporte con `WrappedReport`.
- **Una sola invocación por repo**: `collectCommits` ejecuta un solo `git log` con `--numstat` y separadores de registro `\x1e` / campo `\x1f`; el parsing evita múltiples subprocesos.
- **Contrato JSON en `snake_case`**: las claves del reporte (`commit_types`, `busiest_day`, `top_files`, `longest_streak`) se mantienen estables para consumidores externos.
- **Idioma**: mensajes de error, salida de terminal, HTML y documentación en español; tipos y nombres de funciones internos en inglés/camelCase.
- **Solo lectura y sin red**: el CLI no abre conexiones salientes; `--serve` solo abre un listener loopback.
- **HTML autocontenido con JS mínimo**: el único script es `CAT_SCRIPT`, estático e inline, para el gato interactivo; todo dato del reporte se escapa con `esc()` y la CSP cierra todo origen externo.
- **Accesibilidad**: landmarks, skip link, jerarquía de encabezados, focus visible, `aria-live` para la burbuja del gato y respeto de `prefers-reduced-motion`.
- **Salida determinista**: los empates de rankings se resuelven por clave ascendente; commits ordenados por timestamp y luego hash.

## 5. Problemas comunes

- **EOF de stdout en pipes**: si se canaliza la salida a `head`, Node puede emitir `EPIPE`; el entrypoint registra un handler que termina con código 0.
- **Repos sin commits en el año**: `buildWrapped` lanza `No hay commits en {year}` en vez de emitir un reporte vacío; el CLI devuelve código 2.
- **Fechas locales**: `dayKey`, `hourOf` y el filtro de año usan la zona horaria local del proceso; pruebas y resultados dependen de la TZ del sistema.
- **`git log` sin commits**: un repo inicializado sin commits hace que `git log` termine con error; `runGit` propaga el stderr como error del CLI.

## Referencias

- [`src/cli.ts`](../../src/cli.ts)
- [`src/git.ts`](../../src/git.ts)
- [`src/wrapped.ts`](../../src/wrapped.ts)
- [`src/text.ts`](../../src/text.ts)
- [`src/html.ts`](../../src/html.ts)
- [`src/cat-front.ts`](../../src/cat-front.ts)
- [`src/cat-sound.ts`](../../src/cat-sound.ts)
- [`src/cat-sprite.ts`](../../src/cat-sprite.ts)
- [`src/server.ts`](../../src/server.ts)
- [`src/types.ts`](../../src/types.ts)
- [Flujo de datos](data-flow.md)
- [Inicio rápido](../quickstart.md)
