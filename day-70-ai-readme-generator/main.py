#!/usr/bin/env python3
"""AI README Generator - scan a project folder and write a README.md with the xAI (Grok) API.

With --offline (or no API key) a clean template README is built from what the scan finds:
the module docstring, argparse options, third-party imports and the file list.
"""
import argparse
import ast
import json
import os
import sys
import urllib.request
from pathlib import Path

API_URL = "https://api.x.ai/v1/chat/completions"
DEFAULT_MODEL = "grok-3-mini"
SKIP_DIRS = {".git", "__pycache__", "venv", ".venv", "node_modules", "dist", "build"}
STDLIB = set(getattr(sys, "stdlib_module_names", ())) | {"__future__"}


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


def list_files(root, limit=40):
    files = []
    for p in sorted(root.rglob("*")):
        if p.is_file() and not any(part in SKIP_DIRS for part in p.relative_to(root).parts):
            files.append(str(p.relative_to(root)))
    return files[:limit]


def scan_python(path):
    """Return docstring, CLI options and third-party imports of one .py file."""
    try:
        tree = ast.parse(path.read_text(encoding="utf-8", errors="replace"))
    except SyntaxError:
        return {"doc": "", "options": [], "imports": set()}
    imports, options = set(), []
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            imports.update(a.name.split(".")[0] for a in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module and node.level == 0:
            imports.add(node.module.split(".")[0])
        elif (isinstance(node, ast.Call) and getattr(node.func, "attr", "") == "add_argument"
              and node.args and isinstance(node.args[0], ast.Constant)):
            names = [a.value for a in node.args if isinstance(a, ast.Constant)]
            helptext = next((k.value.value for k in node.keywords
                             if k.arg == "help" and isinstance(k.value, ast.Constant)), "")
            options.append((", ".join(names), helptext))
    local = {p.stem for p in path.parent.glob("*.py")}
    third = {m for m in imports if m not in STDLIB and m not in local}
    return {"doc": ast.get_docstring(tree) or "", "options": options, "imports": third}


def scan_project(root):
    files = list_files(root)
    entry = next((root / n for n in ("main.py", "app.py", "cli.py") if (root / n).exists()), None)
    if entry is None:
        entry = next(iter(sorted(root.glob("*.py"))), None)
    info = scan_python(entry) if entry else {"doc": "", "options": [], "imports": set()}
    reqs = root / "requirements.txt"
    deps = [l.strip() for l in reqs.read_text().splitlines() if l.strip() and not l.startswith("#")] \
        if reqs.exists() else sorted(info["imports"])
    return {"name": root.resolve().name, "entry": entry.name if entry else None, "files": files,
            "doc": info["doc"], "options": info["options"], "deps": deps,
            "env": (root / ".env.example").read_text().strip() if (root / ".env.example").exists() else ""}


ACRONYMS = {"ai", "api", "cli", "csv", "html", "id", "ip", "json", "qr", "sql", "txt", "ui", "url", "uuid"}


def title_of(name):
    words = [w for w in name.replace("_", "-").split("-") if w]
    return " ".join(w.upper() if w.lower() in ACRONYMS else w.capitalize() for w in words)


def offline_readme(s):
    doc = s["doc"].strip().splitlines()
    summary = doc[0] if doc else f"A small Python project: {title_of(s['name'])}."
    extra = "\n".join(doc[1:]).strip()
    out = [f"# {title_of(s['name'])}", "", summary, ""]
    if extra:
        out += [extra, ""]
    out += ["## Features"]
    out += [f"- `{o}` - {h}" if h else f"- `{o}`" for o, h in s["options"]] or ["- Simple single-file script"]
    out += ["", "## Install", "Python 3.8+."]
    if s["deps"]:
        out += ["", "```bash", "pip install -r requirements.txt" if "requirements.txt" in s["files"]
                else "pip install " + " ".join(s["deps"]), "```"]
    if s["env"]:
        out += ["", "## API setup", "Copy `.env.example` to `.env` and fill in your keys:", "",
                "```", s["env"], "```"]
    if s["entry"]:
        out += ["", "## Usage", "```bash", f"python {s['entry']} --help", "```"]
    out += ["", "## Files"] + [f"- `{f}`" for f in s["files"]]
    out += ["", "## Requirements", ", ".join(s["deps"]) if s["deps"] else "No third-party packages.", ""]
    return "\n".join(out)


def ai_readme(s, key, model, tone):
    system = ("You write excellent, concise GitHub README.md files in Markdown. Use sections: title, "
              "one-line description, Features, Install, Usage (with code blocks), Example, Requirements, "
              "and API setup only if env vars exist. Never invent features that the scan does not show. "
              f"Tone: {tone}. Output only the Markdown.")
    payload = {"model": model, "messages": [{"role": "system", "content": system},
                                            {"role": "user", "content": json.dumps(s, indent=2)}]}
    req = urllib.request.Request(API_URL, data=json.dumps(payload).encode(),
                                 headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}"})
    with urllib.request.urlopen(req, timeout=90) as resp:
        text = json.load(resp)["choices"][0]["message"]["content"].strip()
    if text.startswith("```"):
        text = text.split("\n", 1)[1].rsplit("```", 1)[0].strip()
    return text + "\n"


def main():
    p = argparse.ArgumentParser(description="Generate a README.md for a project folder.")
    p.add_argument("path", nargs="?", default=".", help="project folder to scan (default: .)")
    p.add_argument("-o", "--output", help="write to this file instead of printing")
    p.add_argument("--tone", default="friendly and professional", help="writing tone for AI mode")
    p.add_argument("--offline", action="store_true", help="build a template README without AI")
    p.add_argument("--force", action="store_true", help="overwrite the output file if it exists")
    a = p.parse_args()

    root = Path(a.path)
    if not root.is_dir():
        sys.exit(f"not a folder: {root}")
    summary = scan_project(root)

    load_env()
    key = os.environ.get("XAI_API_KEY")
    if a.offline or not key:
        if not a.offline:
            print("[no XAI_API_KEY found - using offline mode]", file=sys.stderr)
        text = offline_readme(summary)
    else:
        try:
            text = ai_readme(summary, key, os.environ.get("XAI_MODEL", DEFAULT_MODEL), a.tone)
        except Exception as e:
            sys.exit(f"API error: {e}")

    if a.output:
        out = Path(a.output)
        if out.exists() and not a.force:
            sys.exit(f"{out} exists - use --force to overwrite")
        out.write_text(text, encoding="utf-8")
        print(f"README written to {out}")
    else:
        print(text)


if __name__ == "__main__":
    main()
