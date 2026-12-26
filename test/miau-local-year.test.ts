import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

import { collectCommits, discoverRepos } from "../src/git.js";
import { renderHtml } from "../src/html.js";
import { renderText } from "../src/text.js";
import { buildWrapped } from "../src/wrapped.js";
import type { WrappedReport } from "../src/types.js";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function runGit(repo: string, args: string[], date?: string, author = "Ada"): void {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    GIT_AUTHOR_NAME: author,
    GIT_AUTHOR_EMAIL: `${author.toLowerCase()}@example.test`,
    GIT_COMMITTER_NAME: author,
    GIT_COMMITTER_EMAIL: `${author.toLowerCase()}@example.test`,
  };
  if (date) {
    env.GIT_AUTHOR_DATE = date;
    env.GIT_COMMITTER_DATE = date;
  }
  execFileSync(
    "git",
    [
      "-C",
      repo,
      "-c",
      "commit.gpgsign=false",
      "-c",
      "user.name=Test",
      "-c",
      "user.email=test@example.test",
      ...args,
    ],
    { env, stdio: "pipe" },
  );
}

function initRepo(path: string): string {
  mkdirSync(path, { recursive: true });
  execFileSync("git", ["init", "-q", path], { stdio: "pipe" });
  return path;
}

function commitFiles(
  repo: string,
  files: Record<string, string>,
  message: string,
  date: string,
  author = "Ada",
): void {
  for (const [name, content] of Object.entries(files)) {
    const target = join(repo, name);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content, "utf-8");
  }
  runGit(repo, ["add", "-A"], date, author);
  runGit(repo, ["commit", "-q", "-m", message], date, author);
}

const workspace = mkdtempSync(join(tmpdir(), "miau-local-year-test-"));
after(() => {
  rmSync(workspace, { recursive: true, force: true });
});

const root = join(workspace, "workspace");
mkdirSync(root, { recursive: true });
const repoA = initRepo(join(root, "alpha"));
commitFiles(repoA, { "app.py": "a\nb\n", "README.md": "hi\n" }, "feat: base", "2026-03-07T12:00:00+0000");
commitFiles(repoA, { "app.py": "a\nb\nc\nd\n" }, "fix: bug", "2026-03-08T13:00:00+0000");
commitFiles(repoA, { "notes.md": "nota\n" }, "docs: notes", "2026-03-10T14:00:00+0000", "Bob");
const repoB = initRepo(join(root, "beta"));
commitFiles(repoB, { "old.txt": "viejo\n" }, "feat: old", "2025-12-31T12:00:00+0000");
commitFiles(repoB, { "lib.ts": "export const x = 1;\n" }, "feat: <b>hola</b>", "2026-03-11T15:00:00+0000");
mkdirSync(join(root, "no-es-repo"), { recursive: true });

function reportFor(): WrappedReport {
  const repoInputs = discoverRepos([root]).map((path) => ({
    path,
    commits: collectCommits(path, 2026),
  }));
  return buildWrapped(repoInputs, 2026);
}

test("discoverRepos escanea hijos y acepta ruta directa", () => {
  const found = discoverRepos([root]);
  assert.deepEqual(
    found.map((repo) => basename(repo)),
    ["alpha", "beta"],
  );
  const direct = discoverRepos([join(root, "alpha"), join(root, "alpha")]);
  assert.deepEqual(
    direct.map((repo) => basename(repo)),
    ["alpha"],
  );
  assert.throws(() => discoverRepos([join(root, "inexistente")]), /Ruta inexistente/);
});

test("buildWrapped agrega solo commits del año pedido", () => {
  const data = reportFor();
  assert.equal(data.totals.repos, 2);
  assert.equal(data.totals.commits, 4);
  assert.equal(data.totals.additions, 7);
  assert.equal(data.totals.deletions, 0);
  assert.equal(data.totals.authors, 2);
  assert.equal(data.totals.active_days, 4);
  assert.deepEqual(
    data.repos.map((repo) => repo.name),
    ["alpha", "beta"],
  );
  assert.equal(data.repos[0].commits, 3);
  assert.deepEqual(data.repos[0].busiest_day, { date: "2026-03-07", commits: 1 });
  assert.deepEqual(data.busiest_day, { date: "2026-03-07", commits: 1 });
  assert.deepEqual(data.longest_streak, { start: "2026-03-07", end: "2026-03-08", days: 2 });
  assert.deepEqual(data.top_files[0], { name: "alpha/app.py", count: 2 });
  const languages = Object.fromEntries(data.languages.map((item) => [item.name, item.lines]));
  assert.equal(languages.Python, 4);
  const types = Object.fromEntries(data.commit_types.map((item) => [item.name, item.count]));
  assert.deepEqual(types, { feat: 2, docs: 1, fix: 1 });
  const awards = Object.fromEntries(data.awards.map((award) => [award.title, award]));
  assert.equal(awards["Repo estrella"].value, "alpha");
  assert.match(awards["Primer commit"].value, /2026-03-07/);
  assert.match(awards["Último commit"].value, /2026-03-11/);
});

test("buildWrapped falla si no hay commits en el año", () => {
  const repoInputs = discoverRepos([root]).map((path) => ({
    path,
    commits: collectCommits(path, 1999),
  }));
  assert.throws(() => buildWrapped(repoInputs, 1999), /No hay commits en 1999/);
});

test("renderText y renderHtml escapan y respetan el formato", () => {
  const data = reportFor();
  const plain = renderText(data, false);
  assert.ok(!plain.includes("\x1b["));
  assert.ok(plain.includes("miau-local-year 2026"));
  assert.ok(plain.includes("Gato Rojo Lab"));
  assert.ok(plain.includes("https://gatorojolab.com"));
  assert.ok(plain.includes("_,---._"));
  assert.ok(plain.includes("hjw"));
  assert.ok(plain.includes("alpha"));
  assert.ok(plain.includes("Repo estrella"));
  const colored = renderText(data, true);
  assert.ok(colored.includes("\x1b["));
  const page = renderHtml(data);
  assert.ok(page.startsWith("<!DOCTYPE html>"));
  assert.ok(page.includes("miau-local-year 2026"));
  assert.ok(page.includes("Gato Rojo Lab"));
  assert.ok(page.includes('href="https://gatorojolab.com"'));
  assert.ok(page.includes('class="cat-lane"'));
  assert.ok(page.includes("data:image/webp;base64,"));
  assert.ok(page.includes("@keyframes cat-gait"));
  assert.ok(page.includes("@keyframes cat-turn"));
  assert.ok(page.includes("@keyframes cat-greet"));
  assert.ok(page.includes("prefers-reduced-motion"));
  assert.ok(page.includes('id="cat-button"'));
  assert.ok(page.includes('type="button"'));
  assert.ok(page.includes('aria-label="Gato caminando. Presioná para escucharlo decir miau."'));
  assert.ok(page.includes('id="cat-bubble"'));
  assert.ok(page.includes('role="status"'));
  assert.ok(page.includes('aria-live="polite"'));
  assert.ok(page.includes("<audio"));
  assert.ok(page.includes("data:audio/ogg;base64,"));
  assert.ok(page.includes("viewBox=\"0 0 100 84\""));
  assert.ok(page.includes("<script>"));
  assert.ok(page.includes('http-equiv="Content-Security-Policy"'));
  assert.ok(page.includes('class="skip-link"'));
  assert.ok(page.includes('id="contenido"'));
  assert.ok(page.includes("<main id=\"contenido\">"));
  assert.ok(page.includes('aria-labelledby="titulo-premios"'));
  assert.ok(page.includes("<dl class=\"totals\">"));
  assert.ok(page.includes("CC BY-SA 3.0"));
  assert.ok(!page.includes('src="http'));
  assert.ok(page.includes("alpha"));
  assert.ok(page.includes("&lt;b&gt;hola&lt;/b&gt;"));
  assert.ok(!page.includes("<b>hola</b>"));
});

test("CLI exporta JSON, HTML y valida año", () => {
  const cli = join(REPO_ROOT, "dist/cli.js");
  const jsonRun = spawnSync(process.execPath, [cli, root, "--year", "2026", "--json"], {
    encoding: "utf8",
  });
  assert.equal(jsonRun.status, 0, jsonRun.stderr);
  const data = JSON.parse(jsonRun.stdout) as WrappedReport;
  assert.equal(data.totals.commits, 4);
  const output = join(workspace, "wrapped.html");
  const htmlRun = spawnSync(process.execPath, [cli, root, "--year", "2026", "--html", output], {
    encoding: "utf8",
  });
  assert.equal(htmlRun.status, 0, htmlRun.stderr);
  assert.match(htmlRun.stdout, /Wrapped guardado en/);
  assert.match(htmlRun.stdout, /miau-local-year 2026/);
  assert.ok(existsSync(output));
  assert.ok(readFileSync(output, "utf-8").startsWith("<!DOCTYPE html>"));
  const badYear = spawnSync(process.execPath, [cli, root, "--year", "1999"], { encoding: "utf8" });
  assert.equal(badYear.status, 2);
});

test("decodifica rutas entrecomilladas por git con acentos", () => {
  const repo = initRepo(join(workspace, "acentos"));
  runGit(repo, ["config", "core.quotePath", "true"]);
  commitFiles(repo, { "análisis/ALCANCE.md": "linea1\nlinea2\nlinea3\n" }, "docs: alcance", "2026-04-01T10:00:00+0000");
  const commits = collectCommits(repo, 2026);
  const data = buildWrapped([{ path: repo, commits }], 2026);
  const languages = Object.fromEntries(data.languages.map((item) => [item.name, item.lines]));
  assert.equal(commits[0]?.files[0], "análisis/ALCANCE.md");
  assert.equal(languages.Markdown, 3);
  assert.equal(languages["MD\""], undefined);
});
