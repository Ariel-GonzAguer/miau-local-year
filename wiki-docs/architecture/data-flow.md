# Flujo de datos

Recorrido completo desde los argumentos del CLI hasta `WrappedReport` y cada una de sus salidas.

## 1. Resumen

El flujo tiene cuatro pasos: validar opciones, descubrir repositorios, extraer commits con `git log` y construir el reporte. Después el mismo `WrappedReport` alimenta terminal, HTML y JSON. Si se pide `--serve`, el HTML ya renderizado se sirve por HTTP en loopback.

```
argv
  │
  ▼
parseArgs → validaciones (año 1970–2100, puerto 1024–65535 con --serve)
  │
  ▼
discoverRepos(paths) ──▶ rutas de repos con .git
  │
  ▼
collectCommits(repo, year) ──▶ git log --numstat ──▶ CommitRecord[]
  │
  ▼
buildWrapped([{ path, commits }], year) ──▶ WrappedReport
  │
  ├──▶ renderText(report, color) ──▶ stdout terminal
  ├──▶ JSON.stringify(report, null, 2) ──▶ stdout JSON
  ├──▶ renderHtml(report) ──▶ atomicWriteText (--html FILE)
  └──▶ renderHtml(report) ──▶ serveHtml (--serve, 127.0.0.1)
```

## 2. Paso a paso

### 2.1. Entrada y validación

`parseArgs` en `src/cli.ts` acepta rutas posicionales y banderas `--year`, `--json`, `--html`, `--serve`, `--port`, `--no-color`, `--version`, `--help`. También admite `--year=2026`, `--port=8765`, `--html=archivo.html` y `--` para terminar el parseo de opciones.

`main` valida:

- `year` por defecto es el año local actual (`new Date().getFullYear()`).
- `year` debe estar entre 1970 y 2100.
- `port` debe estar entre 1024 y 65535 cuando se usa `--serve`.

Los errores de parseo o validación se imprimen en stderr como `miau-local-year: <mensaje>` y devuelven código 2.

### 2.2. Descubrimiento de repositorios

`discoverRepos(paths)` en `src/git.ts` recibe las rutas (o `["."]` si no hay ninguna):

1. Expande `~` con `expandHome` y resuelve a ruta absoluta.
2. Si la ruta tiene `.git`, la usa como repo.
3. Si no, lee sus hijos directos y toma los que tienen `.git`.
4. Deduplica por ruta resuelta y conserva el orden.

Errores posibles: `Ruta inexistente: <raw>` y `No es un directorio: <raw>`.

### 2.3. Extracción desde Git

`collectCommits(repo, year)` ejecuta un único `git log`:

```text
git -C <repo> log \
  --since=<year>-01-01 00:00:00 \
  --until=<year>-12-31 23:59:59 \
  --pretty=format:%x1e%H%x1f%at%x1f%an%x1f%s \
  --numstat --no-renames --no-color
```

Cada commit llega como un registro separado por `\x1e`; dentro del registro, el encabezado usa `\x1f` para `hash`, `timestamp` (epoch), `author` y `subject`. Las líneas siguientes son `numstat` con formato `agregadas\tborradas\truta`.

`parseLog` arma `CommitRecord`:

| Campo | Tipo | Origen |
|---|---|---|
| `repo` | `string` | Nombre base del directorio del repo |
| `hash` | `string` | `%H` |
| `author` | `string` | `%an` |
| `timestamp` | `number` | `%at` convertido a milisegundos |
| `subject` | `string` | `%s` |
| `additions` / `deletions` | `number` | Suma de `numstat`; `-` en binarios vale 0 |
| `files` | `string[]` | Rutas de cada línea `numstat` |
| `fileAdds` | `Array<[string, number]>` | Pares ruta y líneas agregadas |

El filtro de año se hace dos veces: `git log` acota el rango con `--since`/`--until` y `parseLog` verifica `new Date(timestamp).getFullYear() === year` con la zona horaria local.

### 2.4. Construcción del reporte

`buildWrapped` en `src/wrapped.ts` recibe los repos con sus commits y:

1. Descarta repos sin commits en el año; si no queda ninguno, lanza `No hay commits en <year> en los repositorios indicados`.
2. Ordena repos por commits descendentes y, en empate, por nombre ascendente.
3. Genera un resumen por repo con `summarize` (autores top 3, archivos top 5, lenguajes top 5, tipos de commit top 5, primer/último commit, día y hora pico).
4. Calcula el resumen global, los 8 archivos más tocados (con nombre `repo/ruta`) y la racha más larga.
5. Arma diez premios con `awards` (omite `Racha` si la racha es de 1 día).

### 2.5. Salidas

- **Terminal**: `renderText(report, color)` imprime secciones con ANSI si hay TTY y `NO_COLOR` no está definido.
- **JSON**: `JSON.stringify(report, null, 2)` + salto de línea por stdout.
- **HTML**: `renderHtml(report)` arma el documento accesible con CSP, sprite/audio en data URIs y el script inline estático del gato; con `--html FILE` se escribe de forma atómica (temporal `.nombre.tmp-<pid>` + `renameSync`).
- **Servidor**: `serveHtml(html, port, "127.0.0.1")` responde 200 en `/` y `/index.html`, 404 en el resto.

Si se combinan `--html` y salida normal, primero se escribe el archivo, luego se imprime el resumen/JSON y por último el mensaje `Wrapped guardado en <ruta>`.

## 3. Modelo del reporte (`WrappedReport`)

Definido en `src/types.ts`. Claves reales del JSON:

| Clave | Tipo | Descripción |
|---|---|---|
| `year` | `number` | Año analizado |
| `generated_at` | `string` | ISO local con offset, generado al momento de correr el CLI |
| `totals` | `object` | `repos`, `commits`, `additions`, `deletions`, `authors`, `active_days` |
| `repos` | `RepoSummary[]` | Un elemento por repo con commits en el año |
| `top_files` | `CountItem[]` | Top 8 con `name` como `repo/ruta` y `count` |
| `languages` | `LineItem[]` | Top 5 por líneas agregadas |
| `commit_types` | `CountItem[]` | Top 5 tipos convencionales detectados |
| `authors` | `CountItem[]` | Top 3 autores globales |
| `busiest_day` | `{ date, commits }` | Día con más commits |
| `busiest_hour` | `{ hour, commits }` | Hora local con más commits |
| `longest_streak` | `{ start, end, days }` | Racha máxima de días consecutivos |
| `awards` | `Award[]` | Lista de premios con `title`, `value`, `detail` |

`RepoSummary` contiene: `name`, `path`, `commits`, `additions`, `deletions`, `authors`, `files`, `languages`, `commit_types`, `first`, `last`, `busiest_day`, `busiest_hour`.

## 4. Decisiones y convenciones

- **Un subproceso por repo**: `spawnSync` con `maxBuffer` de 256 MB y timeout de 180 s.
- **Empates deterministas**: ranking por cantidad descendente y clave ascendente; commits por timestamp y hash.
- **Lenguajes**: se acumulan líneas agregadas por extensión; extensiones desconocidas de hasta 4 caracteres se muestran en mayúsculas.
- **Archivo global**: se indexa por par `(repo, ruta)` para no mezclar homónimos entre repos.
- **Hora y día**: siempre en zona horaria del sistema que ejecuta el CLI.

## Referencias

- [`src/cli.ts`](../../src/cli.ts)
- [`src/git.ts`](../../src/git.ts)
- [`src/wrapped.ts`](../../src/wrapped.ts)
- [`src/types.ts`](../../src/types.ts)
- [Arquitectura general](overview.md)
- [Métricas por año](../features/metricas-por-ano.md)
- [Informe web](../features/informe-web.md)
- [Salida de terminal](../features/salida-terminal.md)
