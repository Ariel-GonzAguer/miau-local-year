# Flujo de desarrollo

Comandos, scripts y convenciones para trabajar en `miau-local-year` con pnpm y TypeScript.

## 1. Resumen

El desarrollo es local y sin CI. Se edita `src/`, se corre `pnpm test` (que compila y ejecuta la suite) y se prueba el CLI con `pnpm dev <args>` o `node dist/cli.js <args>`. El proyecto usa pnpm 12.23.0 declarado en `packageManager`, Node.js >= 20 y ESM estricto.

## 2. Componentes / Archivos

| Script (`package.json`) | Comando exacto | Cuándo ejecutarlo |
|---|---|---|
| `build` | `tsc -p tsconfig.json` | Generar `dist/` para ejecutar compilado |
| `dev` | `tsx src/cli.ts` | Ejecutar sin compilar; pasar los args sin `--` |
| `prepare` | `tsc -p tsconfig.json` | Automático en `pnpm install` y en instalación desde Git |
| `start` | `node dist/cli.js` | Ejecutar el build ya generado |
| `test` | `tsc -p tsconfig.json && tsx --test test/*.test.ts` | Gate local antes de commitear |

Estructura de fuentes:

| Ruta | Contenido |
|---|---|
| `src/cli.ts` | Parser, validaciones, escritura atómica y `main` |
| `src/git.ts` | Descubrimiento de repos y parsing de `git log` |
| `src/wrapped.ts` | Agregación, rankings, racha y premios |
| `src/text.ts` | Render de terminal y `CAT_ART` |
| `src/html.ts` | Plantilla HTML, accesibilidad, CSP y `HTML_STYLE` |
| `src/cat-front.ts` | SVG frontal del gato y `CAT_SCRIPT` (click, burbuja, audio) |
| `src/cat-sound.ts` | `MEOW_SOUND` como data URI (CC BY-SA 3.0) |
| `src/cat-sprite.ts` | Sprite del gato caminando en base64 |
| `src/server.ts` | Servidor HTTP loopback con validación de método/Host y cabeceras |
| `src/types.ts` | Tipos compartidos del reporte y commits |
| `test/miau-local-year.test.ts` | Suite de tests |
| `dist/` | Salida de compilación (ignorada por Git) |

## 3. Relación con otros dominios

```
editar src/*.ts
   │
   ├─▶ pnpm dev <args>        (prueba rápida con tsx)
   ├─▶ pnpm test              (tsc + node:test)
   └─▶ pnpm build ──▶ node dist/cli.js
                         │
                         ▼
                 git add/commit/push (main)
```

## 4. Decisiones y convenciones

- **Package manager**: usar pnpm y no npm; el lockfile y `packageManager` lo fijan. `pnpm-workspace.yaml` aprueba el build de `esbuild` que necesita `tsx`.
- **Imports relativos con `.js`**: con `module: NodeNext` los imports dentro de `src/` y tests usan extensión `.js` (`./git.js`), aunque el archivo fuente sea `.ts`.
- **TypeScript estricto**: no relajar `strict` ni introducir `any` en contratos públicos sin justificación.
- **Contrato JSON estable**: no renombrar claves `snake_case` de `WrappedReport` sin actualizar HTML, terminal, tests y documentación.
- **Versión sincronizada**: `package.json` (`version`) y `src/cli.ts` (`VERSION`) deben cambiar juntos; actualmente `0.1.0`.
- **Artefactos ignorados**: no commitear `node_modules/`, `dist/`, `*.tsbuildinfo` ni `wrapped.html`.
- **Mensajes de commit**: el historial usa mensajes en inglés en modo imperativo (por ejemplo `Rewrite CLI in TypeScript with pnpm`); no hay guía formal en el repo.
- **Idioma de la interfaz**: mensajes del CLI, HTML, errores y documentación en español.
- **Sin CI**: el gate obligatorio es `pnpm test` local y `git diff --check` antes de commitear.

## 5. Secuencia típica

```bash
pnpm install
pnpm dev ~/repos --year 2026 --no-color
pnpm test
pnpm build
node dist/cli.js ~/repos --html /tmp/wrapped.html
git diff --check
```

## 6. Problemas comunes

- **`Ruta inexistente: --flag`**: pnpm reenvía el separador `--` al CLI, que lo toma como la marca POSIX de fin de opciones y convierte todos los flags que siguen en rutas. Invocar como `pnpm dev <args>`, sin `--` entre el script y los argumentos.
- **Tests de CLI con `dist/` viejo**: `pnpm test` recompila antes de ejecutar; no correr `tsx --test` directo si se editó `src/`.
- **`ERR_PNPM_IGNORED_BUILDS`**: revisar `allowBuilds` en `pnpm-workspace.yaml` (ver [troubleshooting](../deployment/troubleshooting.md)).

## Referencias

- [`package.json`](../../package.json)
- [`tsconfig.json`](../../tsconfig.json)
- [`pnpm-workspace.yaml`](../../pnpm-workspace.yaml)
- [`README.md`](../../README.md)
- [Tests](testing.md)
- [Distribución](../deployment/platform.md)
