#!/usr/bin/env python3
from __future__ import annotations

import argparse
from collections import Counter
from dataclasses import dataclass
from datetime import date, datetime
from http.server import BaseHTTPRequestHandler, HTTPServer
import html
import json
import os
from pathlib import Path
import re
import subprocess
import sys

__version__ = "0.1.0"

RECORD_SEP = "\x1e"
FIELD_SEP = "\x1f"
CAT_ART = """\
,-.       _,---._ __  / \\
 /  )    .-'       `./ /   \\
(  (   ,'            `/    /|
 \\  `-"             \\'\\   / |
  `.              ,  \\ \\ /  |
   /`.          ,'-`----Y   |
  (            ;        |   '
  |  ,-.    ,-'         |  /
  |  | (   |        hjw | /
  )  |  \\  `.___________|/
  `--'   `--'""".lstrip("\n")
TYPE_RE = re.compile(r"^([A-Za-z]+)(?:\([^)]*\))?!?:\s")
EXT_LANG = {
    "py": "Python",
    "js": "JavaScript",
    "jsx": "JSX",
    "mjs": "JavaScript",
    "cjs": "JavaScript",
    "ts": "TypeScript",
    "tsx": "TSX",
    "md": "Markdown",
    "json": "JSON",
    "css": "CSS",
    "scss": "SCSS",
    "html": "HTML",
    "sh": "Shell",
    "bash": "Shell",
    "yml": "YAML",
    "yaml": "YAML",
    "toml": "TOML",
    "service": "systemd",
    "timer": "systemd",
    "conf": "Config",
    "sql": "SQL",
    "go": "Go",
    "rs": "Rust",
    "rb": "Ruby",
    "php": "PHP",
    "java": "Java",
    "kt": "Kotlin",
    "c": "C",
    "h": "C",
    "cpp": "C++",
    "hpp": "C++",
    "txt": "Texto",
    "lock": "Lockfile",
}


@dataclass(slots=True)
class Commit:
    repo: str
    hash: str
    author: str
    timestamp: int
    subject: str
    additions: int
    deletions: int
    files: list[str]
    file_adds: list[tuple[str, int]]

    @property
    def when(self) -> datetime:
        return datetime.fromtimestamp(self.timestamp)

    @property
    def day(self) -> date:
        return self.when.date()


def _git(repo: Path, args: list[str]) -> str:
    argv = ["git", "-C", str(repo), *args]
    if any("\x00" in part or "\r" in part or "\n" in part for part in argv):
        raise ValueError("Argumento con caracteres de control no permitido")
    result = subprocess.run(argv, capture_output=True, text=True, errors="replace", timeout=180)
    if result.returncode != 0:
        raise RuntimeError(result.stderr.strip() or "git log falló")
    return result.stdout


def discover_repos(paths: list[str]) -> list[Path]:
    repos: list[Path] = []
    seen: set[Path] = set()
    for raw in paths or ["."]:
        path = Path(raw).expanduser().resolve()
        if not path.exists():
            raise ValueError(f"Ruta inexistente: {raw}")
        if not path.is_dir():
            raise ValueError(f"No es un directorio: {raw}")
        if (path / ".git").exists():
            candidates = [path]
        else:
            candidates = sorted(
                child for child in path.iterdir() if child.is_dir() and (child / ".git").exists()
            )
        for candidate in candidates:
            resolved = candidate.resolve()
            if resolved not in seen:
                seen.add(resolved)
                repos.append(resolved)
    return repos


def _parse_log(output: str, repo_name: str, year: int) -> list[Commit]:
    commits: list[Commit] = []
    for chunk in output.split(RECORD_SEP):
        if not chunk.strip():
            continue
        lines = chunk.splitlines()
        header = lines[0].split(FIELD_SEP, 3)
        if len(header) != 4:
            continue
        commit_hash, raw_timestamp, author, subject = header
        try:
            timestamp = int(raw_timestamp)
        except ValueError:
            continue
        if datetime.fromtimestamp(timestamp).year != year:
            continue
        additions = deletions = 0
        files: list[str] = []
        file_adds: list[tuple[str, int]] = []
        for line in lines[1:]:
            parts = line.split("\t")
            if len(parts) < 3:
                continue
            added, deleted, path = parts[0], parts[1], parts[2]
            binary = added == "-" or deleted == "-"
            add_n = 0 if binary else int(added)
            del_n = 0 if binary else int(deleted)
            additions += add_n
            deletions += del_n
            files.append(path)
            file_adds.append((path, add_n))
        commits.append(
            Commit(repo_name, commit_hash, author, timestamp, subject, additions, deletions, files, file_adds)
        )
    return commits


def collect_commits(repo: Path, year: int) -> list[Commit]:
    output = _git(
        repo,
        [
            "log",
            f"--since={year}-01-01 00:00:00",
            f"--until={year}-12-31 23:59:59",
            "--pretty=format:%x1e%H%x1f%at%x1f%an%x1f%s",
            "--numstat",
            "--no-renames",
            "--no-color",
        ],
    )
    return _parse_log(output, repo.name, year)


def _language_for(path: str) -> str | None:
    suffix = Path(path).suffix.lower().lstrip(".")
    if not suffix:
        return None
    return EXT_LANG.get(suffix, suffix.upper() if len(suffix) <= 4 else suffix)


def _commit_type(subject: str) -> str | None:
    match = TYPE_RE.match(subject)
    return match.group(1).lower() if match else None


def _fmt(number: int) -> str:
    return f"{number:,}".replace(",", ".")


def _ranked(counter: Counter, limit: int) -> list[dict]:
    ordered = sorted(counter.items(), key=lambda item: (-item[1], item[0]))
    return [{"name": key, "count": value} for key, value in ordered[:limit]]


def _ranked_lines(counter: Counter, limit: int) -> list[dict]:
    ordered = sorted(counter.items(), key=lambda item: (-item[1], item[0]))
    return [{"name": key, "lines": value} for key, value in ordered[:limit]]


def _busiest(counter: Counter) -> tuple:
    ordered = sorted(counter.items(), key=lambda item: (-item[1], item[0]))
    return ordered[0]


def _longest_streak(days: set[date]) -> dict:
    if not days:
        return {"start": None, "end": None, "days": 0}
    best_len = 0
    best_start: date | None = None
    best_end: date | None = None
    run_start: date | None = None
    previous: date | None = None
    for current in sorted(days):
        if previous is None or (current - previous).days != 1:
            run_start = current
        run_len = (current - run_start).days + 1
        if run_len > best_len:
            best_len = run_len
            best_start = run_start
            best_end = current
        previous = current
    return {
        "start": best_start.isoformat() if best_start else None,
        "end": best_end.isoformat() if best_end else None,
        "days": best_len,
    }


def _commit_brief(commit: Commit) -> dict:
    return {
        "repo": commit.repo,
        "hash": commit.hash[:7],
        "author": commit.author,
        "date": commit.when.strftime("%Y-%m-%d"),
        "subject": commit.subject,
    }


def _summarize(commits: list[Commit]) -> dict:
    authors = Counter(commit.author for commit in commits)
    files = Counter(path for commit in commits for path in commit.files)
    languages: Counter[str] = Counter()
    for commit in commits:
        for path, added in commit.file_adds:
            language = _language_for(path)
            if language and added > 0:
                languages[language] += added
    days = Counter(commit.day.isoformat() for commit in commits)
    hours = Counter(commit.when.hour for commit in commits)
    types = Counter(
        commit_type for commit in commits if (commit_type := _commit_type(commit.subject)) is not None
    )
    ordered = sorted(commits, key=lambda commit: (commit.timestamp, commit.hash))
    day_key, day_count = _busiest(days)
    hour_key, hour_count = _busiest(hours)
    return {
        "commits": len(commits),
        "additions": sum(commit.additions for commit in commits),
        "deletions": sum(commit.deletions for commit in commits),
        "authors": _ranked(authors, 3),
        "files": _ranked(files, 5),
        "languages": _ranked_lines(languages, 5),
        "commit_types": _ranked(types, 5),
        "first": _commit_brief(ordered[0]),
        "last": _commit_brief(ordered[-1]),
        "busiest_day": {"date": day_key, "commits": day_count},
        "busiest_hour": {"hour": hour_key, "commits": hour_count},
    }


def _awards(data: dict, all_commits: list[Commit]) -> list[dict]:
    awards: list[dict] = []
    top_repo = max(data["repos"], key=lambda repo: (repo["commits"], repo["name"]))
    awards.append(
        {
            "title": "Repo estrella",
            "value": top_repo["name"],
            "detail": f"{_fmt(top_repo['commits'])} commits · +{_fmt(top_repo['additions'])} / -{_fmt(top_repo['deletions'])}",
        }
    )
    day_counter = Counter(commit.day.isoformat() for commit in all_commits)
    day_key, day_count = _busiest(day_counter)
    day_repos = sorted({commit.repo for commit in all_commits if commit.day.isoformat() == day_key})
    awards.append(
        {
            "title": "Día épico",
            "value": day_key,
            "detail": f"{_fmt(day_count)} commits en {', '.join(day_repos)}",
        }
    )
    hour_counter = Counter(commit.when.hour for commit in all_commits)
    hour_key, hour_count = _busiest(hour_counter)
    awards.append(
        {
            "title": "Hora pico",
            "value": f"{hour_key:02d}:00–{(hour_key + 1) % 24:02d}:00",
            "detail": f"{_fmt(hour_count)} commits",
        }
    )
    streak = data["longest_streak"]
    if streak["days"] > 1:
        awards.append(
            {
                "title": "Racha",
                "value": f"{_fmt(streak['days'])} días seguidos",
                "detail": f"del {streak['start']} al {streak['end']}",
            }
        )
    if data["top_files"]:
        top_file = data["top_files"][0]
        awards.append(
            {
                "title": "Archivo mimado",
                "value": top_file["name"],
                "detail": f"{_fmt(top_file['count'])} cambios",
            }
        )
    if data["languages"]:
        top_language = data["languages"][0]
        awards.append(
            {
                "title": "Lenguaje estrella",
                "value": top_language["name"],
                "detail": f"+{_fmt(top_language['lines'])} líneas agregadas",
            }
        )
    if data["commit_types"]:
        top_type = data["commit_types"][0]
        awards.append(
            {
                "title": "Tipo de commit favorito",
                "value": top_type["name"],
                "detail": f"{_fmt(top_type['count'])} veces",
            }
        )
    if data["authors"]:
        top_author = data["authors"][0]
        awards.append(
            {
                "title": "Autor del año",
                "value": top_author["name"],
                "detail": f"{_fmt(top_author['count'])} commits",
            }
        )
    ordered = sorted(all_commits, key=lambda commit: (commit.timestamp, commit.hash))
    first, last = ordered[0], ordered[-1]
    awards.append(
        {
            "title": "Primer commit",
            "value": f"{first.when.strftime('%Y-%m-%d')} · {first.repo}",
            "detail": f"{first.hash[:7]} · {first.subject}",
        }
    )
    awards.append(
        {
            "title": "Último commit",
            "value": f"{last.when.strftime('%Y-%m-%d')} · {last.repo}",
            "detail": f"{last.hash[:7]} · {last.subject}",
        }
    )
    return awards


def build_wrapped(repos: list[Path], year: int) -> dict:
    bundles: list[tuple[Path, list[Commit]]] = []
    for repo in repos:
        commits = collect_commits(repo, year)
        if commits:
            bundles.append((repo, commits))
    if not bundles:
        raise ValueError(f"No hay commits en {year} en los repositorios indicados")
    bundles.sort(key=lambda bundle: (-len(bundle[1]), bundle[0].name))
    repo_summaries = []
    for repo, commits in bundles:
        summary = _summarize(commits)
        repo_summaries.append(
            {
                "name": repo.name,
                "path": str(repo),
                "commits": summary["commits"],
                "additions": summary["additions"],
                "deletions": summary["deletions"],
                "authors": summary["authors"],
                "files": summary["files"],
                "languages": summary["languages"],
                "commit_types": summary["commit_types"],
                "first": summary["first"],
                "last": summary["last"],
                "busiest_day": summary["busiest_day"],
                "busiest_hour": summary["busiest_hour"],
            }
        )
    all_commits = [commit for _, commits in bundles for commit in commits]
    global_summary = _summarize(all_commits)
    files = Counter((commit.repo, path) for commit in all_commits for path in commit.files)
    top_files = [
        {"name": f"{repo_name}/{path}", "count": count}
        for (repo_name, path), count in sorted(files.items(), key=lambda item: (-item[1], item[0]))[:8]
    ]
    days = {commit.day for commit in all_commits}
    data = {
        "year": year,
        "generated_at": datetime.now().astimezone().isoformat(timespec="seconds"),
        "totals": {
            "repos": len(repo_summaries),
            "commits": global_summary["commits"],
            "additions": global_summary["additions"],
            "deletions": global_summary["deletions"],
            "authors": len({commit.author for commit in all_commits}),
            "active_days": len(days),
        },
        "repos": repo_summaries,
        "top_files": top_files,
        "languages": global_summary["languages"],
        "commit_types": global_summary["commit_types"],
        "authors": global_summary["authors"],
        "busiest_day": global_summary["busiest_day"],
        "busiest_hour": global_summary["busiest_hour"],
        "longest_streak": _longest_streak(days),
    }
    data["awards"] = _awards(data, all_commits)
    return data


def _paint(text: str, code: str, enabled: bool) -> str:
    return f"\x1b[{code}m{text}\x1b[0m" if enabled else text


def render_text(data: dict, *, color: bool = True) -> str:
    def bold(text: str) -> str:
        return _paint(text, "1", color)

    def red(text: str) -> str:
        return _paint(text, "91", color)

    def green(text: str) -> str:
        return _paint(text, "92", color)

    def cyan(text: str) -> str:
        return _paint(text, "96", color)

    def dim(text: str) -> str:
        return _paint(text, "2", color)

    lines: list[str] = []
    rule = "═" * 54
    lines.append(red(CAT_ART))
    lines.append(red(rule))
    lines.append(_paint(f"  miau-local-year {data['year']}", "1;91", color))
    lines.append(dim("  Creado por Gato Rojo Lab · https://gatorojolab.com"))
    lines.append(red(rule))
    totals = data["totals"]
    lines.append(
        f"  {bold(_fmt(totals['commits']))} commits · {bold(_fmt(totals['repos']))} repos · "
        f"{green('+' + _fmt(totals['additions']))} / {red('-' + _fmt(totals['deletions']))} líneas"
    )
    lines.append(f"  {_fmt(totals['active_days'])} días activos · {_fmt(totals['authors'])} autores")
    lines.append("")
    lines.append(bold("REPOS"))
    max_commits = max(repo["commits"] for repo in data["repos"])
    for repo in data["repos"]:
        filled = max(1, round(repo["commits"] / max_commits * 24))
        bar = "█" * filled + "░" * (24 - filled)
        bar_colored = red(bar) if repo["commits"] == max_commits else cyan(bar)
        commits_label = bold(str(repo["commits"]).rjust(4))
        lines.append(
            f"  {repo['name']:<22} {commits_label} commits "
            f"{bar_colored} {green('+' + _fmt(repo['additions']))} / {red('-' + _fmt(repo['deletions']))}"
        )
        details: list[str] = []
        if repo["languages"]:
            top_language = repo["languages"][0]
            details.append(f"{top_language['name']} (+{_fmt(top_language['lines'])})")
        if repo["files"]:
            details.append(repo["files"][0]["name"])
        if repo["busiest_day"]["commits"] > 1:
            details.append(f"pico {repo['busiest_day']['date']} ({repo['busiest_day']['commits']})")
        if details:
            lines.append(dim(f"     └─ {' · '.join(details)}"))
    lines.append("")
    lines.append(bold("PREMIOS DEL AÑO"))
    for award in data["awards"]:
        lines.append(f"  {red('▸')} {award['title']:<24} {bold(award['value'])}")
        if award.get("detail"):
            lines.append(dim(f"      {award['detail']}"))
    lines.append("")
    lines.append(bold("ARCHIVOS MÁS TOCADOS"))
    for item in data["top_files"][:5]:
        lines.append(f"  {str(item['count']).rjust(4)}  {item['name']}")
    lines.append("")
    lines.append(bold("LENGUAJES POR LÍNEAS AGREGADAS"))
    if data["languages"]:
        max_lines = data["languages"][0]["lines"] or 1
        for item in data["languages"][:5]:
            bar_len = max(1, round(item["lines"] / max_lines * 18))
            lines.append(f"  {item['name']:<12} {cyan('█' * bar_len)} {_fmt(item['lines'])}")
    return "\n".join(lines) + "\n"


HTML_STYLE = """
:root{--bg:#0c0c11;--card:#171720;--card2:#1f1f2b;--muted:#9aa0b4;--text:#f4f5f9;--accent:#ff4d5e;--green:#3ddc97;--cyan:#3bb9ff;--yellow:#ffd166;--line:#2b2b3a}
*{box-sizing:border-box}
body{margin:0;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--text);background:radial-gradient(circle at 15% -10%,#3a1018 0,var(--bg) 45%),var(--bg);line-height:1.45}
.wrap{max-width:1040px;margin:0 auto;padding:36px 20px 60px}
.hero{text-align:center;padding:28px 0 18px}
.kicker{text-transform:uppercase;letter-spacing:.22em;font-size:12px;color:var(--accent);font-weight:700}
h1{margin:6px 0 4px;font-size:clamp(44px,10vw,92px);line-height:.95;letter-spacing:-.04em;background:linear-gradient(120deg,#fff 20%,var(--accent));-webkit-background-clip:text;background-clip:text;color:transparent}
.hero p{color:var(--muted);margin:6px 0 0}
.hero .by{margin-top:10px;font-size:13px;letter-spacing:.04em}
a{color:var(--accent);text-decoration:none}
a:hover{text-decoration:underline}
footer a{color:var(--accent)}
.totals{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:26px 0}
.total{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px}
.total b{display:block;font-size:26px;letter-spacing:-.02em}
.total span{color:var(--muted);font-size:12px;text-transform:uppercase;letter-spacing:.08em}
.total.add b{color:var(--green)}.total.del b{color:var(--accent)}
h2{margin:30px 0 12px;font-size:18px;text-transform:uppercase;letter-spacing:.14em;color:var(--muted)}
.awards{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}
.award{background:linear-gradient(160deg,var(--card2),var(--card));border:1px solid var(--line);border-radius:16px;padding:16px}
.award h3{margin:0;font-size:11px;text-transform:uppercase;letter-spacing:.12em;color:var(--muted)}
.award .value{font-size:20px;font-weight:700;margin:6px 0 2px;word-break:break-word}
.award .detail{font-size:12px;color:var(--muted);margin:0;word-break:break-word}
.repos{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px}
.repo{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px}
.repo header{display:flex;justify-content:space-between;align-items:center;gap:10px}
.repo h3{margin:0;font-size:20px}
.pill{background:#2a1620;color:var(--accent);border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700;white-space:nowrap}
.bar{height:9px;background:#262633;border-radius:999px;margin:12px 0;overflow:hidden}
.bar span{display:block;height:100%;background:linear-gradient(90deg,var(--accent),#ff8a5c);border-radius:999px}
.stats{display:flex;gap:22px;margin:10px 0 14px}
.stats dt{font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.08em}
.stats dd{margin:0;font-weight:700;font-size:16px}
.add{color:var(--green)}.del{color:var(--accent)}
.two-col{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.two-col h4{margin:0 0 6px;font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.1em}
ul{list-style:none;margin:0;padding:0}
li{display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:3px 0;border-bottom:1px solid #23232f}
code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;word-break:break-all}
.muted{color:var(--muted);font-size:12px;margin:14px 0 0}
.lists{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px}
.panel{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px}
.panel li{font-size:13px;padding:5px 0}
.langbar{height:7px;border-radius:999px;background:linear-gradient(90deg,var(--cyan),#8a7dff);margin-top:4px}
footer{text-align:center;color:var(--muted);font-size:12px;margin-top:34px}
@media(max-width:560px){.two-col{grid-template-columns:1fr}.stats{gap:14px}}
@media print{body{background:#fff;color:#111}.card,.award,.panel{border-color:#ccc;background:#fff}}
"""


def render_html(data: dict) -> str:
    esc = html.escape
    totals = data["totals"]
    max_commits = max(repo["commits"] for repo in data["repos"]) or 1
    award_cards = "".join(
        f'<article class="award"><h3>{esc(award["title"])}</h3>'
        f'<p class="value">{esc(award["value"])}</p>'
        f'<p class="detail">{esc(award.get("detail", ""))}</p></article>'
        for award in data["awards"]
    )
    repo_cards = []
    for repo in data["repos"]:
        percent = round(repo["commits"] / max_commits * 100)
        files_items = "".join(
            f'<li><code>{esc(item["name"])}</code><span>{_fmt(item["count"])}×</span></li>'
            for item in repo["files"][:3]
        )
        lang_items = "".join(
            f'<li><span>{esc(item["name"])}</span><span>+{_fmt(item["lines"])}</span></li>'
            for item in repo["languages"][:3]
        )
        repo_cards.append(
            f'<article class="card repo"><header><h3>{esc(repo["name"])}</h3>'
            f'<span class="pill">{_fmt(repo["commits"])} commits</span></header>'
            f'<div class="bar"><span style="width:{percent}%"></span></div>'
            f'<dl class="stats">'
            f'<div><dt>Agregadas</dt><dd class="add">+{_fmt(repo["additions"])}</dd></div>'
            f'<div><dt>Borradas</dt><dd class="del">-{_fmt(repo["deletions"])}</dd></div>'
            f'</dl>'
            f'<div class="two-col">'
            f'<div><h4>Top archivos</h4><ul>{files_items}</ul></div>'
            f'<div><h4>Lenguajes</h4><ul>{lang_items}</ul></div>'
            f'</div>'
            f'<p class="muted">{esc(repo["first"]["date"])} → {esc(repo["last"]["date"])} · '
            f'pico {esc(repo["busiest_day"]["date"])} ({_fmt(repo["busiest_day"]["commits"])}) · '
            f'hora {repo["busiest_hour"]["hour"]:02d}:00</p></article>'
        )
    top_files = "".join(
        f'<li><code>{esc(item["name"])}</code><span>{_fmt(item["count"])}×</span></li>'
        for item in data["top_files"][:6]
    )
    max_lines = data["languages"][0]["lines"] if data["languages"] else 1
    max_lines = max_lines or 1
    languages = "".join(
        f'<li><span>{esc(item["name"])}</span><span>+{_fmt(item["lines"])}</span>'
        f'<div class="langbar" style="width:{max(4, round(item["lines"] / max_lines * 100))}%"></div></li>'
        for item in data["languages"][:6]
    )
    commit_types = "".join(
        f'<li><span>{esc(item["name"])}</span><span>{_fmt(item["count"])}</span></li>'
        for item in data["commit_types"][:6]
    )
    return f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="author" content="Gato Rojo Lab">
<link rel="author" href="https://gatorojolab.com">
<title>miau-local-year {esc(str(data['year']))}</title>
<style>{HTML_STYLE}</style>
</head>
<body>
<main class="wrap">
  <section class="hero">
    <div class="kicker">miau-local-year</div>
    <h1>miau-local-year {esc(str(data['year']))}</h1>
    <p>{_fmt(totals['commits'])} commits en {_fmt(totals['repos'])} repos · {_fmt(totals['active_days'])} días activos</p>
    <p class="by">Creado por <a href="https://gatorojolab.com">Gato Rojo Lab</a></p>
  </section>
  <section class="totals">
    <div class="total"><b>{_fmt(totals['commits'])}</b><span>Commits</span></div>
    <div class="total add"><b>+{_fmt(totals['additions'])}</b><span>Líneas agregadas</span></div>
    <div class="total del"><b>-{_fmt(totals['deletions'])}</b><span>Líneas borradas</span></div>
    <div class="total"><b>{_fmt(totals['repos'])}</b><span>Repos</span></div>
    <div class="total"><b>{_fmt(totals['authors'])}</b><span>Autores</span></div>
  </section>
  <h2>Premios del año</h2>
  <section class="awards">{award_cards}</section>
  <h2>Repos</h2>
  <section class="repos">{''.join(repo_cards)}</section>
  <h2>Detalle</h2>
  <section class="lists">
    <div class="panel"><h4>Archivos más tocados</h4><ul>{top_files}</ul></div>
    <div class="panel"><h4>Lenguajes</h4><ul>{languages}</ul></div>
    <div class="panel"><h4>Tipos de commit</h4><ul>{commit_types}</ul></div>
  </section>
  <footer>Creado por <a href="https://gatorojolab.com">Gato Rojo Lab</a> · Generado con <code>miau-local-year</code> · {esc(data['generated_at'])}</footer>
</main>
</body>
</html>
"""


def _atomic_write_text(path: Path, content: str) -> None:
    path = path.expanduser()
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_name(f".{path.name}.tmp-{os.getpid()}")
    try:
        temp.write_text(content, encoding="utf-8")
        os.replace(temp, path)
    finally:
        temp.unlink(missing_ok=True)


def serve_html(content: str, port: int, host: str = "127.0.0.1") -> None:
    payload = content.encode("utf-8")

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self) -> None:
            if self.path.split("?", 1)[0] in {"", "/", "/index.html"}:
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(payload)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(payload)
            else:
                self.send_error(404)

        def log_message(self, format: str, *args: object) -> None:
            return

    server = HTTPServer((host, port), Handler)
    print(f"Wrapped servido en http://{host}:{port} (Ctrl+C para detener)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="miau-local-year",
        description="Recap tipo Spotify Wrapped del trabajo Git del año, en terminal y web.",
    )
    parser.add_argument("paths", nargs="*", help="Repos o directorios con repos (por defecto: directorio actual)")
    parser.add_argument("--year", type=int, help="Año a resumir (por defecto: año actual)")
    parser.add_argument("--json", action="store_true", help="Imprimir el informe como JSON")
    parser.add_argument("--html", type=Path, metavar="FILE", help="Guardar un HTML autocontenido")
    parser.add_argument("--serve", action="store_true", help="Servir el HTML en 127.0.0.1")
    parser.add_argument("--port", type=int, default=8765, help="Puerto para --serve (por defecto: 8765)")
    parser.add_argument("--no-color", action="store_true", help="Desactivar colores en la terminal")
    parser.add_argument("--version", action="version", version=f"%(prog)s {__version__}")
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    try:
        year = args.year if args.year is not None else datetime.now().year
        if not 1970 <= year <= 2100:
            raise ValueError("--year debe estar entre 1970 y 2100")
        if args.serve and not 1024 <= args.port <= 65535:
            raise ValueError("--port debe estar entre 1024 y 65535")
        data = build_wrapped(discover_repos(args.paths), year)
        html_content = render_html(data)
        if args.html:
            _atomic_write_text(args.html, html_content)
        if args.json:
            print(json.dumps(data, ensure_ascii=False, indent=2))
        else:
            color = not args.no_color and not os.environ.get("NO_COLOR") and sys.stdout.isatty()
            print(render_text(data, color=color), end="")
        if args.html:
            print(f"Wrapped guardado en {args.html.expanduser()}")
        if args.serve:
            serve_html(html_content, args.port)
        return 0
    except (OSError, RuntimeError, ValueError) as exc:
        print(f"miau-local-year: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
