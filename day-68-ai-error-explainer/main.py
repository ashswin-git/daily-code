#!/usr/bin/env python3
"""AI Error Explainer - explain an error message or traceback with the xAI (Grok) API.

With --offline (or no API key) a built-in table of common Python errors is used.
"""
import argparse
import json
import os
import re
import sys
import urllib.request

API_URL = "https://api.x.ai/v1/chat/completions"
DEFAULT_MODEL = "grok-3-mini"

HINTS = {
    "SyntaxError": "Python could not parse your code. Check for missing colons, brackets or quotes near the reported line.",
    "IndentationError": "Inconsistent indentation. Use 4 spaces everywhere and do not mix tabs and spaces.",
    "NameError": "A variable or function is used before it is defined, or it is misspelled.",
    "TypeError": "An operation got a value of the wrong type (e.g. adding str and int) or wrong number of arguments.",
    "ValueError": "The type is right but the value is not acceptable (e.g. int('abc')).",
    "KeyError": "The dictionary has no such key. Use dict.get(key) or check 'key in dict' first.",
    "IndexError": "List index is out of range. Check len(list) before indexing.",
    "AttributeError": "The object has no such attribute or method. Check the object's type and the spelling.",
    "ImportError": "The module or name could not be imported. Install it with pip or fix the name.",
    "ModuleNotFoundError": "The module is not installed. Run: pip install <module-name>.",
    "FileNotFoundError": "The file path does not exist. Check the path and the current working directory.",
    "ZeroDivisionError": "You divided by zero. Guard the divisor with an if-check.",
    "RecursionError": "Recursion went too deep. Add or fix the base case.",
    "PermissionError": "You do not have permission for that file or folder.",
    "UnicodeDecodeError": "The file is not in the encoding you used. Try open(..., encoding='utf-8', errors='replace').",
    "ConnectionError": "A network connection failed. Check internet access and the URL.",
}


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


def ai_explain(text, key, model):
    system = ("You are a helpful debugging assistant. Given an error message or stack trace, reply with: "
              "1) what it means in plain English, 2) the most likely cause, 3) concrete steps to fix it.")
    payload = {"model": model, "messages": [{"role": "system", "content": system},
                                            {"role": "user", "content": text}]}
    req = urllib.request.Request(
        API_URL, data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.load(resp)
    return data["choices"][0]["message"]["content"].strip()


def offline_explain(text):
    """Match the last error line of a traceback against a table of hints."""
    lines = [l for l in text.strip().splitlines() if l.strip()]
    last = lines[-1] if lines else ""
    m = re.match(r"\s*([A-Za-z_.]*(?:Error|Exception|Warning))\s*:?\s*(.*)", last)
    out = []
    if m:
        name = m.group(1).split(".")[-1]
        out.append(f"Error type: {name}")
        if m.group(2):
            out.append(f"Message: {m.group(2)}")
        out.append("Meaning: " + HINTS.get(name, "No offline hint for this error type; try --online with an API key."))
    else:
        out.append("Could not find an error line like 'ValueError: ...'.")
    locs = re.findall(r'File "([^"]+)", line (\d+)(?:, in (\S+))?', text)
    if locs:
        f, ln, fn = locs[-1]
        out.append(f"Raised at: {f}, line {ln}" + (f", in {fn}" if fn else ""))
    return "\n".join(out)


def main():
    p = argparse.ArgumentParser(description="Explain an error message with AI.")
    p.add_argument("error", nargs="?", help="error text (or use --file / stdin)")
    p.add_argument("-f", "--file", help="read the error/traceback from a file")
    p.add_argument("--offline", action="store_true", help="use the built-in hint table")
    a = p.parse_args()

    if a.file:
        with open(a.file, encoding="utf-8") as f:
            text = f.read()
    elif a.error:
        text = a.error
    elif not sys.stdin.isatty():
        text = sys.stdin.read()
    else:
        p.error("provide error text, --file, or pipe it via stdin")
    if not text.strip():
        sys.exit("empty input")

    load_env()
    key = os.environ.get("XAI_API_KEY")
    if a.offline or not key:
        if not a.offline:
            print("[no XAI_API_KEY found - using offline mode]", file=sys.stderr)
        print(offline_explain(text))
    else:
        try:
            print(ai_explain(text, key, os.environ.get("XAI_MODEL", DEFAULT_MODEL)))
        except Exception as e:
            sys.exit(f"API error: {e}")


if __name__ == "__main__":
    main()
