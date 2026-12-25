# Seguridad y modelo de ejecución

`miau-local-year` es una herramienta local de solo lectura: no envía datos a la red, no lee credenciales y acota la superficie del servidor opcional a loopback.

## 1. Resumen

La ejecución se apoya en cuatro controles: argumentos de Git pasados como array a `spawnSync` sin shell, validación de caracteres de control, escapado de todo texto dinámico en el HTML y un servidor HTTP limitado a `127.0.0.1`. La escritura de archivos es atómica. No hay lectura de variables de entorno con secretos ni clientes HTTP salientes.

## 2. Componentes / Archivos

| Mecanismo | Ubicación | Qué protege |
|---|---|---|
| `runGit` con `spawnSync("git", argv)` | `src/git.ts` | Evita inyección de shell; rechaza `\x00`, `\r` y `\n` en argumentos; timeout 180 s; `maxBuffer` 256 MB |
| `discoverRepos` | `src/git.ts` | Resuelve rutas, verifica existencia y solo acepta directorios |
| `esc` | `src/html.ts` | Escapa `&`, `<`, `>`, `"` y `'` en nombres de repo, autores, subjects, rutas y lenguajes |
| `serveHtml` | `src/server.ts` | Escucha en `127.0.0.1`; solo sirve `/`, `/index.html`; 404 para el resto; sin logs de acceso |
| `atomicWriteText` | `src/cli.ts` | Escribe archivo temporal con PID y renombra; evita archivos parciales |
| Validación de rango | `src/cli.ts` | Año 1970–2100; puerto 1024–65535 con `--serve` |
| Flags de `git log` | `src/git.ts` | Solo lectura con `--numstat --no-renames --no-color`; sin hooks ni escritura |

## 3. Relación con otros dominios

```
┌──────────────┐   argumentos validados   ┌────────────────────┐
│ cli.ts       │─────────────────────────▶│ git.ts             │
│ parseArgs    │                          │ spawnSync sin shell│
└──────┬───────┘                          └────────────────────┘
       │ WrappedReport
       ├──────────────────────┬─────────────────────────┐
       ▼                      ▼                         ▼
┌──────────────┐     ┌────────────────┐       ┌──────────────────┐
│ html.ts      │     │ cli.ts         │       │ server.ts        │
│ esc()        │     │ atomicWriteText│       │ 127.0.0.1, 404   │
└──────────────┘     └────────────────┘       └──────────────────┘
```

No existe autenticación, base de datos, sesiones, CORS ni cabeceras CSP porque el único servidor es estático y local: no ejecuta JavaScript y no carga recursos de terceros.

## 4. Decisiones y convenciones

| Regla | Condición | Qué permite / qué deniega |
|---|---|---|
| Sin shell | Toda invocación a Git | `spawnSync` con binario `git` y lista de argumentos; deniega metacaracteres de shell |
| Caracteres de control | En cualquier argumento de `runGit` | Rechaza `\x00`, `\r`, `\n` con error |
| Solo lectura | Comandos Git usados | Únicamente `git log`; deniega checkout, fetch, push, config |
| Sin red saliente | Código completo | No hay `fetch`, `http.request` hacia afuera ni dependencias de red |
| Loopback | `serveHtml` | Escucha en `127.0.0.1`; no hay opción CLI para cambiar el host |
| Rutas permitidas del servidor | Peticiones HTTP | 200 en `/` y `/index.html`; 404 en cualquier otra ruta |
| Escapado HTML | Todo valor dinámico | Sustituye entidades HTML antes de insertar en la plantilla |
| Escritura atómica | `--html FILE` | Temporal en el mismo directorio y `renameSync`; limpia el temporal en `finally` |

El escape de HTML es la defensa contra subjects o nombres de archivo con etiquetas: el test `renderText y renderHtml escapan y respetan el formato` verifica que `<b>hola</b>` se convierta en `&lt;b&gt;hola&lt;/b&gt;` y no aparezca sin escapar.

### Flujo de una petición HTTP local

```
cliente local
   │ HTTP GET
   ▼
serveHtml (127.0.0.1:puerto)
   │
   ├─ path / o /index.html (ignora query) ──▶ 200 text/html
   │                                           Cache-Control: no-store
   │                                           Content-Length exacto
   └─ cualquier otra ruta ─────────────────▶ 404 text/plain
```

## 5. Problemas comunes

- **Exponer el servidor**: `serveHtml` no tiene autenticación; nunca debe publicarse el puerto en una interfaz externa.
- **Datos de repo maliciosos**: se escapan en HTML, pero la terminal imprime texto crudo; un subject con secuencias de escape puede afectar la visualización local.
- **Archivos de salida**: `--html` crea directorios padre automáticamente; se recomienda una ruta de usuario controlada.
- **Variables de entorno**: solo `NO_COLOR` se consulta; no hay lectura de tokens, claves ni configuración de Git.

## Referencias

- [`src/git.ts`](../../src/git.ts)
- [`src/html.ts`](../../src/html.ts)
- [`src/server.ts`](../../src/server.ts)
- [`src/cli.ts`](../../src/cli.ts)
- [Informe web](../features/informe-web.md)
- [Troubleshooting](../deployment/troubleshooting.md)
