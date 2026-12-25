#!/usr/bin/env node
import { mkdirSync, realpathSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

import { collectCommits, discoverRepos, expandHome } from "./git.js";
import { renderHtml } from "./html.js";
import { serveHtml } from "./server.js";
import { renderText } from "./text.js";
import { buildWrapped } from "./wrapped.js";

export const VERSION = "0.1.0";

interface CliOptions {
  paths: string[];
  year?: number;
  json: boolean;
  html?: string;
  serve: boolean;
  port: number;
  noColor: boolean;
  help: boolean;
  version: boolean;
}

class CliError extends Error {}

function requireValue(args: string[], index: number, flag: string): string {
  const value = args[index + 1];
  if (value === undefined) throw new CliError(`argumento ${flag}: se espera un valor`);
  return value;
}

function parseInteger(raw: string, flag: string): number {
  if (!/^-?\d+$/.test(raw)) throw new CliError(`argumento ${flag}: se espera un entero`);
  return Number.parseInt(raw, 10);
}

export function parseArgs(args: string[]): CliOptions {
  const options: CliOptions = {
    paths: [],
    json: false,
    serve: false,
    port: 8765,
    noColor: false,
    help: false,
    version: false,
  };
  let positionalOnly = false;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (positionalOnly) {
      options.paths.push(arg);
      continue;
    }
    if (arg === "--") {
      positionalOnly = true;
      continue;
    }
    if (arg === "--help" || arg === "-h") {
      options.help = true;
      continue;
    }
    if (arg === "--version") {
      options.version = true;
      continue;
    }
    if (arg === "--json") {
      options.json = true;
      continue;
    }
    if (arg === "--serve") {
      options.serve = true;
      continue;
    }
    if (arg === "--no-color") {
      options.noColor = true;
      continue;
    }
    if (arg === "--year") {
      options.year = parseInteger(requireValue(args, index, "--year"), "--year");
      index += 1;
      continue;
    }
    if (arg.startsWith("--year=")) {
      options.year = parseInteger(arg.slice("--year=".length), "--year");
      continue;
    }
    if (arg === "--port") {
      options.port = parseInteger(requireValue(args, index, "--port"), "--port");
      index += 1;
      continue;
    }
    if (arg.startsWith("--port=")) {
      options.port = parseInteger(arg.slice("--port=".length), "--port");
      continue;
    }
    if (arg === "--html") {
      options.html = requireValue(args, index, "--html");
      index += 1;
      continue;
    }
    if (arg.startsWith("--html=")) {
      options.html = arg.slice("--html=".length);
      continue;
    }
    if (arg.startsWith("-")) {
      throw new CliError(`argumento no reconocido: ${arg}`);
    }
    options.paths.push(arg);
  }
  return options;
}

const HELP = `usage: miau-local-year [-h] [--year YEAR] [--json] [--html FILE] [--serve]
                       [--port PORT] [--no-color] [--version]
                       [paths ...]

Recap tipo Spotify Wrapped del trabajo Git del año, en terminal y web.

positional arguments:
  paths        Repos o directorios con repos (por defecto: directorio actual)

options:
  -h, --help    show this help message and exit
  --year YEAR   Año a resumir (por defecto: año actual)
  --json        Imprimir el informe como JSON
  --html FILE   Guardar un HTML autocontenido
  --serve       Servir el HTML en 127.0.0.1
  --port PORT   Puerto para --serve (por defecto: 8765)
  --no-color    Desactivar colores en la terminal
  --version     show program's version number and exit
`;

function atomicWriteText(path: string, content: string): void {
  const expanded = expandHome(path);
  mkdirSync(dirname(expanded), { recursive: true });
  const temp = join(dirname(expanded), `.${basename(expanded)}.tmp-${process.pid}`);
  try {
    writeFileSync(temp, content, "utf-8");
    renameSync(temp, expanded);
  } finally {
    try {
      unlinkSync(temp);
    } catch {
      void 0;
    }
  }
}

function localYear(): number {
  return new Date().getFullYear();
}

export function main(argv: string[]): number {
  try {
    const options = parseArgs(argv);
    if (options.help) {
      process.stdout.write(HELP);
      return 0;
    }
    if (options.version) {
      process.stdout.write(`miau-local-year ${VERSION}\n`);
      return 0;
    }
    const year = options.year ?? localYear();
    if (year < 1970 || year > 2100) {
      throw new Error("--year debe estar entre 1970 y 2100");
    }
    if (options.serve && (options.port < 1024 || options.port > 65535)) {
      throw new Error("--port debe estar entre 1024 y 65535");
    }
    const repos = discoverRepos(options.paths);
    const repoInputs = repos.map((repo) => ({ path: repo, commits: collectCommits(repo, year) }));
    const data = buildWrapped(repoInputs, year);
    const htmlContent = renderHtml(data);
    if (options.html) {
      atomicWriteText(options.html, htmlContent);
    }
    if (options.json) {
      process.stdout.write(JSON.stringify(data, null, 2) + "\n");
    } else {
      const color =
        !options.noColor &&
        !process.env.NO_COLOR &&
        Boolean(process.stdout.isTTY);
      process.stdout.write(renderText(data, color));
    }
    if (options.html) {
      process.stdout.write(`Wrapped guardado en ${expandHome(options.html)}\n`);
    }
    if (options.serve) {
      serveHtml(htmlContent, options.port);
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`miau-local-year: ${message}\n`);
    return 2;
  }
}

const entry = process.argv[1] ?? "";
let isMain = false;
if (entry) {
  try {
    isMain = import.meta.url === pathToFileURL(realpathSync(entry)).href;
  } catch {
    isMain = false;
  }
}
if (isMain) {
  process.stdout.on("error", (error: NodeJS.ErrnoException) => {
    if (error.code === "EPIPE") process.exit(0);
    throw error;
  });
  const code = main(process.argv.slice(2));
  if (code !== 0) process.exitCode = code;
}
