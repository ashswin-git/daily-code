#!/usr/bin/env python3
"""Day 72: GitHub Repository Analyzer.

Give it any public repo (owner/name or a GitHub URL) and get a quick health
report: stars, forks, issues, languages, top contributors, latest release,
recent commit activity and a simple health score.

Uses the public GitHub REST API. Works without a token (60 requests/hour);
set GITHUB_TOKEN in .env for a higher limit.
"""
import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone

API = "https://api.github.com"


def load_env(path=".env"):
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), path)
    for p in (path, here):
        if os.path.isfile(p):
            with open(p, encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if line and not line.startswith("#") and "=" in line:
                        k, v = line.split("=", 1)
                        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))
            return


def parse_repo(text):
    text = text.strip().rstrip("/")
    m = re.search(r"github\.com[/:]([^/\s]+)/([^/\s]+?)(?:\.git)?$", text)
    if m:
        return m.group(1), m.group(2)
    m = re.fullmatch(r"([\w.-]+)/([\w.-]+)", text)
    if m:
        return m.group(1), m.group(2)
    raise ValueError("use owner/name or a github.com URL, got: " + text)


def get(path, token=None):
    req = urllib.request.Request(API + path, headers={
        "Accept": "application/vnd.github+json",
        "User-Agent": "daily-code-repo-analyzer",
    })
    if token:
        req.add_header("Authorization", "Bearer " + token)
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            body = r.read().decode("utf-8")
            return json.loads(body) if body else None
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        if e.code == 403:
            raise SystemExit("GitHub rate limit hit. Add GITHUB_TOKEN to .env and retry.")
        raise SystemExit(f"GitHub API error {e.code} on {path}")
    except urllib.error.URLError as e:
        raise SystemExit(f"Network error: {e.reason}")


def days_ago(iso):
    if not iso:
        return None
    t = datetime.strptime(iso, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
    return (datetime.now(timezone.utc) - t).days


def bar(pct, width=20):
    filled = round(pct / 100 * width)
    return "#" * filled + "." * (width - filled)


def health_score(info, has_readme, has_license, release, pushed_days):
    score, notes = 0, []
    checks = [
        (bool(info.get("description")), 10, "has a description"),
        (has_readme, 20, "has a README"),
        (has_license, 15, "has a license"),
        (bool(info.get("topics")), 10, "has topics"),
        (pushed_days is not None and pushed_days <= 30, 25, "pushed in the last 30 days"),
        (release is not None, 10, "has a release"),
        (not info.get("archived"), 10, "not archived"),
    ]
    for ok, pts, label in checks:
        if ok:
            score += pts
        else:
            notes.append("missing: " + label)
    return score, notes


def analyze(owner, name, token=None):
    info = get(f"/repos/{owner}/{name}", token)
    if not info:
        raise SystemExit(f"Repo {owner}/{name} not found (or private).")
    full = info["full_name"]
    langs = get(f"/repos/{full}/languages", token) or {}
    contributors = get(f"/repos/{full}/contributors?per_page=5", token) or []
    release = get(f"/repos/{full}/releases/latest", token)
    readme = get(f"/repos/{full}/readme", token)
    commits = get(f"/repos/{full}/commits?per_page=5", token) or []
    pushed = days_ago(info.get("pushed_at"))
    score, notes = health_score(info, readme is not None, bool(info.get("license")), release, pushed)
    total = sum(langs.values()) or 1
    return {
        "repo": full,
        "url": info["html_url"],
        "description": info.get("description") or "",
        "stars": info["stargazers_count"],
        "forks": info["forks_count"],
        "watchers": info.get("subscribers_count", 0),
        "open_issues": info["open_issues_count"],
        "default_branch": info["default_branch"],
        "license": (info.get("license") or {}).get("spdx_id") or "none",
        "topics": info.get("topics", []),
        "created": (info.get("created_at") or "")[:10],
        "pushed_days_ago": pushed,
        "size_kb": info.get("size", 0),
        "archived": info.get("archived", False),
        "languages": {k: round(v * 100 / total, 1) for k, v in
                      sorted(langs.items(), key=lambda kv: -kv[1])[:6]},
        "top_contributors": [(c.get("login"), c.get("contributions")) for c in contributors[:5]],
        "latest_release": release.get("tag_name") if release else None,
        "recent_commits": [c["commit"]["message"].splitlines()[0][:70] for c in commits],
        "health_score": score,
        "health_notes": notes,
    }


def print_report(r):
    line = "=" * 56
    print(line)
    print(f" {r['repo']}")
    if r["description"]:
        print(f" {r['description'][:100]}")
    print(line)
    print(f" Stars {r['stars']:,}   Forks {r['forks']:,}   Watchers {r['watchers']:,}   Open issues {r['open_issues']:,}")
    print(f" License {r['license']}   Branch {r['default_branch']}   Size {r['size_kb']:,} KB")
    print(f" Created {r['created']}   Last push {r['pushed_days_ago']} day(s) ago")
    if r["topics"]:
        print(" Topics: " + ", ".join(r["topics"][:8]))
    if r["languages"]:
        print("\n Languages")
        for lang, pct in r["languages"].items():
            print(f"  {lang:<14} {bar(pct)} {pct:5.1f}%")
    if r["top_contributors"]:
        print("\n Top contributors")
        for login, n in r["top_contributors"]:
            print(f"  {login:<24} {n} commits")
    print(f"\n Latest release: {r['latest_release'] or 'none'}")
    if r["recent_commits"]:
        print("\n Recent commits")
        for msg in r["recent_commits"]:
            print("  - " + msg)
    print(f"\n Health score: {r['health_score']}/100  [{bar(r['health_score'])}]")
    for n in r["health_notes"]:
        print("  " + n)
    print(f"\n {r['url']}")


def main():
    load_env()
    ap = argparse.ArgumentParser(description="Analyze a public GitHub repository.")
    ap.add_argument("repo", nargs="+", help="owner/name or GitHub URL (one or more)")
    ap.add_argument("--json", action="store_true", help="print raw JSON instead of a report")
    args = ap.parse_args()
    token = os.environ.get("GITHUB_TOKEN") or None
    results = []
    for item in args.repo:
        try:
            owner, name = parse_repo(item)
        except ValueError as e:
            print(e, file=sys.stderr)
            continue
        results.append(analyze(owner, name, token))
    if args.json and results:
        print(json.dumps(results if len(results) > 1 else results[0], indent=2))
    else:
        for i, r in enumerate(results):
            if i:
                print()
            print_report(r)
    return 0 if results else 1


if __name__ == "__main__":
    sys.exit(main())
