# Distribución y plataforma

`miau-local-year` se distribuye como paquete TypeScript desde GitHub, se compila con `tsc` y se ejecuta con Node.js; no requiere despliegue de servidores ni servicios externos.

## 1. Resumen

El artefacto publicable es el paquete npm con bin `miau-local-year` apuntando a `dist/cli.js`. En el repositorio, la compilación se hace con `pnpm build` y la ejecución de desarrollo con `pnpm dev`. No hay pipelines de publicación automática en el repo; el paquete está preparado para `pnpm link --global` o para publicarse en npm manualmente.

Metadatos del proyecto en GitHub: repositorio público `Ariel-GonzAguer/miau-local-year`, descripción "Recap tipo Spotify Wrapped de tu trabajo Git del año (terminal, HTML y JSON) · Creado por Gato Rojo Lab", homepage `https://gatorojolab.com`. Licencia MIT con copyright de Gato Rojo Lab.

## 2. Componentes / Archivos

| Archivo | Propósito |
|---|---|
| `package.json` | Nombre, versión, bin, `files`, `engines`, scripts y devDependencies |
| `pnpm-lock.yaml` | Resolución exacta de `typescript`, `tsx`, `@types/node` y transitivas |
| `pnpm-workspace.yaml` | `allowBuilds: esbuild: true` para pnpm 12 |
| `tsconfig.json` | Compilación estricta de `src/` a `dist/` con ESM `NodeNext` |
| `.gitignore` | Ignora `node_modules/`, `dist/`, `*.tsbuildinfo` y `wrapped.html` |
| `README.md` | Uso, instalación, salidas, créditos y licencia |
| `LICENSE` | MIT, copyright 2026 Gato Rojo Lab |

## 3. Relación con otros dominios

```
┌──────────────────────────────┐
│ GitHub: Ariel-GonzAguer/     │
│ miau-local-year (público)    │
└──────────────┬───────────────┘
               │ clone
               ▼
┌──────────────────────────────┐
│ pnpm install                 │
│ devDeps: typescript, tsx     │
└──────────────┬───────────────┘
               │ pnpm build (tsc)
               ▼
┌──────────────────────────────┐
│ dist/cli.js (bin)            │
│ shebang node                 │
└───────┬──────────────┬───────┘
        │              │
        ▼              ▼
 pnpm link --global   node dist/cli.js
        │              │
        └──────┬───────┘
               ▼
        miau-local-year
        (terminal / HTML / JSON / serve)
```

## 4. Instalación y ejecución

Requisitos: Node.js >= 20 (por `engines`), pnpm 12.23.0 (por `packageManager`) y `git` en PATH.

| Objetivo | Comando |
|---|---|
| Instalar dependencias | `pnpm install` |
| Compilar | `pnpm build` |
| Ejecutar en desarrollo | `pnpm dev -- ~/repos` |
| Ejecutar compilado | `node dist/cli.js ~/repos` |
| Ejecutar vía script | `pnpm start -- ~/repos` |
| Enlazar comando global | `pnpm link --global` |
| Tests | `pnpm test` |
| Preparar en instalación desde git | `prepare` ejecuta `tsc -p tsconfig.json` |

Variables de entorno:

| Variable | Tipo | Requerida | Descripción |
|---|---|---|---|
| `NO_COLOR` | string | No | Si está definida y no vacía, desactiva los colores ANSI de la terminal |
| `PATH` | string | Sí | Debe contener el binario `git` |

## 5. Decisiones y convenciones

- **Paquete ESM** (`"type": "module"`): Node 20+ ejecuta `dist/cli.js` sin transpilador.
- **`files` acotado**: se publican `dist`, `README.md` y `LICENSE`; las fuentes `src/` y los tests quedan fuera del tarball, aunque permanecen en Git.
- **Build en `prepare`**: al instalar desde Git, `tsc` compila el paquete; en el repo local, `pnpm install` también dispara el build.
- **Binario con shebang**: `src/cli.ts` empieza con `#!/usr/bin/env node`; `tsc` lo conserva en `dist/cli.js`.
- **Sin despliegue remoto**: no hay Netlify, VPS, contenedores ni service files; el único proceso de red es el servidor loopback opcional.
- **Versión duplicada**: `package.json` y `VERSION` en `src/cli.ts` están en `0.1.0`; un release debe actualizar ambos.

## 6. Problemas comunes

- **`ERR_PNPM_IGNORED_BUILDS`**: pnpm 12 exige aprobar scripts de instalación; `pnpm-workspace.yaml` ya declara `allowBuilds: esbuild: true`, y si aparece en una copia sin ese archivo se resuelve con `pnpm approve-builds`.
- **`files` no incluye `src/`**: si se instala desde un tarball publicado, el runtime usa `dist/`; no se puede correr `pnpm dev` desde el paquete npm sin el repo fuente.
- **Node < 20**: `engines` lo marca como no soportado y pueden faltar APIs usadas por Node ESM.
- **Sin CI**: no hay verificación automática en GitHub Actions; el gate es local (`pnpm test`).

## Referencias

- [`package.json`](../../package.json)
- [`pnpm-workspace.yaml`](../../pnpm-workspace.yaml)
- [`tsconfig.json`](../../tsconfig.json)
- [`README.md`](../../README.md)
- [`LICENSE`](../../LICENSE)
- [Flujo de desarrollo](../development/workflow.md)
- [Troubleshooting](troubleshooting.md)
