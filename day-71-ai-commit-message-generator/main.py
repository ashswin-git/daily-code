#!/usr/bin/env python3
"""AI Commit Message Generator - turn your staged git diff into a Conventional Commit message.

Uses the xAI (Grok) API when XAI_API_KEY is set. With --offline (or no key) it builds a
sensible message from the diff itself: file names, added/removed lines and new functions.
"""
import argparse
import json
import os
import re
import subprocess
import sys
import urllib.request
from collections import Counter
from pathlib import PurePosixPath

API_URL = "https://api.x.ai/v1/chat/completions"
DEFAULT_MODEL = "grok-3-mini"
TYPES = ["feat", "fix", "docs", "style", "refactor", "test", "chore", "build", "ci", "perf"]
MAX_DIFF_CHARS = 12000


def load_env(path=".env"):
    """Tiny .env loader (no dependencies)."""
    if not os.path.exists(path):
        return
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def get_diff(args):
    if args.diff_file:
        with open(args.diff_file, encoding="utf-8", errors="replace") as f:
            return f.read()
    if not sys.stdin.isatty() and not args.no_stdin:
        data = sys.stdin.read()
        if data.strip():
            return data
    cmd = ["git", "diff"] + ([] if args.unstaged else ["--staged"])
    try:
        return subprocess.run(cmd, capture_output=True, text=True, check=True).stdout
    except (OSError, subprocess.CalledProcessError) as e:
        sys.exit(f"could not read git diff: {e}")


def parse_diff(diff):
    """Collect per-file stats and newly added function/class names."""
    files, current = {}, None
    for line in diff.splitlines():
        if line.startswith("diff --git"):
            current = line.split(" b/", 1)[-1]
            files[current] = {"add": 0, "del": 0, "new": False, "deleted": False, "defs": []}
        elif current is None:
            continue
        elif line.startswith("new file mode"):
            files[current]["new"] = True
        elif line.startswith("deleted file mode"):
            files[current]["deleted"] = True
        elif line.startswith("+") and not line.startswith("+++"):
            files[current]["add"] += 1
            m = re.match(r"\+\s*(?:def|class|function|async def)\s+(\w+)", line)
            if m:
                files[current]["defs"].append(m.group(1))
        elif line.startswith("-") and not line.startswith("---"):
            files[current]["del"] += 1
    return files


def guess_type(files):
    paths = [PurePosixPath(p) for p in files]
    if all(p.suffix.lower() in {".md", ".rst", ".txt"} or p.name.upper().startswith("LICENSE") for p in paths):
        return "docs"
    if all("test" in p.as_posix().lower() for p in paths):
        return "test"
    if any(".github/workflows" in p.as_posix() for p in paths):
        return "ci"
    if all(p.name in {"requirements.txt", "package.json", "pyproject.toml", "setup.py", "Dockerfile"} for p in paths):
        return "build"
    if all(p.name in {".gitignore", ".env.example", ".editorconfig"} for p in paths):
        return "chore"
    if any(f["new"] for f in files.values()):
        return "feat"
    adds = sum(f["add"] for f in files.values())
    dels = sum(f["del"] for f in files.values())
    if dels > adds:
        return "refactor"
    return "fix" if adds + dels < 20 else "feat"


def guess_scope(files):
    tops = Counter(PurePosixPath(p).parts[0] if len(PurePosixPath(p).parts) > 1 else PurePosixPath(p).stem
                   for p in files)
    scope, count = tops.most_common(1)[0]
    return scope if len(tops) == 1 else ""


def offline_message(files, ctype=None, scope=None):
    ctype = ctype or guess_type(files)
    scope = guess_scope(files) if scope is None else scope
    names = [PurePosixPath(p).name for p in files]
    new = [PurePosixPath(p).name for p, f in files.items() if f["new"]]
    gone = [PurePosixPath(p).name for p, f in files.items() if f["deleted"]]
    defs = [d for f in files.values() for d in f["defs"]]
    if new and len(new) == len(files):
        subject = f"add {', '.join(new[:3])}" + (" and more" if len(new) > 3 else "")
    elif gone and len(gone) == len(files):
        subject = f"remove {', '.join(gone[:3])}"
    elif defs:
        subject = f"add {', '.join(defs[:3])} in {names[0] if len(names) == 1 else str(len(names)) + ' files'}"
    else:
        subject = f"update {', '.join(names[:3])}" + (" and more" if len(names) > 3 else "")
    head = f"{ctype}({scope}): {subject}" if scope else f"{ctype}: {subject}"
    if len(head) > 72:
        verb = subject.split()[0]
        head = (f"{ctype}({scope}): " if scope else f"{ctype}: ") + f"{verb} {len(files)} files"
    body = [f"- {p}: +{f['add']} -{f['del']}" + (" (new)" if f["new"] else " (deleted)" if f["deleted"] else "")
            for p, f in files.items()]
    return head[:72] + "\n\n" + "\n".join(body)


def ai_message(diff, key, model, ctype, scope, style):
    rules = ("Write a git commit message in Conventional Commits format: '<type>(<scope>): <subject>' "
             f"with type one of {', '.join(TYPES)}. Subject in imperative mood, lowercase, no period, "
             "max 72 chars. Then a blank line and 1-4 short bullet points explaining what and why. "
             f"Style: {style}. Output only the commit message, no code fences.")
    if ctype:
        rules += f" Use type '{ctype}'."
    if scope:
        rules += f" Use scope '{scope}'."
    payload = {"model": model, "temperature": 0.3, "messages": [
        {"role": "system", "content": rules},
        {"role": "user", "content": diff[:MAX_DIFF_CHARS]}]}
    req = urllib.request.Request(API_URL, data=json.dumps(payload).encode(),
                                 headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        text = json.load(resp)["choices"][0]["message"]["content"].strip()
    return text.strip().strip(chr(96)).strip()


def main():
    p = argparse.ArgumentParser(description="Generate a commit message from your git diff.")
    p.add_argument("--diff-file", help="read the diff from a file instead of git")
    p.add_argument("--unstaged", action="store_true", help="use unstaged changes (git diff) instead of --staged")
    p.add_argument("--no-stdin", action="store_true", help="ignore piped stdin")
    p.add_argument("-t", "--type", choices=TYPES, help="force the commit type")
    p.add_argument("-s", "--scope", help="force the scope ('' for none)")
    p.add_argument("--style", default="clear and concise", help="writing style for AI mode")
    p.add_argument("--short", action="store_true", help="print only the subject line")
    p.add_argument("--offline", action="store_true", help="build the message without AI")
    p.add_argument("--commit", action="store_true", help="run git commit with the message")
    a = p.parse_args()

    diff = get_diff(a)
    files = parse_diff(diff)
    if not files:
        sys.exit("no changes found - stage something with 'git add' first")

    load_env()
    key = os.environ.get("XAI_API_KEY")
    if a.offline or not key:
        if not a.offline:
            print("[no XAI_API_KEY found - using offline mode]", file=sys.stderr)
        msg = offline_message(files, a.type, a.scope)
    else:
        try:
            msg = ai_message(diff, key, os.environ.get("XAI_MODEL", DEFAULT_MODEL), a.type, a.scope, a.style)
        except Exception as e:
            print(f"[API error: {e} - falling back to offline mode]", file=sys.stderr)
            msg = offline_message(files, a.type, a.scope)

    if a.short:
        msg = msg.splitlines()[0]
    print(msg)
    if a.commit:
        if a.diff_file:
            sys.exit("--commit works only with the live git diff")
        subprocess.run(["git", "commit", "-m", msg], check=False)


if __name__ == "__main__":
    main()
