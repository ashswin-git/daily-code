#!/usr/bin/env python3
"""AI Sentiment Analyzer - classify text sentiment with the xAI (Grok) API.

With --offline (or no API key) it uses a small word-list scorer.
"""
import argparse
import json
import os
import re
import sys
import urllib.request

API_URL = "https://api.x.ai/v1/chat/completions"
DEFAULT_MODEL = "grok-3-mini"

POSITIVE = set("good great excellent amazing awesome love loved loves happy wonderful fantastic best nice "
               "enjoy enjoyed fun beautiful perfect brilliant easy helpful recommend glad like liked super".split())
NEGATIVE = set("bad terrible awful horrible hate hated hates sad worst poor boring disappointing broken "
               "slow ugly angry annoying useless difficult hard problem fail failed waste dislike".split())
NEGATIONS = {"not", "no", "never", "isn't", "wasn't", "don't", "didn't", "can't", "won't"}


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


def ai_sentiment(text, key, model):
    payload = {"model": model, "messages": [
        {"role": "system", "content": 'You analyze sentiment. Reply with only JSON: '
         '{"sentiment": "positive|negative|neutral", "score": number from -1 to 1, "explanation": "one short sentence"}'},
        {"role": "user", "content": text}]}
    req = urllib.request.Request(
        API_URL, data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.load(resp)
    content = data["choices"][0]["message"]["content"]
    m = re.search(r"\{.*\}", content, re.S)
    if not m:
        raise ValueError("unexpected AI reply: " + content[:100])
    return json.loads(m.group(0))


def offline_sentiment(text):
    words = re.findall(r"[a-z']+", text.lower())
    score = 0
    for i, w in enumerate(words):
        val = 1 if w in POSITIVE else -1 if w in NEGATIVE else 0
        if val and i > 0 and words[i - 1] in NEGATIONS:
            val = -val
        score += val
    total = max(len(words), 1)
    norm = max(-1.0, min(1.0, score / max(total ** 0.5, 1) / 2))
    label = "positive" if score > 0 else "negative" if score < 0 else "neutral"
    return {"sentiment": label, "score": round(norm, 2), "explanation": f"word-list score {score}"}


def main():
    p = argparse.ArgumentParser(description="Analyze text sentiment with the xAI (Grok) API.")
    p.add_argument("text", nargs="?", help="text to analyse (or use --file / stdin)")
    p.add_argument("-f", "--file", help="read text from a file")
    p.add_argument("--json", action="store_true", help="output as JSON")
    p.add_argument("--offline", action="store_true", help="use the simple word-list scorer")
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
        res = offline_sentiment(text)
    else:
        try:
            res = ai_sentiment(text, key, os.environ.get("XAI_MODEL", DEFAULT_MODEL))
        except Exception as e:
            sys.exit(f"API error: {e}")

    if a.json:
        print(json.dumps(res))
    else:
        print(f"Sentiment: {res.get('sentiment')}")
        print(f"Score: {res.get('score')}")
        print(f"Why: {res.get('explanation')}")


if __name__ == "__main__":
    main()
