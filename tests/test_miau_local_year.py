from __future__ import annotations

import json
import os
from pathlib import Path
import subprocess

import pytest

import miau_local_year


def _git(repo: Path, *args: str, date: str | None = None, author: str = "Ada") -> None:
    env = {
        **os.environ,
        "GIT_AUTHOR_NAME": author,
        "GIT_AUTHOR_EMAIL": f"{author.lower()}@example.test",
        "GIT_COMMITTER_NAME": author,
        "GIT_COMMITTER_EMAIL": f"{author.lower()}@example.test",
    }
    if date:
        env["GIT_AUTHOR_DATE"] = date
        env["GIT_COMMITTER_DATE"] = date
    subprocess.run(
        [
            "git",
            "-C",
            str(repo),
            "-c",
            "commit.gpgsign=false",
            "-c",
            "user.name=Test",
            "-c",
            "user.email=test@example.test",
            *args,
        ],
        check=True,
        capture_output=True,
        text=True,
        env=env,
    )


def _init_repo(path: Path) -> Path:
    path.mkdir(parents=True)
    subprocess.run(["git", "init", "-q", str(path)], check=True, capture_output=True)
    return path


def _commit(repo: Path, files: dict[str, str], message: str, date: str, author: str = "Ada") -> None:
    for name, content in files.items():
        target = repo / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(content, encoding="utf-8")
    _git(repo, "add", "-A", date=date, author=author)
    _git(repo, "commit", "-q", "-m", message, date=date, author=author)


@pytest.fixture
def repos(tmp_path: Path) -> Path:
    root = tmp_path / "workspace"
    root.mkdir()
    repo_a = _init_repo(root / "alpha")
    _commit(repo_a, {"app.py": "a\nb\n", "README.md": "hi\n"}, "feat: base", "2026-03-07T12:00:00+0000")
    _commit(repo_a, {"app.py": "a\nb\nc\nd\n"}, "fix: bug", "2026-03-08T13:00:00+0000")
    _commit(repo_a, {"notes.md": "nota\n"}, "docs: notes", "2026-03-10T14:00:00+0000", author="Bob")
    repo_b = _init_repo(root / "beta")
    _commit(repo_b, {"old.txt": "viejo\n"}, "feat: old", "2025-12-31T12:00:00+0000")
    _commit(repo_b, {"lib.ts": "export const x = 1;\n"}, "feat: <b>hola</b>", "2026-03-11T15:00:00+0000")
    (root / "no-es-repo").mkdir()
    return root


def test_discover_repos_scans_children_and_direct_path(repos: Path):
    found = miau_local_year.discover_repos([str(repos)])
    assert [repo.name for repo in found] == ["alpha", "beta"]
    direct = miau_local_year.discover_repos([str(repos / "alpha"), str(repos / "alpha")])
    assert [repo.name for repo in direct] == ["alpha"]
    with pytest.raises(ValueError):
        miau_local_year.discover_repos([str(repos / "inexistente")])


def test_build_wrapped_aggregates_year_only(repos: Path):
    data = miau_local_year.build_wrapped(miau_local_year.discover_repos([str(repos)]), 2026)
    totals = data["totals"]
    assert totals["repos"] == 2
    assert totals["commits"] == 4
    assert totals["additions"] == 7
    assert totals["deletions"] == 0
    assert totals["authors"] == 2
    assert totals["active_days"] == 4
    assert [repo["name"] for repo in data["repos"]] == ["alpha", "beta"]
    assert data["repos"][0]["commits"] == 3
    assert data["repos"][0]["busiest_day"] == {"date": "2026-03-07", "commits": 1}
    assert data["busiest_day"] == {"date": "2026-03-07", "commits": 1}
    assert data["longest_streak"] == {"start": "2026-03-07", "end": "2026-03-08", "days": 2}
    assert data["top_files"][0] == {"name": "alpha/app.py", "count": 2}
    languages = {item["name"]: item["lines"] for item in data["languages"]}
    assert languages["Python"] == 4
    types = {item["name"]: item["count"] for item in data["commit_types"]}
    assert types == {"feat": 2, "docs": 1, "fix": 1}
    awards = {award["title"]: award for award in data["awards"]}
    assert awards["Repo estrella"]["value"] == "alpha"
    assert "2026-03-07" in awards["Primer commit"]["value"]
    assert "2026-03-11" in awards["Último commit"]["value"]


def test_build_wrapped_empty_year_raises(repos: Path):
    with pytest.raises(ValueError):
        miau_local_year.build_wrapped(miau_local_year.discover_repos([str(repos)]), 1999)


def test_renders_text_and_html(repos: Path):
    data = miau_local_year.build_wrapped(miau_local_year.discover_repos([str(repos)]), 2026)
    plain = miau_local_year.render_text(data, color=False)
    assert "\x1b[" not in plain
    assert "miau-local-year 2026" in plain
    assert "Gato Rojo Lab" in plain
    assert "https://gatorojolab.com" in plain
    assert "_,---._" in plain
    assert "hjw" in plain
    assert "alpha" in plain
    assert "Repo estrella" in plain
    colored = miau_local_year.render_text(data, color=True)
    assert "\x1b[" in colored
    page = miau_local_year.render_html(data)
    assert page.startswith("<!DOCTYPE html>")
    assert "miau-local-year 2026" in page
    assert "Gato Rojo Lab" in page
    assert 'href="https://gatorojolab.com"' in page
    assert "alpha" in page
    assert "&lt;b&gt;hola&lt;/b&gt;" in page
    assert "<b>hola</b>" not in page


def test_cli_json_and_html(repos: Path, tmp_path: Path, capsys):
    assert miau_local_year.main([str(repos), "--year", "2026", "--json"]) == 0
    data = json.loads(capsys.readouterr().out)
    assert data["totals"]["commits"] == 4
    output = tmp_path / "wrapped.html"
    assert miau_local_year.main([str(repos), "--year", "2026", "--html", str(output)]) == 0
    captured = capsys.readouterr()
    assert "Wrapped guardado en" in captured.out
    assert "miau-local-year 2026" in captured.out
    assert output.read_text(encoding="utf-8").startswith("<!DOCTYPE html>")
    assert miau_local_year.main([str(repos), "--year", "1999"]) == 2
