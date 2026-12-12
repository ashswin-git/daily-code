#!/usr/bin/env python3
"""Day 73: GitHub Profile Analyzer.

Give it any GitHub username and get a quick profile report: bio, followers,
account age, public repos, total stars and forks, top languages, most-starred
repos, recent activity and a simple profile score out of 100.

Uses the public GitHub REST API. Works without a token (60 requests/hour);
set GITHUB_TOKEN in .env for a higher limit.
"""
import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from collections import Counter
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


def get(path, token=None):
    req = urllib.request.Request(API + path, headers={
        "Accept": "application/vnd.github+json",
        "User-Agent": "daily-code-profile-analyzer",
    })
    if token:
        req.add_header("Authorization", "Bearer " + token)
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return json.loads(r.read().decode("utf-8") or "null")
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        if e.code == 403:
            sys.exit("GitHub rate limit hit. Add GITHUB_TOKEN to .env and try again.")
        raise


def clean_user(text):
    text = text.strip().rstrip("/")
    if "github.com/" in text:
        text = text.split("github.com/", 1)[1].split("/")[0]
    return text.lstrip("@")


def days_since(iso):
    if not iso:
        return None
    dt = datetime.strptime(iso, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
    return (datetime.now(timezone.utc) - dt).days


def fetch_repos(user, token, limit_pages=5):
    repos = []
    for page in range(1, limit_pages + 1):
        batch = get(f"/users/{user}/repos?per_page=100&page={page}&sort=pushed", token) or []
        repos.extend(batch)
        if len(batch) < 100:
            break
    return repos


def analyze(user, token=None):
    profile = get(f"/users/{user}", token)
    if not profile:
        raise ValueError(f"user not found: {user}")
    repos = fetch_repos(user, token)
    own = [r for r in repos if not r.get("fork")]
    stars = sum(r.get("stargazers_count", 0) for r in own)
    forks = sum(r.get("forks_count", 0) for r in own)
    langs = Counter(r["language"] for r in own if r.get("language"))
    top = sorted(own, key=lambda r: (r.get("stargazers_count", 0), r.get("pushed_at") or ""), reverse=True)[:5]
    active_30 = sum(1 for r in own if (days_since(r.get("pushed_at")) or 9999) <= 30)
    events = get(f"/users/{user}/events/public?per_page=30", token) or []
    event_types = Counter(e.get("type", "?").replace("Event", "") for e in events)

    checks = {
        "has name": bool(profile.get("name")),
        "has bio": bool(profile.get("bio")),
        "has avatar": "gravatar" not in (profile.get("avatar_url") or ""),
        "has location": bool(profile.get("location")),
        "has website/blog": bool(profile.get("blog")),
        "5+ original repos": len(own) >= 5,
        "repo pushed in last 30 days": active_30 > 0,
        "has a profile README repo": any(r["name"].lower() == user.lower() for r in repos),
        "repos have descriptions": bool(own) and sum(1 for r in own if r.get("description")) >= len(own) / 2,
        "10+ followers": profile.get("followers", 0) >= 10,
    }
    score = sum(10 for ok in checks.values() if ok)

    return {
        "login": profile["login"],
        "name": profile.get("name"),
        "bio": profile.get("bio"),
        "location": profile.get("location"),
        "blog": profile.get("blog"),
        "followers": profile.get("followers", 0),
        "following": profile.get("following", 0),
        "public_repos": profile.get("public_repos", 0),
        "original_repos": len(own),
        "forked_repos": len(repos) - len(own),
        "total_stars": stars,
        "total_forks": forks,
        "account_age_days": days_since(profile.get("created_at")),
        "active_repos_30d": active_30,
        "top_languages": langs.most_common(6),
        "top_repos": [{"name": r["name"], "stars": r.get("stargazers_count", 0),
                       "language": r.get("language"), "description": r.get("description")} for r in top],
        "recent_events": event_types.most_common(5),
        "score": score,
        "missing": [k for k, ok in checks.items() if not ok],
        "url": profile.get("html_url"),
    }


def bar(n, total, width=20):
    filled = round(width * n / total) if total else 0
    return "#" * filled + "." * (width - filled)


def print_report(d):
    line = "=" * 56
    print(line)
    print(f" @{d['login']}" + (f"  ({d['name']})" if d["name"] else ""))
    if d["bio"]:
        print(f" {d['bio'][:70]}")
    print(line)
    age = d["account_age_days"] or 0
    print(f" Followers {d['followers']}   Following {d['following']}   Account age {age // 365}y {age % 365}d")
    print(f" Repos {d['public_repos']} ({d['original_repos']} original, {d['forked_repos']} forks)")
    print(f" Total stars {d['total_stars']}   Total forks {d['total_forks']}   Active (30d) {d['active_repos_30d']}")
    if d["location"] or d["blog"]:
        print(f" {d['location'] or ''}  {d['blog'] or ''}".rstrip())

    total = sum(n for _, n in d["top_languages"])
    if total:
        print("\n Top languages (by repo count)")
        for lang, n in d["top_languages"]:
            print(f"  {lang:<14} {bar(n, total)} {n}")

    if d["top_repos"]:
        print("\n Top repos")
        for r in d["top_repos"]:
            print(f"  * {r['stars']:<5} {r['name'][:30]:<30} {r['language'] or ''}")

    if d["recent_events"]:
        print("\n Recent public activity (last 30 events)")
        print("  " + ", ".join(f"{t} x{n}" for t, n in d["recent_events"]))

    print(f"\n Profile score: {d['score']}/100  [{bar(d['score'], 100)}]")
    if d["missing"]:
        print(" Quick wins: " + ", ".join(d["missing"]))
    print(f" {d['url']}")
    print(line)


def main():
    load_env()
    ap = argparse.ArgumentParser(description="Analyze one or more GitHub profiles.")
    ap.add_argument("users", nargs="+", help="username, @username or github.com/username")
    ap.add_argument("--json", action="store_true", help="print raw JSON instead of a report")
    args = ap.parse_args()
    token = os.environ.get("GITHUB_TOKEN") or None

    results, failed = [], False
    for raw in args.users:
        try:
            data = analyze(clean_user(raw), token)
        except (ValueError, urllib.error.URLError) as e:
            print(f"error: {e}", file=sys.stderr)
            failed = True
            continue
        results.append(data)
        if not args.json:
            print_report(data)
    if args.json:
        print(json.dumps(results if len(results) != 1 else results[0], indent=2))
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
