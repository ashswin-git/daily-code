#!/usr/bin/env python3
"""Day 74: GitHub Star Counter.

Count GitHub stars fast:
  * a user or org  -> total stars across all public repos + top repos
  * a single repo  -> stars, forks, watchers, stars per year
Compare several targets side by side as a leaderboard.

Uses the public GitHub REST API. Works without a token (60 requests/hour);
set GITHUB_TOKEN in .env for a higher limit.
"""
import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from datetime import date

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


def get(path, token=None):
    req = urllib.request.Request(API + path, headers={
        "Accept": "application/vnd.github+json",
        "User-Agent": "daily-code-star-counter",
    })
    if token:
        req.add_header("Authorization", "Bearer " + token)
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return json.loads(r.read().decode("utf-8") or "null")
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        if e.code in (403, 429):
            sys.exit("GitHub rate limit hit. Add GITHUB_TOKEN to .env and try again.")
        raise
    except urllib.error.URLError as e:
        sys.exit(f"Network error: {e.reason}")


def parse_target(text):
    """Return 'owner' or 'owner/repo' from a name, @name or github.com URL."""
    text = text.strip().rstrip("/")
    if "github.com/" in text:
        text = text.split("github.com/", 1)[1]
    parts = [p for p in text.lstrip("@").split("/") if p][:2]
    if parts and parts[-1].endswith(".git"):
        parts[-1] = parts[-1][:-4]
    return "/".join(parts)


def short(n):
    if n >= 1_000_000:
        return f"{n / 1_000_000:.1f}M"
    if n >= 1_000:
        return f"{n / 1_000:.1f}k"
    return str(n)


def count_owner(owner, token, include_forks=False):
    user = get(f"/users/{owner}", token)
    if not user:
        return None
    repos, page = [], 1
    while True:
        batch = get(f"/users/{owner}/repos?per_page=100&page={page}&type=owner", token) or []
        repos += batch
        if len(batch) < 100:
            break
        page += 1
    if not include_forks:
        repos = [r for r in repos if not r.get("fork")]
    repos.sort(key=lambda r: r.get("stargazers_count", 0), reverse=True)
    return {
        "kind": "owner",
        "name": user["login"],
        "type": user.get("type", "User"),
        "repos": len(repos),
        "stars": sum(r.get("stargazers_count", 0) for r in repos),
        "forks": sum(r.get("forks_count", 0) for r in repos),
        "starred_repos": sum(1 for r in repos if r.get("stargazers_count", 0) > 0),
        "top": [{"name": r["name"], "stars": r.get("stargazers_count", 0),
                 "language": r.get("language") or "-"} for r in repos],
    }


def count_repo(full, token):
    repo = get(f"/repos/{full}", token)
    if not repo:
        return None
    stars = repo.get("stargazers_count", 0)
    created = repo.get("created_at", "")[:10]
    years = 1.0
    if created:
        days = (date.today() - date.fromisoformat(created)).days
        years = max(days / 365.25, 1 / 12)
    return {
        "kind": "repo",
        "name": repo["full_name"],
        "stars": stars,
        "forks": repo.get("forks_count", 0),
        "watchers": repo.get("subscribers_count", 0),
        "open_issues": repo.get("open_issues_count", 0),
        "language": repo.get("language") or "-",
        "created": created,
        "stars_per_year": round(stars / years),
    }


def bar(value, best, width=20):
    filled = round(width * value / best) if best else 0
    return "#" * filled + "." * (width - filled)


def print_result(res, top):
    line = "=" * 52
    print(line)
    if res["kind"] == "owner":
        print(f" @{res['name']}  ({res['type']})")
        print(line)
        print(f" Total stars  {res['stars']:,}   ({short(res['stars'])})")
        print(f" Repos {res['repos']}   with stars {res['starred_repos']}   forks {res['forks']:,}")
        shown = res["top"][:top]
        if shown:
            best = shown[0]["stars"]
            print(f"\n Top {len(shown)} repos")
            for r in shown:
                print(f"  {bar(r['stars'], best, 12)} {r['stars']:>7,}  {r['name'][:26]:<26} {r['language']}")
    else:
        print(f" {res['name']}  ({res['language']})")
        print(line)
        print(f" Stars {res['stars']:,}   Forks {res['forks']:,}   Watchers {res['watchers']:,}   Open issues {res['open_issues']:,}")
        ratio = res["stars"] / res["forks"] if res["forks"] else res["stars"]
        print(f" Created {res['created']}   ~{short(res['stars_per_year'])} stars/year   {ratio:.1f} stars per fork")
    print(line)


def print_board(results):
    results = sorted(results, key=lambda r: r["stars"], reverse=True)
    best = results[0]["stars"] if results else 0
    print("\n Leaderboard")
    for i, r in enumerate(results, 1):
        medal = {1: "1st", 2: "2nd", 3: "3rd"}.get(i, f"{i}th")
        print(f"  {medal:<4} {r['name'][:28]:<28} {bar(r['stars'], best)} {short(r['stars']):>6}")


def main():
    load_env()
    ap = argparse.ArgumentParser(description="Count GitHub stars for users, orgs or repos.")
    ap.add_argument("targets", nargs="+", help="username, org, owner/repo or a github.com URL")
    ap.add_argument("--top", type=int, default=5, help="top repos to show for a user (default 5)")
    ap.add_argument("--forks", action="store_true", help="include forked repos in user totals")
    ap.add_argument("--json", action="store_true", help="print JSON instead of a report")
    args = ap.parse_args()
    token = os.environ.get("GITHUB_TOKEN") or None

    results = []
    for raw in args.targets:
        target = parse_target(raw)
        if not target:
            print(f"Skipping empty target: {raw!r}", file=sys.stderr)
            continue
        res = count_repo(target, token) if "/" in target else count_owner(target, token, args.forks)
        if res is None:
            print(f"Not found on GitHub: {target}", file=sys.stderr)
            continue
        results.append(res)

    if not results:
        sys.exit(1)
    if args.json:
        for r in results:
            if r["kind"] == "owner":
                r["top"] = r["top"][:args.top]
        print(json.dumps(results if len(results) > 1 else results[0], indent=2))
        return
    for r in results:
        print_result(r, args.top)
    if len(results) > 1:
        print_board(results)


if __name__ == "__main__":
    main()
