# Informe web autocontenido

Genera una página HTML única con estilos embebidos, sin JavaScript ni recursos externos, y permite servirla localmente en `127.0.0.1`.

## ¿Qué es y por qué está aquí?

El recap se comparte como un archivo o se muestra desde una URL local. Para que funcione offline y sea portable, el HTML incluye todo el CSS inline, no carga fuentes ni CDN y escapa todo dato proveniente de los repos. `--html` guarda el archivo de forma atómica y `--serve` levanta un servidor HTTP mínimo solo en loopback.

## Cómo funciona (flujo técnico)

```
WrappedReport
   │
   ▼
renderHtml(data) ──▶ string HTML autocontenido (HTML_STYLE + tarjetas escapadas)
   │
   ├─ --html FILE ──▶ atomicWriteText: mkdir + writeFileSync(.tmp-pid) + renameSync
   │
   └─ --serve [--port] ──▶ serveHtml(content, port, "127.0.0.1")
                             ├─ GET / o /index.html ──▶ 200 text/html (no-store)
                             └─ otra ruta ──▶ 404 text/plain
```

`renderHtml` arma las secciones: hero con autoría de Gato Rojo Lab, totales, premios, tarjetas de repos con barra proporcional, top archivos, lenguajes, tipos de commit y footer con fecha de generación.

`atomicWriteText` en `src/cli.ts` escribe primero en `.${basename}.tmp-${pid}` dentro del directorio destino, hace `renameSync` al destino final y limpia el temporal en `finally` si algo falló.

El servidor de `src/server.ts` usa `node:http`:

- Responde 200 con `Content-Type: text/html; charset=utf-8`, `Content-Length` y `Cache-Control: no-store` en `/` y `/index.html` (también query strings, porque corta en `?`).
- Responde 404 con texto plano en cualquier otra ruta.
- No registra logs de acceso.
- Escucha siempre en `127.0.0.1` por defecto y no acepta bind público desde el CLI.

## Archivos involucrados

| Archivo | Rol en esta funcionalidad |
|---|---|
| `src/html.ts` | `esc`, `HTML_STYLE`, `renderHtml` |
| `src/cli.ts` | `atomicWriteText`, opciones `--html`, `--serve`, `--port` |
| `src/server.ts` | `serveHtml` con `node:http` |
| `test/miau-local-year.test.ts` | Test de render HTML, escapado y escritura `--html` |

## API / Interfaz pública

```ts
export function renderHtml(data: WrappedReport): string
export function serveHtml(content: string, port: number, host = "127.0.0.1"): void
```

| Parámetro / Opción | Tipo | Requerido | Descripción |
|---|---|---|---|
| `data` | `WrappedReport` | Sí | Reporte generado por `buildWrapped` |
| `content` | `string` | Sí | HTML ya renderizado |
| `port` | `number` | Sí | Puerto 1024–65535 validado por el CLI |
| `host` | `string` | No (`127.0.0.1`) | Interfaz de escucha; el CLI no lo expone |
| `--html FILE` | ruta | No | Guarda HTML; crea directorios padre |
| `--serve` | flag | No | Sirve el HTML en memoria hasta Ctrl+C |

## Diseño de la página

- **CSS inline** en `HTML_STYLE`: tema oscuro, gradiente de fondo, grilla responsive con `auto-fit`, media query para móvil y estilo de impresión (`@media print`).
- **Sin JavaScript**: no hay interactividad ni llamadas a red; las barras son `div` con `style="width:N%"`.
- **Accesibilidad básica**: `lang="es"`, `meta viewport`, jerarquía de encabezados, contraste alto y autores declarados con `<meta name="author">` y `<link rel="author">`.
- **Atribución**: enlace a `https://gatorojolab.com` en hero y footer.

## Dependencias externas

- Módulos nativos `node:fs`, `node:path` y `node:http`.
- Ninguna librería de plantillas, CSS o servidor.

## Limitaciones y consideraciones

- El HTML es una foto del momento de ejecución; no se actualiza solo.
- El servidor sirve el HTML ya generado en memoria; no relee archivos ni regenera el reporte.
- El servidor no tiene autenticación ni TLS: es exclusivamente para uso local en loopback.
- El escapado cubre `&`, `<`, `>`, `"` y `'`; cualquier campo proveniente de git se trata como texto plano.
- Un error de `listen` (por ejemplo puerto ocupado) se informa por stderr y marca código de salida 2.
- `--serve` no escribe archivo salvo que se combine con `--html`.

## Referencias

- [`src/html.ts`](../../src/html.ts)
- [`src/server.ts`](../../src/server.ts)
- [`src/cli.ts`](../../src/cli.ts)
- [`test/miau-local-year.test.ts`](../../test/miau-local-year.test.ts)
- [Seguridad](../security/implementation.md)
- [Flujo de datos](../architecture/data-flow.md)
- [Troubleshooting](../deployment/troubleshooting.md)
