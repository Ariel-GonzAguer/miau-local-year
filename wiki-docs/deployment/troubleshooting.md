# Troubleshooting

Errores y límites documentados a partir de los mensajes reales del código y del comportamiento verificado del CLI.

### Ruta inexistente

**Síntoma**: el CLI imprime `miau-local-year: Ruta inexistente: <ruta>` y termina con código 2.

**Causa**: la ruta pasada como argumento no existe o el `~` no corresponde a un directorio existente del usuario.

**Solución**:
1. Verificar la ruta con `ls -la <ruta>`.
2. Si la ruta es relativa, ejecutar desde el directorio correcto o pasarla absoluta.
3. Reintentar con la ruta corregida.

**Verificación**: el comando avanza al descubrimiento de repositorios y no muestra el error.

**Referencias**: `src/git.ts` (`discoverRepos`), `src/cli.ts`.

### No es un directorio

**Síntoma**: `miau-local-year: No es un directorio: <ruta>` con código 2.

**Causa**: se pasó un archivo o un directorio ilegible; `readdirSync` falla al intentar listar hijos.

**Solución**:
1. Confirmar que la ruta es un directorio con `test -d <ruta> && echo ok`.
2. Quitar el archivo de los argumentos o corregir la ruta.

**Verificación**: el CLI descubre repos o devuelve `No hay commits en <año>` si el directorio no contiene repos.

**Referencias**: `src/git.ts` (`discoverRepos`).

### No hay commits en el año

**Síntoma**: `miau-local-year: No hay commits en <año> en los repositorios indicados` con código 2.

**Causa**: ningún repo encontrado tiene commits cuya fecha local caiga en el año solicitado (o no se encontró ningún repo hijo con `.git`).

**Solución**:
1. Confirmar que se pasó un repo o su directorio padre correcto.
2. Listar commits del año con `git -C <repo> log --since=<año>-01-01 --until=<año>-12-31 --oneline`.
3. Verificar la zona horaria local de la máquina que ejecuta el CLI.

**Verificación**: el comando anterior muestra al menos un commit y `miau-local-year` genera el reporte.

**Referencias**: `src/wrapped.ts` (`buildWrapped`).

### Año fuera de rango

**Síntoma**: `miau-local-year: --year debe estar entre 1970 y 2100` con código 2.

**Causa**: validación explícita de rango en `main`.

**Solución**:
1. Usar un año entre 1970 y 2100.
2. Omitir `--year` para usar el año local actual.

**Verificación**: el CLI continúa y arma el reporte del año elegido.

**Referencias**: `src/cli.ts` (`main`).

### Puerto fuera de rango o puerto ocupado

**Síntoma**: `miau-local-year: --port debe estar entre 1024 y 65535` o un error `EADDRINUSE` en stderr al usar `--serve`.

**Causa**: la validación de rango aplica solo con `--serve`; el segundo caso surge si otro proceso usa el puerto.

**Solución**:
1. Elegir un puerto libre entre 1024 y 65535 con `--port <N>`.
2. Revisar el puerto con `ss -ltnp | grep <N>`.
3. Volver a ejecutar `--serve --port <N>`.

**Verificación**: el CLI imprime `Wrapped servido en http://127.0.0.1:<N> (Ctrl+C para detener)` y `curl` responde 200.

**Referencias**: `src/cli.ts` (`main`), `src/server.ts` (`serveHtml`).

### Caracteres de control en argumentos

**Síntoma**: `miau-local-year: Argumento con caracteres de control no permitido`.

**Causa**: una ruta o argumento contiene `\x00`, `\r` o `\n`, rechazados por `runGit` antes de ejecutar `git`.

**Solución**:
1. Revisar la ruta pasada por comillas o variables mal expandidas.
2. Pasarla como argumento único sin saltos de línea ni caracteres nulos.

**Verificación**: el comando vuelve a ejecutarse sin el error.

**Referencias**: `src/git.ts` (`runGit`).

### git log falla

**Síntoma**: stderr de Git seguido de código 2; por ejemplo un repositorio recién inicializado sin commits.

**Causa**: `runGit` propaga el stderr cuando `spawnSync` devuelve estado distinto de 0. También ocurre si `git` no está en PATH (error de spawn).

**Solución**:
1. Verificar que Git está instalado: `git --version`.
2. Si el repo no tiene commits, crear uno o excluirlo de la búsqueda.
3. Revisar el error concreto de Git mostrado por el CLI.

**Verificación**: `git -C <repo> log -1` funciona y el CLI ya no se detiene en ese repo.

**Referencias**: `src/git.ts` (`runGit`, `collectCommits`).

### Terminal sin colores

**Síntoma**: la salida no tiene secuencias ANSI.

**Causa**: alguna de las tres condiciones de `main`: `--no-color`, variable `NO_COLOR` definida y no vacía, o `process.stdout.isTTY` falso (salida redirigida o pipe).

**Solución**:
1. Ejecutar en una terminal interactiva sin `NO_COLOR`.
2. Quitar `--no-color` si estaba presente.
3. No canalizar la salida si se quieren colores (no existe flag para forzarlos).

**Verificación**: en terminal interactiva aparecen códigos como `\x1b[91m`.

**Referencias**: `src/cli.ts` (`main`), `src/text.ts` (`paint`).

### EPIPE al canalizar

**Síntoma**: al usar `miau-local-year ... | head` el proceso podría recibir `EPIPE`.

**Causa**: el consumidor cierra el pipe antes de que el CLI termine de escribir.

**Solución**:
1. El entrypoint ya captura `EPIPE` en `process.stdout` y termina con código 0.
2. Si se integra `main` desde otro script, manejar el cierre del stream.

**Verificación**: `node dist/cli.js ~/repo --no-color | head -3` no muestra stack trace.

**Referencias**: `src/cli.ts` (entrypoint).

### Build de esbuild bloqueado por pnpm

**Síntoma**: `pnpm install` falla con `ERR_PNPM_IGNORED_BUILDS` y menciona `esbuild`.

**Causa**: pnpm 12 bloquea scripts de instalación no aprobados.

**Solución**:
1. Confirmar que `pnpm-workspace.yaml` contiene `allowBuilds: esbuild: true`.
2. Si falta, ejecutar `pnpm approve-builds --all --yes`.
3. Volver a correr `pnpm install`.

**Verificación**: `pnpm install` termina con `Done` y `pnpm test` pasa.

**Referencias**: `pnpm-workspace.yaml`, `package.json`.

## Referencias

- [`src/cli.ts`](../../src/cli.ts)
- [`src/git.ts`](../../src/git.ts)
- [`src/server.ts`](../../src/server.ts)
- [`src/wrapped.ts`](../../src/wrapped.ts)
- [`pnpm-workspace.yaml`](../../pnpm-workspace.yaml)
- [Distribución](platform.md)
- [Seguridad](../security/implementation.md)
