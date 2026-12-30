#!/usr/bin/env python3
"""Prepare a semantic patch release for the tabletalk GitHub workflow."""

from __future__ import annotations

import argparse
import datetime as dt
import re
import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
PACKAGE = ROOT / "tabletalk-app" / "package.blood"
SERVER_PACKAGE = ROOT / "tabletalk-server" / "package.blood"
CHANGELOG = ROOT / "CHANGELOG.md"


def version_tuple(value: str) -> tuple[int, int, int]:
    match = re.fullmatch(r"v?(\d+)\.(\d+)\.(\d+)", value.strip())
    if not match:
        raise ValueError(f"invalid semantic version: {value}")
    return tuple(int(part) for part in match.groups())


def version_text(value: tuple[int, int, int]) -> str:
    return ".".join(str(part) for part in value)


def versions_in(text: str) -> list[tuple[int, int, int]]:
    return [version_tuple(match) for match in re.findall(r"(?<![\w.])v?\d+\.\d+\.\d+(?![\w.])", text)]


def git_versions() -> list[tuple[int, int, int]]:
    result = subprocess.run(
        ["git", "tag", "--list"],
        cwd=ROOT,
        check=True,
        text=True,
        capture_output=True,
    )
    values: list[tuple[int, int, int]] = []
    for line in result.stdout.splitlines():
        try:
            values.append(version_tuple(line))
        except ValueError:
            continue
    return values


def commit_summary() -> list[str]:
    tags = subprocess.run(
        ["git", "tag", "--sort=-v:refname"],
        cwd=ROOT,
        check=True,
        text=True,
        capture_output=True,
    ).stdout.splitlines()
    args = ["git", "log", "--pretty=format:- %s"]
    if tags:
        args.append(f"{tags[0]}..HEAD")
    result = subprocess.run(args, cwd=ROOT, check=True, text=True, capture_output=True)
    lines = [line.strip() for line in result.stdout.splitlines() if line.strip()]
    return lines or ["- 持续改进项目功能和文档。"]


def unreleased_section(text: str) -> tuple[str | None, str]:
    match = re.search(r"(?ms)^##\s+(?:\[?Unreleased\]?|未发布)\s*\n(.*?)(?=^##\s+|\Z)", text)
    if not match:
        return None, text
    body = match.group(1).strip()
    replacement = ""
    return (body if body and body != "- 等待下一次发布。" else None), text[: match.start()] + replacement + text[match.end() :]


def prepare(requested: str | None) -> tuple[str, str]:
    package_text = PACKAGE.read_text(encoding="utf-8")
    server_package_text = SERVER_PACKAGE.read_text(encoding="utf-8")
    changelog_text = CHANGELOG.read_text(encoding="utf-8")
    package_match = re.search(r'(?m)^\s*version:\s*"([^"]+)"', package_text)
    if not package_match:
        raise RuntimeError("package.blood does not contain a version")

    candidates = [version_tuple(package_match.group(1))]
    candidates.extend(version_tuple(v) for v in re.findall(r"(?m)^## (v?\d+\.\d+\.\d+) ", changelog_text))
    candidates.extend(git_versions())
    current = max(candidates)
    target = version_tuple(requested) if requested else (current[0], current[1], current[2] + 1)
    tag = version_text(target)
    if target <= current:
        raise RuntimeError(f"release version {tag} is not greater than current {version_text(current)}")
    if tag in {line.strip() for line in subprocess.run(["git", "tag", "--list"], cwd=ROOT, check=True, text=True, capture_output=True).stdout.splitlines()}:
        raise RuntimeError(f"tag already exists: {tag}")

    package_text = package_text[: package_match.start(1)] + tag + package_text[package_match.end(1) :]
    CHANGELOG.write_text(changelog_text, encoding="utf-8")
    body, changelog_text = unreleased_section(changelog_text)
    if body is None:
        body = "\n".join(commit_summary())
    now = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    entry = f"## {tag} - {now}\n\n{body.strip()}\n\n"
    marker = "# Changelog\n\n"
    if not changelog_text.startswith(marker):
        raise RuntimeError("CHANGELOG.md must start with '# Changelog'")
    changelog_text = marker + entry + changelog_text[len(marker) :]
    PACKAGE.write_text(package_text, encoding="utf-8")
    server_match = re.search(r'(?m)^\s*version:\s*"([^"]+)"', server_package_text)
    if not server_match:
        raise RuntimeError("tabletalk-server/package.blood does not contain a version")
    server_package_text = server_package_text[: server_match.start(1)] + tag + server_package_text[server_match.end(1) :]
    SERVER_PACKAGE.write_text(server_package_text, encoding="utf-8")
    CHANGELOG.write_text(changelog_text, encoding="utf-8")
    notes = ROOT / "release-notes.md"
    notes.write_text(f"# tabletalk {tag}\n\n{body.strip()}\n", encoding="utf-8")
    return tag, str(notes)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--version", help="explicit version, without or with a leading v")
    parser.add_argument("--existing-tag")
    parser.add_argument("--github-output", help="GitHub Actions output file")
    args = parser.parse_args()
    if args.existing_tag:
        tag = version_text(version_tuple(args.existing_tag))
        if tag != args.existing_tag or f'version: "{tag}"' not in PACKAGE.read_text() or f'version: "{tag}"' not in SERVER_PACKAGE.read_text():
            raise RuntimeError("version and tag mismatch")
        section = re.search(r"(?ms)^## " + re.escape(tag) + r" - [^\n]+\n(.*?)(?=^## |\Z)", CHANGELOG.read_text())
        if not section or not section[1].strip():
            raise RuntimeError("missing changelog entry")
        notes = ROOT / "release-notes.md"
        notes.write_text(f"# tabletalk {tag}\n\n{section[1].strip()}\n", encoding="utf-8")
    else:
        tag, notes = prepare(args.version)
    if args.github_output:
        with Path(args.github_output).open("a", encoding="utf-8") as output:
            output.write(f"tag={tag}\nversion={tag}\nnotes={notes}\n")
    print(f"Prepared release {tag}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
