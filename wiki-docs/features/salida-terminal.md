# Salida de terminal

Renderiza el reporte como texto con colores ANSI, barras proporcionales, el gato ASCII del proyecto y la atribución a Gato Rojo Lab.

## ¿Qué es y por qué está aquí?

Es la salida por defecto del CLI. Debe ser legible en una terminal estándar, respetar pipelines (sin ANSI cuando no hay TTY) y mostrar la información más útil del año sin requerir abrir el HTML. El gato ASCII es el mismo del proyecto CrossDocQ y lleva crédito en el README.

## Cómo funciona (flujo técnico)

```
WrappedReport + flag color
        │
        ▼
renderText(data, color)
  ├─ CAT_ART en rojo (código 91)
  ├─ banner: miau-local-year <año> + autoría Gato Rojo Lab
  ├─ totales: commits, repos, +líneas / -líneas, días activos, autores
  ├─ REPOS: barra de 24 caracteres + top lenguaje + top archivo + pico
  ├─ PREMIOS DEL AÑO: lista de premios con detalle
  ├─ ARCHIVOS MÁS TOCADOS: top 5
  └─ LENGUAJES POR LÍNEAS AGREGADAS: barra de hasta 18 caracteres + total
```

Reglas de color en `src/cli.ts`:

```ts
const color =
  !options.noColor &&
  !process.env.NO_COLOR &&
  Boolean(process.stdout.isTTY);
```

- Colores activos en TTY salvo `--no-color` o variable `NO_COLOR` no vacía.
- Al canalizar la salida (`| head`, `> archivo`) `isTTY` es falso y el texto sale sin secuencias ANSI.
- `paint(text, code, enabled)` aplica `\x1b[<code>m` y resetea con `\x1b[0m`; códigos usados: `1` negrita, `2` tenue, `91` rojo, `92` verde, `96` cian, `1;91` título.

## Archivos involucrados

| Archivo | Rol en esta funcionalidad |
|---|---|
| `src/text.ts` | `CAT_ART`, `paint`, `renderText` |
| `src/cli.ts` | Decisión de color, impresión por `process.stdout.write`, handler `EPIPE` |
| `test/miau-local-year.test.ts` | Test de render sin ANSI, con ANSI, autoría y gato |

## API / Interfaz pública

```ts
export const CAT_ART: string
export function renderText(data: WrappedReport, color = true): string
```

| Parámetro | Tipo | Requerido | Descripción |
|---|---|---|---|
| `data` | `WrappedReport` | Sí | Reporte completo |
| `color` | `boolean` | No (`true`) | Habilita códigos ANSI |

La función devuelve siempre un string terminado en `\n`, sin imprimir por su cuenta; el CLI lo escribe con `process.stdout.write`.

## Créditos del arte ASCII

El gato de la cabecera es obra de [Hayley Jane Wakenshaw (Flump)](https://www.asciiart.eu/art/8c5113000921d06a), de ASCII Art Archive. El crédito completo y el arte textual están en [`README.md`](../../README.md).

## Dependencias externas

- Ninguna. Solo strings Unicode (`█`, `░`, `═`, `▸`, `└─`) y códigos ANSI.

## Limitaciones y consideraciones

- El ancho es fijo (regla de 54 caracteres); no se adapta al tamaño de la terminal.
- Requiere una terminal UTF-8 para que las barras y el arte se vean correctamente.
- No hay flag para forzar colores cuando la salida no es TTY; solo `--no-color` y `NO_COLOR` para desactivarlos.
- Números grandes se formatean con puntos de miles mediante `fmt` (por ejemplo `25.844`).
- El arte se imprime siempre, incluso con `--no-color`; simplemente pierde el tinte rojo.

## Referencias

- [`src/text.ts`](../../src/text.ts)
- [`src/cli.ts`](../../src/cli.ts)
- [`test/miau-local-year.test.ts`](../../test/miau-local-year.test.ts)
- [`README.md`](../../README.md)
- [Arquitectura general](../architecture/overview.md)
- [Informe web](informe-web.md)
