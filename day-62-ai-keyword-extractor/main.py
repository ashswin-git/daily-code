#!/usr/bin/env python3
"""AI Keyword Extractor - extract keywords from text with the xAI (Grok) API.

With --offline (or no API key) it uses a simple word-frequency extractor.
"""
import argparse
import json
import os
import re
import sys
import urllib.request
from collections import Counter

API_URL = "https://api.x.ai/v1/chat/completions"
DEFAULT_MODEL = "grok-3-mini"

STOPWORDS = set(
    "a an and are as at be but by for from has have he her his i in is it its of on or she that the "
    "their them they this to was we were will with you your not can all more than then so if our out "
    "up about into over also which who what when how do does did been being these those there here".split()
)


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


def ai_keywords(text, n, key, model):
    payload = {"model": model, "messages": [
        {"role": "system", "content": "You extract keywords. Reply with only a JSON array of strings."},
        {"role": "user", "content": f"Extract the {n} most important keywords or key phrases from:\n\n{text}"}]}
    req = urllib.request.Request(
        API_URL, data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.load(resp)
    content = data["choices"][0]["message"]["content"]
    m = re.search(r"\[.*\]", content, re.S)
    if m:
        try:
            return [str(k).strip() for k in json.loads(m.group(0))][:n]
        except ValueError:
            pass
    return [l.strip("-* \t") for l in content.splitlines() if l.strip()][:n]


def offline_keywords(text, n):
    """Most frequent non-stopword words (3+ letters)."""
    words = [w for w in re.findall(r"[a-zA-Z][a-zA-Z'-]{2,}", text.lower()) if w not in STOPWORDS]
    return [w for w, _ in Counter(words).most_common(n)]


def main():
    p = argparse.ArgumentParser(description="Extract keywords with the xAI (Grok) API.")
    p.add_argument("text", nargs="?", help="text to analyse (or use --file / stdin)")
    p.add_argument("-f", "--file", help="read text from a file")
    p.add_argument("-n", "--number", type=int, default=8, help="number of keywords (default: 8)")
    p.add_argument("--json", action="store_true", help="output as a JSON array")
    p.add_argument("--offline", action="store_true", help="use simple word-frequency extraction")
    a = p.parse_args()

    if a.file:
        with open(a.file, encoding="utf-8") as f:
            text = f.read()
    elif a.text:
        text = a.text
    elif not sys.stdin.isatty():
        text = sys.stdin.read()
    else:
        p.error("provide text, --file, or pipe text via stdin")
    if not text.strip():
        sys.exit("empty text")

    load_env()
    key = os.environ.get("XAI_API_KEY")
    if a.offline or not key:
        if not a.offline:
            print("[no XAI_API_KEY found - using offline frequency mode]", file=sys.stderr)
        kws = offline_keywords(text, a.number)
    else:
        try:
            kws = ai_keywords(text, a.number, key, os.environ.get("XAI_MODEL", DEFAULT_MODEL))
        except Exception as e:
            sys.exit(f"API error: {e}")

    if a.json:
        print(json.dumps(kws))
    else:
        for i, k in enumerate(kws, 1):
            print(f"{i}. {k}")


if __name__ == "__main__":
    main()
