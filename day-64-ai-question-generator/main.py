#!/usr/bin/env python3
"""AI Question Generator - generate study questions from text with the xAI (Grok) API.

With --offline (or no API key) it builds simple fill-in-the-blank questions.
"""
import argparse
import json
import os
import re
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


def ai_questions(text, count, key, model):
    payload = {"model": model, "messages": [
        {"role": "system", "content": f"Generate exactly {count} clear study questions from the user's text. "
         "Reply with only a JSON array of strings."},
        {"role": "user", "content": text}]}
    req = urllib.request.Request(
        API_URL, data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.load(resp)
    content = data["choices"][0]["message"]["content"]
    m = re.search(r"\[.*\]", content, re.S)
    if not m:
        raise ValueError("unexpected AI reply: " + content[:100])
    return [str(q) for q in json.loads(m.group(0))][:count]


def offline_questions(text, count):
    """Turn sentences into fill-in-the-blank questions by blanking the longest word."""
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if len(s.split()) >= 5]
    out = []
    for s in sentences:
        words = re.findall(r"[A-Za-z]{4,}", s)
        if not words:
            continue
        target = max(words, key=len)
        out.append(re.sub(r"\b%s\b" % re.escape(target), "_____", s, count=1))
        if len(out) >= count:
            break
    return out


def main():
    p = argparse.ArgumentParser(description="Generate questions from text with the xAI (Grok) API.")
    p.add_argument("text", nargs="?", help="source text (or use --file / stdin)")
    p.add_argument("-f", "--file", help="read text from a file")
    p.add_argument("-n", "--count", type=int, default=5, help="number of questions (default 5)")
    p.add_argument("--json", action="store_true", help="output as JSON")
    p.add_argument("--offline", action="store_true", help="use the fill-in-the-blank generator")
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
            print("[no XAI_API_KEY found - using offline mode]", file=sys.stderr)
        qs = offline_questions(text, a.count)
    else:
        try:
            qs = ai_questions(text, a.count, key, os.environ.get("XAI_MODEL", DEFAULT_MODEL))
        except Exception as e:
            sys.exit(f"API error: {e}")

    if a.json:
        print(json.dumps(qs, indent=2))
    else:
        for i, q in enumerate(qs, 1):
            print(f"{i}. {q}")


if __name__ == "__main__":
    main()
