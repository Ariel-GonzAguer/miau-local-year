# Métricas y premios por año

Extrae el historial local de cada repo con un solo `git log` y lo convierte en estadísticas anuales, rankings y premios reproducibles.

## ¿Qué es y por qué está aquí?

El objetivo del proyecto es resumir "el año en commits" sin depender de servicios externos ni de APIs de Git. La implementación prioriza una sola pasada por repositorio (`git log --numstat`), parsing determinista con separadores de control y un contrato JSON estable. El filtro de año se aplica dos veces para que no se cuelen commits de diciembre del año vecino.

## Cómo funciona (flujo técnico)

```
discoverRepos(paths)
  └─▶ por cada repo: collectCommits(repo, year)
        └─▶ git log --since --until --pretty=%x1e... --numstat --no-renames
              └─▶ parseLog: header + numstat ──▶ CommitRecord[] (filtro de año local)
                    └─▶ buildWrapped(repoInputs, year)
                          ├─▶ summarize por repo
                          ├─▶ summarize global + top_files
                          ├─▶ longestStreak(días)
                          └─▶ awards(...) ──▶ WrappedReport
```

Pasos:

1. **Descubrimiento** (`discoverRepos`): rutas directas o hijos con `.git`, deduplicados.
2. **Extracción** (`collectCommits` → `parseLog`): `%H`, `%at`, `%an`, `%s` y `numstat`. Las líneas binarias (`-`) suman 0. `--no-renames` mantiene las rutas literales que reporta git.
3. **Filtro de año**: `new Date(timestamp).getFullYear() === year` en hora local.
4. **Resumen** (`summarize`): totales, autores top 3, archivos top 5, lenguajes top 5 por líneas agregadas, tipos de commit top 5, primer y último commit, día y hora pico.
5. **Racha** (`longestStreak`): ordena los días `YYYY-MM-DD` únicos y busca la secuencia consecutiva más larga usando números de día UTC.
6. **Premios** (`awards`): genera las entradas en el orden fijo: Repo estrella, Día épico, Hora pico, Racha (solo si `days > 1`), Archivo mimado, Lenguaje estrella, Tipo de commit favorito, Autor del año, Primer commit, Último commit.

Ejemplo real de la invocación a Git en `src/git.ts`:

```ts
const output = runGit(repo, [
  "log",
  `--since=${year}-01-01 00:00:00`,
  `--until=${year}-12-31 23:59:59`,
  "--pretty=format:%x1e%H%x1f%at%x1f%an%x1f%s",
  "--numstat",
  "--no-renames",
  "--no-color",
]);
```

## Archivos involucrados

| Archivo | Rol en esta funcionalidad |
|---|---|
| `src/git.ts` | `discoverRepos`, `runGit`, `parseLog`, `collectCommits` |
| `src/wrapped.ts` | `summarize`, `longestStreak`, `awards`, `buildWrapped`, mapeo de lenguajes y tipos |
| `src/types.ts` | `CommitRecord`, `WrappedReport`, `RepoSummary`, `Award`, rankings |
| `test/miau-local-year.test.ts` | Tests de agregación por año, racha, top files, tipos y premios |

## API / Interfaz pública

Firmas reales exportadas:

```ts
export function discoverRepos(paths: string[]): string[]
export function collectCommits(repo: string, year: number): CommitRecord[]
export function buildWrapped(
  repoInputs: Array<{ path: string; commits: CommitRecord[] }>,
  year: number,
): WrappedReport
export function longestStreak(days: Set<string>): LongestStreak
export function fmt(number: number): string
export function dayKey(commit: CommitRecord): string
export function hourOf(commit: CommitRecord): number
```

| Función/Parámetro | Tipo | Requerido | Descripción |
|---|---|---|---|
| `paths` | `string[]` | Sí (vacío = `["."]`) | Repos o directorios padre |
| `repo` | `string` | Sí | Ruta del repo con `.git` |
| `year` | `number` | Sí | Año a filtrar, 1970–2100 validado en el CLI |
| `repoInputs` | `Array<{ path, commits }>` | Sí | Commits ya extraídos por repo |
| Retorno de `buildWrapped` | `WrappedReport` | — | Reporte completo listo para render |

## Reglas de cómputo

- **Lenguajes**: mapa `EXT_LANG` en `src/wrapped.ts` (por ejemplo `py → Python`, `ts → TypeScript`, `service → systemd`). Extensiones desconocidas de hasta 4 caracteres se etiquetan en mayúsculas.
- **Tipos de commit**: regex `/^([A-Za-z]+)(?:\([^)]*\))?!?:\s/` sobre el subject; se normaliza a minúsculas. Los subjects que no matchean no suman a `commit_types`.
- **Rankings**: cantidad descendente y clave ascendente como desempate.
- **Top files**: cuenta apariciones de cada archivo por commit; el ranking global usa `repo/ruta` como clave.
- **Día/hora pico**: sobre todos los commits; desempate por fecha u hora ascendente.
- **Formato numérico**: `fmt` inserta puntos como separador de miles (`25.844`).

## Dependencias externas

- Binario `git` del sistema (sin librerías `simple-git` ni similares).
- Ninguna dependencia npm de runtime.

## Limitaciones y consideraciones

- Los commits merge se incluyen en el conteo de commits; su `numstat` suele estar vacío, por lo que no suman líneas.
- Los autores se agrupan por nombre exacto de git; no hay normalización de alias ni mapeo por email.
- La fecha y hora usan la zona horaria local de la máquina que ejecuta el CLI.
- `--no-renames` evita detección de renombres: una ruta movida puede aparecer como borrado + agregado.
- Si un repositorio no tiene commits, `git log` falla y el error se propaga al CLI.
- Repos sin commits en el año solicitado se omiten; si todos quedan vacíos, el CLI falla con código 2.

## Referencias

- [`src/git.ts`](../../src/git.ts)
- [`src/wrapped.ts`](../../src/wrapped.ts)
- [`src/types.ts`](../../src/types.ts)
- [`test/miau-local-year.test.ts`](../../test/miau-local-year.test.ts)
- [Flujo de datos](../architecture/data-flow.md)
- [Troubleshooting](../deployment/troubleshooting.md)
