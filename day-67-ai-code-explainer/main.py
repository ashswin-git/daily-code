#!/usr/bin/env python3
"""AI Code Explainer - explain a code snippet or file with the xAI (Grok) API.

With --offline (or no API key) Python files are summarised using the ast module.
"""
import argparse
import ast
import json
import os
import sys
import urllib.request

API_URL = "https://api.x.ai/v1/chat/completions"
DEFAULT_MODEL = "grok-3-mini"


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


def ai_explain(code, level, lang, key, model):
    system = (f"You are a patient programming teacher. Explain the user's {lang or 'code'} for a {level} audience: "
              "first a one-sentence summary, then a step-by-step walkthrough, then any bugs or improvements.")
    payload = {"model": model, "messages": [{"role": "system", "content": system},
                                            {"role": "user", "content": code}]}
    req = urllib.request.Request(
        API_URL, data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.load(resp)
    return data["choices"][0]["message"]["content"].strip()


def offline_explain(code):
    """Structural summary of Python code using ast."""
    try:
        tree = ast.parse(code)
    except SyntaxError as e:
        return f"Could not parse as Python (line {e.lineno}): {e.msg}\nOffline mode only supports Python."
    lines = [f"Code has {len(code.splitlines())} lines."]
    imports, funcs, classes, loops, conds = [], [], [], 0, 0
    for n in ast.walk(tree):
        if isinstance(n, ast.Import):
            imports += [a.name for a in n.names]
        elif isinstance(n, ast.ImportFrom):
            imports.append(n.module or ".")
        elif isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef)):
            args = ", ".join(a.arg for a in n.args.args)
            doc = ast.get_docstring(n)
            funcs.append(f"{n.name}({args})" + (f" - {doc.splitlines()[0]}" if doc else ""))
        elif isinstance(n, ast.ClassDef):
            classes.append(n.name)
        elif isinstance(n, (ast.For, ast.While)):
            loops += 1
        elif isinstance(n, ast.If):
            conds += 1
    if imports:
        lines.append("Imports: " + ", ".join(sorted(set(imports))))
    if classes:
        lines.append("Classes: " + ", ".join(classes))
    for f in funcs:
        lines.append("Function: " + f)
    lines.append(f"Control flow: {loops} loop(s), {conds} if-statement(s).")
    return "\n".join(lines)


def main():
    p = argparse.ArgumentParser(description="Explain code with AI.")
    p.add_argument("code", nargs="?", help="code snippet (or use --file / stdin)")
    p.add_argument("-f", "--file", help="read code from a file")
    p.add_argument("-l", "--lang", help="language hint, e.g. python")
    p.add_argument("--level", default="beginner", choices=["beginner", "intermediate", "expert"])
    p.add_argument("--offline", action="store_true", help="use the offline ast summary")
    a = p.parse_args()

    if a.file:
        with open(a.file, encoding="utf-8") as f:
            code = f.read()
    elif a.code:
        code = a.code
    elif not sys.stdin.isatty():
        code = sys.stdin.read()
    else:
        p.error("provide code, --file, or pipe code via stdin")
    if not code.strip():
        sys.exit("empty input")

    load_env()
    key = os.environ.get("XAI_API_KEY")
    if a.offline or not key:
        if not a.offline:
            print("[no XAI_API_KEY found - using offline mode]", file=sys.stderr)
        print(offline_explain(code))
    else:
        try:
            print(ai_explain(code, a.level, a.lang, key, os.environ.get("XAI_MODEL", DEFAULT_MODEL)))
        except Exception as e:
            sys.exit(f"API error: {e}")


if __name__ == "__main__":
    main()
