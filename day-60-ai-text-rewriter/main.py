#!/usr/bin/env python3
"""AI Text Rewriter - rewrite text in a chosen tone with the xAI (Grok) API.

Falls back to a small rule-based rewriter with --offline or when no API key is set.
"""
import argparse
import json
import os
import re
import sys
import urllib.request

API_URL = "https://api.x.ai/v1/chat/completions"
DEFAULT_MODEL = "grok-3-mini"
TONES = ["formal", "casual", "concise", "friendly", "professional"]

CONTRACTIONS = {
    "do not": "don't", "does not": "doesn't", "cannot": "can't", "will not": "won't",
    "is not": "isn't", "are not": "aren't", "i am": "I'm", "it is": "it's",
    "that is": "that's", "we are": "we're", "they are": "they're", "you are": "you're",
}
FILLERS = ["basically", "actually", "really", "very", "just", "quite", "simply", "literally"]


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


def ai_rewrite(text, tone, key, model):
    payload = {"model": model, "messages": [
        {"role": "system", "content": "You rewrite text. Keep the meaning. Reply with only the rewritten text."},
        {"role": "user", "content": f"Rewrite the following text in a {tone} tone:\n\n{text}"}]}
    req = urllib.request.Request(
        API_URL, data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.load(resp)
    return data["choices"][0]["message"]["content"].strip()


def _sub(text, mapping, reverse=False):
    items = {v: k for k, v in mapping.items()} if reverse else mapping
    for a, b in items.items():
        text = re.sub(r"\b" + re.escape(a) + r"\b", b, text, flags=re.I)
    return text


def offline_rewrite(text, tone):
    """Simple rules: contractions on/off and filler-word removal depending on tone."""
    if tone in ("formal", "professional"):
        out = _sub(text, CONTRACTIONS, reverse=True)
        out = re.sub(r"\bgonna\b", "going to", out, flags=re.I)
        out = re.sub(r"\bwanna\b", "want to", out, flags=re.I)
    elif tone in ("casual", "friendly"):
        out = _sub(text, CONTRACTIONS)
        if tone == "friendly" and not out.rstrip().endswith("!"):
            out = out.rstrip().rstrip(".") + "!"
    else:  # concise
        out = re.sub(r"\b(" + "|".join(FILLERS) + r")\b\s*", "", text, flags=re.I)
    out = re.sub(r"[ \t]{2,}", " ", out).strip()
    return out[:1].upper() + out[1:] if out else out


def main():
    p = argparse.ArgumentParser(description="Rewrite text in a different tone.")
    p.add_argument("text", nargs="?", help="text to rewrite (or use --file / stdin)")
    p.add_argument("-f", "--file", help="read text from a file")
    p.add_argument("-t", "--tone", choices=TONES, default="professional")
    p.add_argument("--offline", action="store_true", help="use the rule-based rewriter")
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
            print("[no XAI_API_KEY found - using offline rewriter]", file=sys.stderr)
        print(offline_rewrite(text, a.tone))
    else:
        try:
            print(ai_rewrite(text, a.tone, key, os.environ.get("XAI_MODEL", DEFAULT_MODEL)))
        except Exception as e:
            sys.exit(f"API error: {e}")


if __name__ == "__main__":
    main()
