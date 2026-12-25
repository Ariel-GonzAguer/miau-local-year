# Plan de documentación — wiki-docs (miau-local-year)

Meta-documento de la wiki: estructura propuesta, cobertura por dominio y fuentes. Se genera antes de los documentos finales según la skill wiki-docs v2.1.0. Idioma: español. Alcance: standard (repo chico → exploración directa).

## Contexto del proyecto

- **Producto**: CLI que genera un recap tipo Spotify Wrapped del trabajo Git de un año: métricas por repo, premios, ranking de archivos y lenguajes. Salidas: terminal con ANSI, HTML autocontenido, JSON y servidor local loopback.
- **Autor**: [Gato Rojo Lab](https://gatorojolab.com). Repositorio público `Ariel-GonzAguer/miau-local-year`, licencia MIT.
- **Stack verificado**: Node.js >= 20, TypeScript 5.9 estricto con ESM (`module: NodeNext`), build con `tsc`, desarrollo con pnpm 12.23.0 y `tsx`, tests con `node:test`, cero dependencias de runtime. Requiere el binario `git` en el PATH.
- **Estado real**: versión `0.1.0` en `package.json` y `src/cli.ts`; cinco tests automatizados en verde; sin CI configurado. El bin `miau-local-year` apunta a `dist/cli.js`.

## Estructura propuesta

| Archivo | Contenido principal | Fuentes |
|---|---|---|
| `_plan.md` | Este documento (meta). | exploración propia |
| `quickstart.md` | Mapa de la wiki + inicio rápido + stack + features + próximos pasos. | `README.md`, `AGENTS.md`, `package.json`, `tsconfig.json` |
| `.last-update.json` | Metadatos de generación (gitHead real). | `git rev-parse HEAD` |
| `architecture/overview.md` | Capas del CLI, módulos, límites, decisiones de diseño. | `src/cli.ts`, `src/git.ts`, `src/wrapped.ts`, `src/text.ts`, `src/html.ts`, `src/cat-front.ts`, `src/cat-sound.ts`, `src/cat-sprite.ts`, `src/server.ts`, `src/types.ts` |
| `architecture/data-flow.md` | Flujo desde argumentos hasta reporte y salidas; modelo `WrappedReport`. | `src/cli.ts`, `src/git.ts`, `src/wrapped.ts`, `src/types.ts` |
| `features/metricas-por-ano.md` | Extracción desde `git log --numstat`, filtro de año, rankings, rachas y premios. | `src/git.ts`, `src/wrapped.ts`, `src/types.ts` |
| `features/informe-web.md` | Render HTML autocontenido, accesibilidad, gato interactivo con sonido, escritura atómica y servidor loopback. | `src/html.ts`, `src/cat-front.ts`, `src/cat-sound.ts`, `src/cat-sprite.ts`, `src/server.ts`, `src/cli.ts` |
| `features/salida-terminal.md` | Render ANSI, gato ASCII, barras y reglas de color. | `src/text.ts`, `src/cli.ts` |
| `security/implementation.md` | Solo lectura, invocación segura de git, escapado HTML, loopback y escritura atómica. | `src/git.ts`, `src/html.ts`, `src/server.ts`, `src/cli.ts` |
| `deployment/platform.md` | Distribución del paquete, build, instalación y metadatos del repo. | `package.json`, `tsconfig.json`, `pnpm-workspace.yaml`, `README.md`, `LICENSE` |
| `deployment/troubleshooting.md` | Errores reales del código y límites de operación. | Mensajes de `src/git.ts`, `src/cli.ts`, `src/server.ts`, `src/wrapped.ts` |
| `development/testing.md` | Suite `node:test` + `tsx`, fixture git temporal y límites de cobertura. | `test/miau-local-year.test.ts`, `package.json` |
| `development/workflow.md` | Comandos pnpm, scripts, estructura de fuentes y convenciones de trabajo. | `package.json`, `tsconfig.json`, `README.md` |

## Dominios omitidos (justificación)

- `backend/`: no hay servidor de aplicación, base de datos ni autenticación. El único proceso HTTP es un servidor estático loopback para el HTML, documentado en `features/informe-web.md` y `security/implementation.md`.
- `components/`: no hay framework de UI ni componentes; el HTML se arma con funciones de plantilla en `src/html.ts`.
- `ci-cd/`: no existe `.github/workflows/` ni otro pipeline configurado.
- `utils/`: no existe un directorio de utilidades separado; los helpers viven en `src/git.ts` y `src/wrapped.ts`.
- `docs/`: el repo no tiene documentación previa fuera de `README.md` y `LICENSE`; el inventario de enlaces está en `quickstart.md`.
- `deployment/monitoring.md`, `deployment/pwa.md`: no hay monitoreo desplegado ni PWA.
- `security/headers.md`, `security/validations.md`: no hay servidor público con cabeceras de seguridad; las validaciones y el escapado se consolidan en `security/implementation.md`.

## Reglas de generación

- Un H1 por documento, tono técnico directo, sin emojis.
- Ejemplos de código y firmas extraídos del repo real; cero invención.
- Diagramas ASCII en arquitectura, flujo de datos y cada feature.
- Tablas para inventarios completos, indicando si son completos.
- Sección `Referencias` al final de cada documento con links relativos a fuentes reales.
- Sin secciones vacías, placeholders ni texto de relleno.
- Verificación final de links relativos y de cobertura de todos los documentos creados.
