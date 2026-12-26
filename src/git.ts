import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join, resolve } from "node:path";

import type { CommitRecord } from "./types.js";

const RECORD_SEP = "\x1e";
const FIELD_SEP = "\x1f";

export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function expandHome(raw: string): string {
  if (raw === "~") return homedir();
  if (raw.startsWith("~/") || raw.startsWith("~\\")) return join(homedir(), raw.slice(2));
  return raw;
}

function runGit(repo: string, args: string[]): string {
  const argv = ["-C", repo, ...args];
  if (argv.some((part) => /[\x00\r\n]/.test(part))) {
    throw new Error("Argumento con caracteres de control no permitido");
  }
  const result = spawnSync("git", argv, {
    encoding: "utf8",
    timeout: 180_000,
    maxBuffer: 256 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const stderr = (result.stderr ?? "").trim();
    throw new Error(stderr || "git log falló");
  }
  return result.stdout ?? "";
}

export function discoverRepos(paths: string[]): string[] {
  const repos: string[] = [];
  const seen = new Set<string>();
  const inputs = paths.length > 0 ? paths : ["."];
  for (const raw of inputs) {
    const path = resolve(expandHome(raw));
    if (!existsSync(path)) throw new Error(`Ruta inexistente: ${raw}`);
    let candidates: string[];
    if (existsSync(join(path, ".git"))) {
      candidates = [path];
    } else {
      let names: string[];
      try {
        names = readdirSync(path, { withFileTypes: true })
          .filter((entry) => entry.isDirectory())
          .map((entry) => entry.name);
      } catch {
        throw new Error(`No es un directorio: ${raw}`);
      }
      candidates = names
        .map((name) => join(path, name))
        .filter((candidate) => existsSync(join(candidate, ".git")))
        .sort();
    }
    for (const candidate of candidates) {
      const resolved = resolve(candidate);
      if (!seen.has(resolved)) {
        seen.add(resolved);
        repos.push(resolved);
      }
    }
  }
  return repos;
}

/**
 * Decodifica una ruta entrecomillada por git en la salida de `--numstat`.
 * git escapa comillas, barras invertidas y bytes no ASCII con notación octal.
 * @param raw Ruta tal como aparece en la salida de git.
 * @returns La ruta legible, o la ruta original si no estaba entrecomillada.
 * @example
 * unquoteGitPath('"an\\303\\241lisis/ALCANCE.md"') // 'análisis/ALCANCE.md'
 * unquoteGitPath('src/index.ts') // 'src/index.ts'
 */
function unquoteGitPath(raw: string): string {
  if (raw.length < 2 || !raw.startsWith('"') || !raw.endsWith('"')) return raw;
  const body = raw.slice(1, -1);
  const bytes: number[] = [];
  for (let index = 0; index < body.length; index += 1) {
    const char = body[index];
    if (char !== "\\") {
      bytes.push(...Buffer.from(char, "utf8"));
      continue;
    }
    const next = body[index + 1];
    if (next === undefined) {
      bytes.push(92);
      continue;
    }
    index += 1;
    if (next >= "0" && next <= "7") {
      let octal = next;
      while (octal.length < 3 && body[index + 1] >= "0" && body[index + 1] <= "7") {
        index += 1;
        octal += body[index];
      }
      bytes.push(Number.parseInt(octal, 8) & 0xff);
      continue;
    }
    const escapes: Record<string, number> = { a: 7, b: 8, f: 12, n: 10, r: 13, t: 9, v: 11, '"': 34, "\\": 92 };
    bytes.push(escapes[next] ?? next.charCodeAt(0));
  }
  return Buffer.from(bytes).toString("utf8");
}

function parseLog(output: string, repoName: string, year: number): CommitRecord[] {
  const commits: CommitRecord[] = [];
  for (const chunk of output.split(RECORD_SEP)) {
    if (!chunk.trim()) continue;
    const lines = chunk.split(/\r?\n/);
    const header = lines[0].split(FIELD_SEP);
    if (header.length < 4) continue;
    const commitHash = header[0];
    const rawTimestamp = header[1];
    const author = header[2];
    const subject = header.slice(3).join(FIELD_SEP);
    const timestamp = Number(rawTimestamp) * 1000;
    if (!Number.isFinite(timestamp)) continue;
    if (new Date(timestamp).getFullYear() !== year) continue;
    let additions = 0;
    let deletions = 0;
    const files: string[] = [];
    const fileAdds: Array<[string, number]> = [];
    for (const line of lines.slice(1)) {
      const parts = line.split("\t");
      if (parts.length < 3) continue;
      const added = parts[0];
      const deleted = parts[1];
      const path = unquoteGitPath(parts[2]);
      const binary = added === "-" || deleted === "-";
      const addN = binary ? 0 : Number.parseInt(added, 10) || 0;
      const delN = binary ? 0 : Number.parseInt(deleted, 10) || 0;
      additions += addN;
      deletions += delN;
      files.push(path);
      fileAdds.push([path, addN]);
    }
    commits.push({
      repo: repoName,
      hash: commitHash,
      author,
      timestamp,
      subject,
      additions,
      deletions,
      files,
      fileAdds,
    });
  }
  return commits;
}

export function collectCommits(repo: string, year: number): CommitRecord[] {
  const output = runGit(repo, [
    "log",
    `--since=${year}-01-01 00:00:00`,
    `--until=${year}-12-31 23:59:59`,
    "--pretty=format:%x1e%H%x1f%at%x1f%an%x1f%s",
    "--numstat",
    "--no-renames",
    "--no-color",
  ]);
  return parseLog(output, basename(repo), year);
}
