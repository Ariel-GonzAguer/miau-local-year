import { basename } from "node:path";

import { pad2 } from "./git.js";
import type {
  Award,
  CommitBrief,
  CommitRecord,
  CountItem,
  InternalSummary,
  LineItem,
  LongestStreak,
  RepoSummary,
  WrappedReport,
} from "./types.js";

const TYPE_RE = /^([A-Za-z]+)(?:\([^)]*\))?!?:\s/;

const EXT_LANG: Record<string, string> = {
  py: "Python",
  js: "JavaScript",
  jsx: "JSX",
  mjs: "JavaScript",
  cjs: "JavaScript",
  ts: "TypeScript",
  tsx: "TSX",
  md: "Markdown",
  json: "JSON",
  css: "CSS",
  scss: "SCSS",
  html: "HTML",
  sh: "Shell",
  bash: "Shell",
  yml: "YAML",
  yaml: "YAML",
  toml: "TOML",
  service: "systemd",
  timer: "systemd",
  conf: "Config",
  sql: "SQL",
  go: "Go",
  rs: "Rust",
  rb: "Ruby",
  php: "PHP",
  java: "Java",
  kt: "Kotlin",
  c: "C",
  h: "C",
  cpp: "C++",
  hpp: "C++",
  txt: "Texto",
  lock: "Lockfile",
};

export function fmt(number: number): string {
  const sign = number < 0 ? "-" : "";
  return sign + String(Math.abs(number)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function localIsoNow(): string {
  const now = new Date();
  const offset = -now.getTimezoneOffset();
  const sign = offset >= 0 ? "+" : "-";
  const abs = Math.abs(offset);
  const local = new Date(now.getTime() + offset * 60_000).toISOString().slice(0, 19);
  return `${local}${sign}${pad2(Math.floor(abs / 60))}:${pad2(abs % 60)}`;
}

export function dayKey(commit: CommitRecord): string {
  const when = new Date(commit.timestamp);
  return `${when.getFullYear()}-${pad2(when.getMonth() + 1)}-${pad2(when.getDate())}`;
}

export function hourOf(commit: CommitRecord): number {
  return new Date(commit.timestamp).getHours();
}

function languageFor(path: string): string | null {
  const name = path.split("/").pop() ?? path;
  const dot = name.lastIndexOf(".");
  if (dot <= 0) return null;
  const suffix = name.slice(dot + 1).toLowerCase();
  if (!suffix) return null;
  return EXT_LANG[suffix] ?? (suffix.length <= 4 ? suffix.toUpperCase() : suffix);
}

function commitType(subject: string): string | null {
  const match = TYPE_RE.exec(subject);
  return match ? match[1].toLowerCase() : null;
}

function ranked(counter: Map<string, number>, limit: number): CountItem[] {
  return [...counter.entries()]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .slice(0, limit)
    .map(([name, count]) => ({ name, count }));
}

function rankedNumbers(counter: Map<number, number>): Array<[number, number]> {
  return [...counter.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
}

function rankedLines(counter: Map<string, number>, limit: number): LineItem[] {
  return [...counter.entries()]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .slice(0, limit)
    .map(([name, lines]) => ({ name, lines }));
}

function busiest(counter: Map<string, number>): [string, number] {
  const [entry] = [...counter.entries()].sort(
    (a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0),
  );
  return entry;
}

function dayNumber(key: string): number {
  const [year, month, day] = key.split("-").map(Number);
  return Date.UTC(year, month - 1, day) / 86_400_000;
}

export function longestStreak(days: Set<string>): LongestStreak {
  if (days.size === 0) return { start: null, end: null, days: 0 };
  const ordered = [...days].sort();
  let bestLen = 0;
  let bestStart: string | null = null;
  let bestEnd: string | null = null;
  let runStart = "";
  let previous: string | null = null;
  for (const current of ordered) {
    if (previous === null || dayNumber(current) - dayNumber(previous) !== 1) {
      runStart = current;
    }
    const runLen = dayNumber(current) - dayNumber(runStart) + 1;
    if (runLen > bestLen) {
      bestLen = runLen;
      bestStart = runStart;
      bestEnd = current;
    }
    previous = current;
  }
  return { start: bestStart, end: bestEnd, days: bestLen };
}

function commitBrief(commit: CommitRecord): CommitBrief {
  return {
    repo: commit.repo,
    hash: commit.hash.slice(0, 7),
    author: commit.author,
    date: dayKey(commit),
    subject: commit.subject,
  };
}

function summarize(commits: CommitRecord[]): InternalSummary {
  const authors = new Map<string, number>();
  const files = new Map<string, number>();
  const languages = new Map<string, number>();
  const days = new Map<string, number>();
  const hours = new Map<number, number>();
  const types = new Map<string, number>();
  for (const commit of commits) {
    authors.set(commit.author, (authors.get(commit.author) ?? 0) + 1);
    for (const path of commit.files) {
      files.set(path, (files.get(path) ?? 0) + 1);
    }
    for (const [path, added] of commit.fileAdds) {
      const language = languageFor(path);
      if (language && added > 0) {
        languages.set(language, (languages.get(language) ?? 0) + added);
      }
    }
    const day = dayKey(commit);
    days.set(day, (days.get(day) ?? 0) + 1);
    const hour = hourOf(commit);
    hours.set(hour, (hours.get(hour) ?? 0) + 1);
    const type = commitType(commit.subject);
    if (type) types.set(type, (types.get(type) ?? 0) + 1);
  }
  const ordered = [...commits].sort(
    (a, b) => a.timestamp - b.timestamp || (a.hash < b.hash ? -1 : a.hash > b.hash ? 1 : 0),
  );
  const [dayKeyValue, dayCount] = busiest(days);
  const [[hourKey, hourCount]] = rankedNumbers(hours);
  return {
    commits: commits.length,
    additions: commits.reduce((total, commit) => total + commit.additions, 0),
    deletions: commits.reduce((total, commit) => total + commit.deletions, 0),
    authors: ranked(authors, 3),
    files: ranked(files, 5),
    languages: rankedLines(languages, 5),
    commit_types: ranked(types, 5),
    first: commitBrief(ordered[0]),
    last: commitBrief(ordered[ordered.length - 1]),
    busiest_day: { date: dayKeyValue, commits: dayCount },
    busiest_hour: { hour: hourKey, commits: hourCount },
  };
}

function awards(data: WrappedReport, allCommits: CommitRecord[]): Award[] {
  const list: Award[] = [];
  const topRepo = [...data.repos].sort(
    (a, b) => b.commits - a.commits || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
  )[0];
  list.push({
    title: "Repo estrella",
    value: topRepo.name,
    detail: `${fmt(topRepo.commits)} commits · +${fmt(topRepo.additions)} / -${fmt(topRepo.deletions)}`,
  });
  const dayCounter = new Map<string, number>();
  const repoByDay = new Map<string, Set<string>>();
  for (const commit of allCommits) {
    const day = dayKey(commit);
    dayCounter.set(day, (dayCounter.get(day) ?? 0) + 1);
    if (!repoByDay.has(day)) repoByDay.set(day, new Set());
    repoByDay.get(day)?.add(commit.repo);
  }
  const [dayValue, dayCount] = busiest(dayCounter);
  const dayRepos = [...(repoByDay.get(dayValue) ?? new Set<string>())].sort();
  list.push({
    title: "Día épico",
    value: dayValue,
    detail: `${fmt(dayCount)} commits en ${dayRepos.join(", ")}`,
  });
  const hourCounter = new Map<string, number>();
  for (const commit of allCommits) {
    const key = String(hourOf(commit));
    hourCounter.set(key, (hourCounter.get(key) ?? 0) + 1);
  }
  const [hourValue, hourCount] = busiest(hourCounter);
  const hour = Number(hourValue);
  list.push({
    title: "Hora pico",
    value: `${pad2(hour)}:00–${pad2((hour + 1) % 24)}:00`,
    detail: `${fmt(hourCount)} commits`,
  });
  const streak = data.longest_streak;
  if (streak.days > 1) {
    list.push({
      title: "Racha",
      value: `${fmt(streak.days)} días seguidos`,
      detail: `del ${streak.start} al ${streak.end}`,
    });
  }
  if (data.top_files.length > 0) {
    const topFile = data.top_files[0];
    list.push({
      title: "Archivo mimado",
      value: topFile.name,
      detail: `${fmt(topFile.count)} cambios`,
    });
  }
  if (data.languages.length > 0) {
    const topLanguage = data.languages[0];
    list.push({
      title: "Lenguaje estrella",
      value: topLanguage.name,
      detail: `+${fmt(topLanguage.lines)} líneas agregadas`,
    });
  }
  if (data.commit_types.length > 0) {
    const topType = data.commit_types[0];
    list.push({
      title: "Tipo de commit favorito",
      value: topType.name,
      detail: `${fmt(topType.count)} veces`,
    });
  }
  if (data.authors.length > 0) {
    const topAuthor = data.authors[0];
    list.push({
      title: "Autor del año",
      value: topAuthor.name,
      detail: `${fmt(topAuthor.count)} commits`,
    });
  }
  const ordered = [...allCommits].sort(
    (a, b) => a.timestamp - b.timestamp || (a.hash < b.hash ? -1 : a.hash > b.hash ? 1 : 0),
  );
  const first = ordered[0];
  const last = ordered[ordered.length - 1];
  list.push({
    title: "Primer commit",
    value: `${dayKey(first)} · ${first.repo}`,
    detail: `${first.hash.slice(0, 7)} · ${first.subject}`,
  });
  list.push({
    title: "Último commit",
    value: `${dayKey(last)} · ${last.repo}`,
    detail: `${last.hash.slice(0, 7)} · ${last.subject}`,
  });
  return list;
}

export function buildWrapped(
  repoInputs: Array<{ path: string; commits: CommitRecord[] }>,
  year: number,
): WrappedReport {
  const bundles = repoInputs
    .filter((entry) => entry.commits.length > 0)
    .map((entry) => ({ path: entry.path, name: basename(entry.path), commits: entry.commits }))
    .sort((a, b) => b.commits.length - a.commits.length || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  if (bundles.length === 0) {
    throw new Error(`No hay commits en ${year} en los repositorios indicados`);
  }
  const repos: RepoSummary[] = bundles.map((bundle) => {
    const summary = summarize(bundle.commits);
    return {
      name: bundle.name,
      path: bundle.path,
      commits: summary.commits,
      additions: summary.additions,
      deletions: summary.deletions,
      authors: summary.authors,
      files: summary.files,
      languages: summary.languages,
      commit_types: summary.commit_types,
      first: summary.first,
      last: summary.last,
      busiest_day: summary.busiest_day,
      busiest_hour: summary.busiest_hour,
    };
  });
  const allCommits = bundles.flatMap((bundle) => bundle.commits);
  const globalSummary = summarize(allCommits);
  const fileCounter = new Map<string, { repo: string; path: string; count: number }>();
  for (const commit of allCommits) {
    for (const path of commit.files) {
      const key = `${commit.repo}\u0000${path}`;
      const existing = fileCounter.get(key);
      if (existing) existing.count += 1;
      else fileCounter.set(key, { repo: commit.repo, path, count: 1 });
    }
  }
  const topFiles = [...fileCounter.entries()]
    .sort((a, b) => {
      const byCount = b[1].count - a[1].count;
      if (byCount !== 0) return byCount;
      return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0;
    })
    .slice(0, 8)
    .map(([, value]) => ({ name: `${value.repo}/${value.path}`, count: value.count }));
  const days = new Set(allCommits.map(dayKey));
  const data: WrappedReport = {
    year,
    generated_at: localIsoNow(),
    totals: {
      repos: repos.length,
      commits: globalSummary.commits,
      additions: globalSummary.additions,
      deletions: globalSummary.deletions,
      authors: new Set(allCommits.map((commit) => commit.author)).size,
      active_days: days.size,
    },
    repos,
    top_files: topFiles,
    languages: globalSummary.languages,
    commit_types: globalSummary.commit_types,
    authors: globalSummary.authors,
    busiest_day: globalSummary.busiest_day,
    busiest_hour: globalSummary.busiest_hour,
    longest_streak: longestStreak(days),
    awards: [],
  };
  data.awards = awards(data, allCommits);
  return data;
}
