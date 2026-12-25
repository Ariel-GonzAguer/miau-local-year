import { fmt } from "./wrapped.js";
import type { WrappedReport } from "./types.js";

export const CAT_ART = [
  ",-.       _,---._ __  / \\",
  " /  )    .-'       `./ /   \\",
  "(  (   ,'            `/    /|",
  " \\  `-\"             \\'\\   / |",
  "  `.              ,  \\ \\ /  |",
  "   /`.          ,'-`----Y   |",
  "  (            ;        |   '",
  "  |  ,-.    ,-'         |  /",
  "  |  | (   |        hjw | /",
  "  )  |  \\  `.___________|/",
  "  `--'   `--'",
].join("\n");

function paint(text: string, code: string, enabled: boolean): string {
  return enabled ? `\x1b[${code}m${text}\x1b[0m` : text;
}

export function renderText(data: WrappedReport, color = true): string {
  const bold = (text: string) => paint(text, "1", color);
  const red = (text: string) => paint(text, "91", color);
  const green = (text: string) => paint(text, "92", color);
  const cyan = (text: string) => paint(text, "96", color);
  const dim = (text: string) => paint(text, "2", color);
  const lines: string[] = [];
  const rule = "═".repeat(54);
  lines.push(red(CAT_ART));
  lines.push(red(rule));
  lines.push(paint(`  miau-local-year ${data.year}`, "1;91", color));
  lines.push(dim("  Creado por Gato Rojo Lab · https://gatorojolab.com"));
  lines.push(red(rule));
  const totals = data.totals;
  lines.push(
    `  ${bold(fmt(totals.commits))} commits · ${bold(fmt(totals.repos))} repos · ` +
      `${green("+" + fmt(totals.additions))} / ${red("-" + fmt(totals.deletions))} líneas`,
  );
  lines.push(`  ${fmt(totals.active_days)} días activos · ${fmt(totals.authors)} autores`);
  lines.push("");
  lines.push(bold("REPOS"));
  const maxCommits = Math.max(...data.repos.map((repo) => repo.commits));
  for (const repo of data.repos) {
    const filled = Math.max(1, Math.round((repo.commits / maxCommits) * 24));
    const bar = "█".repeat(filled) + "░".repeat(24 - filled);
    const barColored = repo.commits === maxCommits ? red(bar) : cyan(bar);
    const commitsLabel = bold(String(repo.commits).padStart(4));
    lines.push(
      `  ${repo.name.padEnd(22)} ${commitsLabel} commits ` +
        `${barColored} ${green("+" + fmt(repo.additions))} / ${red("-" + fmt(repo.deletions))}`,
    );
    const details: string[] = [];
    if (repo.languages.length > 0) {
      const topLanguage = repo.languages[0];
      details.push(`${topLanguage.name} (+${fmt(topLanguage.lines)})`);
    }
    if (repo.files.length > 0) {
      details.push(repo.files[0].name);
    }
    if (repo.busiest_day.commits > 1) {
      details.push(`pico ${repo.busiest_day.date} (${repo.busiest_day.commits})`);
    }
    if (details.length > 0) {
      lines.push(dim(`     └─ ${details.join(" · ")}`));
    }
  }
  lines.push("");
  lines.push(bold("PREMIOS DEL AÑO"));
  for (const award of data.awards) {
    lines.push(`  ${red("▸")} ${award.title.padEnd(24)} ${bold(award.value)}`);
    if (award.detail) {
      lines.push(dim(`      ${award.detail}`));
    }
  }
  lines.push("");
  lines.push(bold("ARCHIVOS MÁS TOCADOS"));
  for (const item of data.top_files.slice(0, 5)) {
    lines.push(`  ${String(item.count).padStart(4)}  ${item.name}`);
  }
  lines.push("");
  lines.push(bold("LENGUAJES POR LÍNEAS AGREGADAS"));
  if (data.languages.length > 0) {
    const maxLines = data.languages[0].lines || 1;
    for (const item of data.languages.slice(0, 5)) {
      const barLen = Math.max(1, Math.round((item.lines / maxLines) * 18));
      lines.push(`  ${item.name.padEnd(12)} ${cyan("█".repeat(barLen))} ${fmt(item.lines)}`);
    }
  }
  return lines.join("\n") + "\n";
}
