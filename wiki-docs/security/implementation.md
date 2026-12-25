# Seguridad y modelo de ejecución

`miau-local-year` es una herramienta local de solo lectura: no envía datos a la red, no lee credenciales y su HTML autocontenido usa CSP estricta y escapado de todo dato dinámico.

## 1. Resumen

La superficie se reduce a cuatro controles: invocación de Git con array de argumentos sin shell y rechazo de caracteres de control; HTML con escapado de todo valor dinámico y CSP sin orígenes externos; servidor HTTP limitado a loopback con validación de método, `Host` y ruta; y escritura atómica de archivos. El único JavaScript del HTML es un script inline estático que nunca interpola datos del reporte.

## 2. Componentes / Archivos

| Mecanismo | Ubicación | Qué protege |
|---|---|---|
| `runGit` con `spawnSync("git", argv)` | `src/git.ts` | Sin shell; rechaza `\x00`, `\r` y `\n`; timeout 180 s; `maxBuffer` 256 MB |
| `discoverRepos` | `src/git.ts` | Resuelve rutas, verifica existencia y solo lee directorios |
| `esc` | `src/html.ts` | Escapa `&`, `<`, `>`, `"` y `'` en todo valor dinámico |
| `CSP` | `src/html.ts` | Política única compartida entre `<meta>` y cabecera del servidor |
| `CAT_SCRIPT` | `src/cat-front.ts` | Script inline estático; no construye HTML ni interpola datos |
| `MEOW_SOUND` / `CAT_SPRITE` | `src/cat-sound.ts`, `src/cat-sprite.ts` | Data URIs estáticos embebidos; sin solicitudes de red |
| `serveHtml` | `src/server.ts` | Escucha en `127.0.0.1`; solo `GET`/`HEAD`; `Host` loopback; rutas `/` y `/index.html`; cabeceras defensivas |
| `atomicWriteText` | `src/cli.ts` | Temporal con PID + `renameSync`; evita archivos parciales |
| Validación de rango | `src/cli.ts` | Año 1970–2100; puerto 1024–65535 con `--serve` |
| Flags de `git log` | `src/git.ts` | Solo lectura (`--numstat --no-renames --no-color`) |

## 3. Relación con otros dominios

```
┌──────────────────┐  argumentos validados  ┌────────────────────┐
│ cli.ts           │───────────────────────▶│ git.ts             │
│ parseArgs/main   │                        │ spawnSync sin shell│
└────────┬─────────┘                        └────────────────────┘
         │ WrappedReport
         ▼
┌──────────────────────────────┐
│ html.ts renderHtml           │
│ esc() + CSP + data URIs      │
│ + CAT_SCRIPT estático        │
└────────┬─────────────────────┘
         │ HTML
         ├─────────────────────────────┐
         ▼                             ▼
┌──────────────────┐        ┌──────────────────────────────┐
│ cli.ts           │        │ server.ts                    │
│ atomicWriteText  │        │ 127.0.0.1 · GET/HEAD · Host  │
│ --html           │        │ CSP + nosniff + no-referrer  │
└──────────────────┘        └──────────────────────────────┘
```

No existe autenticación, base de datos, sesiones ni CORS porque el único servidor es estático y local. La CSP y la ausencia de recursos externos cumplen la función de contención del HTML.

## 4. Decisiones y convenciones

| Regla | Condición | Qué permite / qué deniega |
|---|---|---|
| Sin shell | Toda invocación a Git | `spawnSync` con binario `git` y lista de argumentos; deniega metacaracteres de shell |
| Caracteres de control | En cualquier argumento de `runGit` | Rechaza `\x00`, `\r`, `\n` con error |
| Solo lectura | Comandos Git usados | Únicamente `git log`; deniega checkout, fetch, push, config |
| Sin red saliente | Código completo | No hay `fetch` ni clientes HTTP hacia afuera |
| Escapado HTML | Todo valor dinámico | `esc()` antes de insertar en la plantilla |
| Script estático | `CAT_SCRIPT` | Solo manipula clases, `textContent`, `classList` y audio; no usa `innerHTML`, `eval` ni datos del reporte |
| CSP | HTML y respuestas HTTP | `default-src 'none'`; solo `data:` para imagen/audio e inline para estilo/script; `base-uri`/`form-action` cerrados |
| Loopback | `serveHtml` | Escucha en `127.0.0.1`; no hay opción CLI para cambiar el host |
| Host header | Petición HTTP | Solo `127.0.0.1`, `localhost` o `[::1]` (con puerto opcional); otro `Host` recibe 403 |
| Métodos HTTP | Petición HTTP | `GET` y `HEAD`; cualquier otro recibe 405 con `Allow: GET, HEAD` |
| Rutas permitidas | Petición HTTP | 200 en `/` y `/index.html`; 404 en el resto |
| Cabeceras defensivas | Respuestas HTTP | `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, `Permissions-Policy: camera=(), microphone=(), geolocation=()` |
| Escritura atómica | `--html FILE` | Temporal en el mismo directorio y `renameSync`; limpia el temporal en `finally` |

El test `renderText y renderHtml escapan y respetan el formato` verifica que `<b>hola</b>` se convierta en `&lt;b&gt;hola&lt;/b&gt;` y no aparezca sin escapar. El test también verifica la CSP embebida, el audio como data URI, el botón accesible y la ausencia de `src="http`.

### Flujo de una petición HTTP local

```
cliente local
   │ HTTP request
   ▼
serveHtml (127.0.0.1:puerto)
   │
   ├─ método distinto de GET/HEAD ──▶ 405
   ├─ Host no loopback ──────────────▶ 403
   ├─ / o /index.html (ignora query) ─▶ 200 text/html
   │                                   CSP + nosniff + no-referrer
   │                                   X-Frame-Options + Permissions-Policy
   │                                   Cache-Control: no-store
   └─ cualquier otra ruta ───────────▶ 404 text/plain
```

## 5. Revisión de seguridad realizada

Verificaciones ejecutadas sobre el build final:

| Prueba | Resultado |
|---|---|
| `curl -D - http://127.0.0.1:8796/` | 200 con CSP, `nosniff`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, `Cache-Control: no-store` |
| `curl -I` | 200 sin cuerpo |
| `curl -X POST` | 405 con `Allow: GET, HEAD` |
| `curl -H 'Host: evil.example'` | 403 |
| `curl /nope` | 404 |
| Grep de `eval`, `new Function`, `innerHTML`, `outerHTML`, `document.write`, `fetch`, `exec`, `shell: true` | Sin coincidencias peligrosas; solo `TYPE_RE.exec(subject)` (regex) |
| Grep de llamadas a procesos y red | Solo `spawnSync("git", argv)` y `createServer`/`listen` en loopback |
| URLs en el HTML | Solo enlaces estáticos de crédito (`gatorojolab.com`, Wikimedia Commons, CC, ASCII Art Archive); ningún recurso cargado desde red |
| Tests | Escapado HTML, CSP, audio embebido y ausencia de `src="http"` verificados en `pnpm test` |

Riesgos residuales aceptados:

- CSP con `'unsafe-inline'` en `style-src` y `script-src` es necesario para un archivo único autocontenido; el único script es estático y no maneja datos del reporte.
- El servidor local no tiene autenticación ni TLS; la mitigación es loopback + validación de `Host` + cabeceras sin caché. No debe exponerse por proxy inverso.
- El escapado cubre el contexto HTML; la terminal imprime texto crudo de Git y un subject con secuencias de escape puede afectar la visualización local.

## 6. Problemas comunes

- **Exponer el servidor**: nunca publicar el puerto en una interfaz externa ni levantar un proxy hacia él.
- **Solicitudes con Host externo**: el servidor responde 403; usar `127.0.0.1` o `localhost`.
- **Métodos distintos de GET/HEAD**: el servidor responde 405; no hay endpoints de API.
- **Datos de repo maliciosos**: se escapan en HTML; en la terminal se imprimen como texto.
- **Archivos de salida**: `--html` crea directorios padre; se recomienda una ruta de usuario controlada.
- **Variables de entorno**: solo `NO_COLOR` se consulta; no hay lectura de tokens ni configuración de Git.

## Referencias

- [`src/git.ts`](../../src/git.ts)
- [`src/html.ts`](../../src/html.ts)
- [`src/cat-front.ts`](../../src/cat-front.ts)
- [`src/server.ts`](../../src/server.ts)
- [`src/cli.ts`](../../src/cli.ts)
- [`test/miau-local-year.test.ts`](../../test/miau-local-year.test.ts)
- [Informe web](../features/informe-web.md)
- [Troubleshooting](../deployment/troubleshooting.md)
