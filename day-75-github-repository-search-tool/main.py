#!/usr/bin/env python3
"""Day 75: GitHub Repository Search Tool.

Search public GitHub repositories from the terminal with friendly filters:
language, minimum stars, topic, owner, recently pushed, and sort order.

Uses the GitHub Search API. Works without a token (10 searches/minute);
set GITHUB_TOKEN in .env for a higher limit.
"""
import argparse
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone

API = "https://api.github.com/search/repositories"
SORTS = ("best", "stars", "forks", "updated")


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


def build_query(args):
    """Turn CLI filters into a GitHub search query string."""
    parts = [" ".join(args.keywords)] if args.keywords else []
    if args.language:
        parts.append(f"language:{args.language}")
    if args.min_stars:
        parts.append(f"stars:>={args.min_stars}")
    for t in args.topic or []:
        parts.append(f"topic:{t}")
    if args.user:
        parts.append(f"user:{args.user.lstrip('@')}")
    if args.pushed_days:
        since = date.today() - timedelta(days=args.pushed_days)
        parts.append(f"pushed:>={since.isoformat()}")
    if args.created_after:
        parts.append(f"created:>={args.created_after}")
    if not args.forks:
        parts.append("fork:false")
    if args.no_archived:
        parts.append("archived:false")
    q = " ".join(p for p in parts if p).strip()
    if not q or q == "fork:false":
        sys.exit("Give at least one keyword or filter, e.g. python main.py cli tool --language python")
    return q


def search(query, sort, limit, token=None):
    params = {"q": query, "per_page": min(max(limit, 1), 100)}
    if sort != "best":
        params.update(sort=sort, order="desc")
    req = urllib.request.Request(API + "?" + urllib.parse.urlencode(params), headers={
        "Accept": "application/vnd.github+json",
        "User-Agent": "daily-code-repo-search",
    })
    if token:
        req.add_header("Authorization", "Bearer " + token)
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        if e.code in (403, 429):
            sys.exit("GitHub rate limit hit. Wait a minute or add GITHUB_TOKEN to .env.")
        if e.code == 422:
            sys.exit("GitHub rejected the query. Check the filters (e.g. date format YYYY-MM-DD).")
        raise
    except urllib.error.URLError as e:
        sys.exit(f"Network error: {e.reason}")


def short(n):
    for unit, size in (("M", 1_000_000), ("k", 1_000)):
        if n >= size:
            return f"{n / size:.1f}{unit}"
    return str(n)


def ago(iso):
    if not iso:
        return "?"
    dt = datetime.fromisoformat(iso.replace("Z", "+00:00"))
    days = (datetime.now(timezone.utc) - dt).days
    if days < 1:
        return "today"
    if days < 30:
        return f"{days}d ago"
    if days < 365:
        return f"{days // 30}mo ago"
    return f"{days // 365}y ago"


def slim(repo):
    return {
        "name": repo["full_name"],
        "url": repo["html_url"],
        "description": (repo.get("description") or "").strip(),
        "stars": repo["stargazers_count"],
        "forks": repo["forks_count"],
        "language": repo.get("language") or "-",
        "license": (repo.get("license") or {}).get("spdx_id") or "-",
        "topics": repo.get("topics", [])[:5],
        "pushed_at": repo.get("pushed_at"),
        "archived": repo.get("archived", False),
    }


def print_results(query, data, repos, compact):
    total = data.get("total_count", 0)
    print("=" * 60)
    print(f" Query: {query}")
    print(f" Found {total:,} repos, showing {len(repos)}")
    print("=" * 60)
    if not repos:
        print(" No matches. Try fewer filters or other keywords.")
        return
    top = max(r["stars"] for r in repos) or 1
    for i, r in enumerate(repos, 1):
        bar = "#" * max(1, round(r["stars"] / top * 12))
        if compact:
            print(f"{i:>3}. {r['name']:<38} {short(r['stars']):>6} *  {r['language']}")
            continue
        flag = "  [archived]" if r["archived"] else ""
        print(f"\n{i:>2}. {r['name']}{flag}")
        if r["description"]:
            d = r["description"]
            print(f"    {d[:90] + '...' if len(d) > 90 else d}")
        print(f"    {bar:<12} {short(r['stars'])} stars | {short(r['forks'])} forks | "
              f"{r['language']} | {r['license']} | pushed {ago(r['pushed_at'])}")
        if r["topics"]:
            print("    topics: " + ", ".join(r["topics"]))
        print(f"    {r['url']}")
    print("=" * 60)


def main():
    load_env()
    p = argparse.ArgumentParser(description="Search GitHub repositories from the terminal.")
    p.add_argument("keywords", nargs="*", help="words to search for")
    p.add_argument("-l", "--language", help="programming language, e.g. python")
    p.add_argument("-s", "--min-stars", type=int, default=0, help="minimum stars")
    p.add_argument("-t", "--topic", action="append", help="topic (repeatable)")
    p.add_argument("-u", "--user", help="only repos owned by this user/org")
    p.add_argument("--pushed-days", type=int, help="pushed within the last N days")
    p.add_argument("--created-after", help="created on/after YYYY-MM-DD")
    p.add_argument("--sort", choices=SORTS, default="stars", help="sort order (default: stars)")
    p.add_argument("-n", "--limit", type=int, default=10, help="results to show (max 100)")
    p.add_argument("--forks", action="store_true", help="include forked repos")
    p.add_argument("--no-archived", action="store_true", help="hide archived repos")
    p.add_argument("--compact", action="store_true", help="one line per repo")
    p.add_argument("--json", action="store_true", help="print JSON instead of text")
    args = p.parse_args()

    query = build_query(args)
    data = search(query, args.sort, args.limit, os.environ.get("GITHUB_TOKEN"))
    repos = [slim(r) for r in data.get("items", [])[: args.limit]]
    if args.json:
        print(json.dumps({"query": query, "total": data.get("total_count", 0), "results": repos}, indent=2))
    else:
        print_results(query, data, repos, args.compact)


if __name__ == "__main__":
    main()
