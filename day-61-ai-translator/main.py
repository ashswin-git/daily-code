#!/usr/bin/env python3
"""AI Translator - translate text into another language with the xAI (Grok) API.

With --offline (or no API key) it uses a tiny built-in English phrasebook.
"""
import argparse
import json
import os
import sys
import urllib.request

API_URL = "https://api.x.ai/v1/chat/completions"
DEFAULT_MODEL = "grok-3-mini"

PHRASEBOOK = {
    "hello": {"spanish": "hola", "french": "bonjour", "german": "hallo", "hindi": "namaste"},
    "thank you": {"spanish": "gracias", "french": "merci", "german": "danke", "hindi": "shukriya"},
    "goodbye": {"spanish": "adios", "french": "au revoir", "german": "auf wiedersehen", "hindi": "alvida"},
    "please": {"spanish": "por favor", "french": "s'il vous plait", "german": "bitte", "hindi": "kripya"},
    "yes": {"spanish": "si", "french": "oui", "german": "ja", "hindi": "haan"},
    "no": {"spanish": "no", "french": "non", "german": "nein", "hindi": "nahin"},
    "good morning": {"spanish": "buenos dias", "french": "bonjour", "german": "guten morgen", "hindi": "suprabhat"},
    "how are you": {"spanish": "como estas", "french": "comment allez-vous", "german": "wie geht es dir", "hindi": "aap kaise hain"},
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


def ai_translate(text, target, source, key, model):
    src = f"from {source} " if source else ""
    payload = {"model": model, "messages": [
        {"role": "system", "content": "You are a translator. Reply with only the translation."},
        {"role": "user", "content": f"Translate the following text {src}to {target}:\n\n{text}"}]}
    req = urllib.request.Request(
        API_URL, data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.load(resp)
    return data["choices"][0]["message"]["content"].strip()


def offline_translate(text, target):
    """Translate known phrases only; unknown phrases are left in brackets."""
    t = target.lower()
    out = []
    for line in text.splitlines():
        key = line.strip().lower().rstrip("?!.")
        entry = PHRASEBOOK.get(key)
        out.append(entry[t] if entry and t in entry else f"[{line}]")
    return "\n".join(out)


def main():
    p = argparse.ArgumentParser(description="Translate text with the xAI (Grok) API.")
    p.add_argument("text", nargs="?", help="text to translate (or use --file / stdin)")
    p.add_argument("-f", "--file", help="read text from a file")
    p.add_argument("-t", "--to", default="Spanish", help="target language (default: Spanish)")
    p.add_argument("-s", "--source", help="source language (auto-detected if omitted)")
    p.add_argument("--offline", action="store_true", help="use the tiny built-in phrasebook")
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
            print("[no XAI_API_KEY found - using offline phrasebook]", file=sys.stderr)
        print(offline_translate(text, a.to))
    else:
        try:
            print(ai_translate(text, a.to, a.source, key, os.environ.get("XAI_MODEL", DEFAULT_MODEL)))
        except Exception as e:
            sys.exit(f"API error: {e}")


if __name__ == "__main__":
    main()
