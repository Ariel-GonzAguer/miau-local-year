# Tests

La suite valida descubrimiento de repos, agregación anual, renders y el binario compilado usando `node:test` con `tsx` y repositorios Git temporales.

## 1. Resumen

`pnpm test` compila primero con `tsc` y luego ejecuta `tsx --test test/*.test.ts`. Todos los datos de prueba se generan en un directorio temporal con `git init` y fechas fijas; no se toca ningún repo real ni la red. El archivo `test/miau-local-year.test.ts` contiene cinco tests en verde.

## 2. Componentes / Archivos

| Test | Qué verifica | Línea |
|---|---|---|
| `discoverRepos escanea hijos y acepta ruta directa` | Descubrimiento de hijos, deduplicado y error de ruta inexistente | `test/miau-local-year.test.ts:92` |
| `buildWrapped agrega solo commits del año pedido` | Totales, orden de repos, día/racha, top files, lenguajes, tipos y premios | `test/miau-local-year.test.ts:106` |
| `buildWrapped falla si no hay commits en el año` | Error `No hay commits en 1999` | `test/miau-local-year.test.ts:133` |
| `renderText y renderHtml escapan y respetan el formato` | Gato ASCII, autoría, enlace, ANSI opcional, escape HTML, gato interactivo, audio embebido, CSP, accesibilidad y ausencia de `src="http"` | `test/miau-local-year.test.ts:141` |
| `CLI exporta JSON, HTML y valida año` | Ejecución de `dist/cli.js` con `--json`, `--html` y año inválido | `test/miau-local-year.test.ts:188` |

Infraestructura de prueba en el mismo archivo:

| Helper | Función |
|---|---|
| `runGit` | `execFileSync` con `GIT_AUTHOR_DATE`/`GIT_COMMITTER_DATE`, `commit.gpgsign=false` y usuario de prueba |
| `initRepo` | `mkdirSync` + `git init -q` |
| `commitFiles` | Escribe archivos, `git add -A`, `git commit -q -m` |
| Fixture de módulo | Crea `/tmp/miau-local-year-test-*` con repos `alpha` (3 commits en 2026), `beta` (1 en 2025 y 1 en 2026) y `no-es-repo`; se elimina con `after` |

## 3. Relación con otros dominios

```
test/miau-local-year.test.ts
  ├─▶ src/git.ts        discoverRepos, collectCommits
  ├─▶ src/wrapped.ts    buildWrapped
  ├─▶ src/text.ts       renderText
  ├─▶ src/html.ts       renderHtml
  └─▶ dist/cli.js       spawnSync para JSON/HTML/errores
```

El test de CLI depende de que `tsc` haya compilado antes; por eso el script `test` encadena `tsc -p tsconfig.json && tsx --test test/*.test.ts`.

## 4. Decisiones y convenciones

- **Fechas fijas**: los commits usan `2026-03-07`, `2026-03-08`, `2026-03-10`, `2026-03-11` y `2025-12-31` para probar el corte de año.
- **Fixture compartido**: se crea una vez al cargar el módulo y se limpia con el hook `after`; los tests son de solo lectura.
- **Datos sintéticos**: el commit `beta` usa el subject `feat: <b>hola</b>` para verificar el escape en HTML.
- **Requisitos del entorno**: `git` debe estar disponible en PATH y la zona horaria debe ser compatible con las fechas de prueba (los días usan horas del mediodía/tarde UTC; en el entorno de referencia la TZ es UTC).
- **Sin mocks de Git**: los tests crean repos reales con `git`, lo que valida el parsing de `numstat` de verdad.

## 5. Limitaciones de cobertura

- El test `CLI exporta JSON, HTML y valida año` asume que `dist/cli.js` existe; el script `pnpm test` se encarga de generarlo.
- El servidor HTTP de `src/server.ts` no tiene test automatizado; su comportamiento (200/403/404/405 y cabeceras) se verificó manualmente con `curl`, y la CSP embebida sí está cubierta en el test de HTML.
- No se testea la reproducción real de audio ni el click del gato en un navegador; se verifica el markup, el script y los data URIs presentes en el HTML.
- No se testean errores de spawn de Git ni timeouts de `spawnSync`.
- No hay CI configurado; el gate es manual vía `pnpm test`.

## Referencias

- [`test/miau-local-year.test.ts`](../../test/miau-local-year.test.ts)
- [`src/git.ts`](../../src/git.ts)
- [`src/wrapped.ts`](../../src/wrapped.ts)
- [`src/text.ts`](../../src/text.ts)
- [`src/html.ts`](../../src/html.ts)
- [`package.json`](../../package.json)
- [Flujo de desarrollo](workflow.md)
