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

### El gato no suena al tocarlo

**Síntoma**: el gato se detiene, mira al frente y muestra la burbuja «miau», pero no se oye audio.

**Causa**: el navegador rechazó `audio.play()` (política de autoplay o salida de audio no disponible) o el dispositivo está silenciado; el script ignora el rechazo a propósito para no romper la interacción.

**Solución**:
1. Verificar el volumen del sistema y que la pestaña no esté silenciada.
2. Hacer click o tocar directamente sobre el gato (es un gesto de usuario; no hay reproducción automática).
3. Confirmar que el HTML generado contiene `data:audio/ogg;base64` (el audio va embebido).
4. Probar en un navegador con soporte OGG Vorbis.

**Verificación**: la consola del navegador no muestra errores y el maullido suena al tocar al gato.

**Referencias**: `src/cat-front.ts` (`CAT_SCRIPT`), `src/cat-sound.ts`, `src/html.ts`.

### El gato no camina

**Síntoma**: el gato aparece quieto en el borde inferior y no se mueve.

**Causa**: la preferencia del sistema o navegador `prefers-reduced-motion: reduce` está activa; el CSS desactiva las animaciones y lo deja fijo a la izquierda, pero sigue siendo interactivo.

**Solución**:
1. Es comportamiento esperado de accesibilidad.
2. Para verlo caminar, desactivar «reducir movimiento» en el sistema o probar en una ventana que no tenga `prefers-reduced-motion`.
3. Tocar al gato igualmente debe mostrar la burbuja y reproducir el maullido.

**Verificación**: con movimiento reducido desactivado, el gato recorre el borde inferior en un ciclo de 48 s.

**Referencias**: `src/html.ts` (`@media(prefers-reduced-motion:reduce)`), `src/cat-front.ts`.

### El servidor local responde 403 o 405

**Síntoma**: `--serve` devuelve 403 `Forbidden` o 405 `Method Not Allowed`.

**Causa**: el servidor solo acepta `GET`/`HEAD` y valida que la cabecera `Host` sea `127.0.0.1`, `localhost` o `[::1]` (con puerto opcional). Un `Host` externo recibe 403 y cualquier otro método recibe 405.

**Solución**:
1. Abrir `http://127.0.0.1:<puerto>` o `http://localhost:<puerto>`; no usar un dominio ni un proxy que reescriba `Host`.
2. Usar GET/HEAD; no hay endpoints de escritura.

**Verificación**: `curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8765/` devuelve 200 y `curl -X POST ...` devuelve 405.

**Referencias**: `src/server.ts` (`serveHtml`), `src/html.ts` (`CSP`).

## Referencias

- [`src/cli.ts`](../../src/cli.ts)
- [`src/git.ts`](../../src/git.ts)
- [`src/server.ts`](../../src/server.ts)
- [`src/wrapped.ts`](../../src/wrapped.ts)
- [`pnpm-workspace.yaml`](../../pnpm-workspace.yaml)
- [Distribución](platform.md)
- [Seguridad](../security/implementation.md)
