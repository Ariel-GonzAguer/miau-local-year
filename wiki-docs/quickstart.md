# Inicio rápido

Mapa de la wiki de `miau-local-year` y pasos mínimos para ejecutar, compilar y testear el proyecto.

## 1. Mapa de la wiki

| Dominio | Documento | Qué cubre |
|---|---|---|
| Meta | [`_plan.md`](_plan.md) | Alcance, estructura y dominios omitidos |
| Arquitectura | [`architecture/overview.md`](architecture/overview.md) | Módulos, capas y decisiones de diseño |
| Arquitectura | [`architecture/data-flow.md`](architecture/data-flow.md) | Flujo de datos y modelo `WrappedReport` |
| Features | [`features/metricas-por-ano.md`](features/metricas-por-ano.md) | `git log`, filtro de año, métricas y premios |
| Features | [`features/informe-web.md`](features/informe-web.md) | HTML autocontenido y servidor loopback |
| Features | [`features/salida-terminal.md`](features/salida-terminal.md) | Render ANSI y gato ASCII |
| Seguridad | [`security/implementation.md`](security/implementation.md) | Solo lectura, escapado, loopback y escritura atómica |
| Distribución | [`deployment/platform.md`](deployment/platform.md) | Paquete, build, instalación y metadatos |
| Distribución | [`deployment/troubleshooting.md`](deployment/troubleshooting.md) | Errores y límites operativos |
| Desarrollo | [`development/testing.md`](development/testing.md) | Tests `node:test` y fixture git |
| Desarrollo | [`development/workflow.md`](development/workflow.md) | Comandos pnpm y flujo de trabajo |

## 2. Inicio rápido

Requisitos: Node.js >= 20, pnpm 12 y `git` en el PATH.

```bash
git clone https://github.com/Ariel-GonzAguer/miau-local-year.git
cd miau-local-year
pnpm install
pnpm dev -- ~/repos
```

Alternativa tras compilar:

```bash
pnpm build
node dist/cli.js ~/repos
```

Instalación como comando global:

```bash
pnpm link --global
miau-local-year ~/repos
```

## 3. Stack resumido

| Pieza | Elección | Evidencia |
|---|---|---|
| Runtime | Node.js >= 20, ESM | `package.json` (`engines`, `type: module`) |
| Lenguaje | TypeScript 5.9 estricto | `tsconfig.json` (`strict: true`, `module: NodeNext`) |
| Package manager | pnpm 12.23.0 | `package.json` (`packageManager`) |
| Build | `tsc -p tsconfig.json` → `dist/` | `package.json` |
| Ejecución en desarrollo | `tsx src/cli.ts` | `package.json` |
| Tests | `node:test` vía `tsx` | `test/miau-local-year.test.ts` |
| Runtime dependencies | Ninguna | `package.json` sin `dependencies` |
| Dependencia externa del sistema | `git` | `src/git.ts` |

## 4. Funcionalidades destacadas

- [Métricas y premios por año](features/metricas-por-ano.md): parsing de `git log --numstat`, estadísticas, rachas y diez premios.
- [Informe web autocontenido](features/informe-web.md): HTML sin recursos externos, accesibilidad, gato interactivo con sonido, CSP, escritura atómica y servidor `127.0.0.1`.
- [Salida de terminal](features/salida-terminal.md): colores ANSI condicionados por TTY/`NO_COLOR`, barras y arte ASCII con crédito.

## 5. CI/CD

El repositorio no tiene workflows de GitHub Actions ni otro pipeline de CI. La validación local es `pnpm test`, que compila con `tsc` y ejecuta la suite antes de terminar. Detalle en [testing](development/testing.md).

## 6. Próximos pasos para devs nuevos

1. Leer [arquitectura general](architecture/overview.md) y [flujo de datos](architecture/data-flow.md).
2. Ejecutar `pnpm install && pnpm test`.
3. Probar contra un repo local: `pnpm dev -- ~/tu-repo --year 2026 --no-color`.
4. Revisar [testing](development/testing.md) y [workflow](development/workflow.md) antes de modificar comportamiento o agregar tests.
5. Si trabajás con un agente de IA, pedirle que lea [`AGENTS.md`](../AGENTS.md).

## Referencias

- [`README.md`](../README.md)
- [`package.json`](../package.json)
- [`tsconfig.json`](../tsconfig.json)
- [`pnpm-workspace.yaml`](../pnpm-workspace.yaml)
