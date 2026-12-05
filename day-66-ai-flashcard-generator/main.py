#!/usr/bin/env python3
"""AI Flashcard Generator - turn text into study flashcards with the xAI (Grok) API.

With --offline (or no API key) it builds simple fill-in-the-blank cards.
Use --study to flip through the cards in the terminal, --csv for Anki-style export.
"""
import argparse
import csv
import json
import os
import random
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


def ai_cards(text, count, key, model):
    prompt = (f"Create exactly {count} study flashcards from the user's text. Reply with only a JSON array of "
              'objects: {"front": question or term, "back": concise answer}.')
    payload = {"model": model, "messages": [{"role": "system", "content": prompt},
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
    return json.loads(m.group(0))[:count]


def offline_cards(text, count):
    """Blank the longest word of each sentence; the back of the card is that word."""
    cards = []
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if len(s.split()) >= 4]
    for s in sentences:
        words = re.findall(r"[A-Za-z]{4,}", s)
        if not words:
            continue
        target = max(words, key=len)
        cards.append({"front": re.sub(r"\b%s\b" % re.escape(target), "_____", s, count=1), "back": target})
        if len(cards) >= count:
            break
    return cards


def study(cards):
    cards = cards[:]
    random.shuffle(cards)
    known = 0
    for i, c in enumerate(cards, 1):
        print(f"\nCard {i}/{len(cards)}: {c['front']}")
        input("  (press Enter to flip) ")
        print(f"  -> {c['back']}")
        if input("  Did you know it? [y/N] ").strip().lower().startswith("y"):
            known += 1
    print(f"\nKnew {known}/{len(cards)} cards.")


def main():
    p = argparse.ArgumentParser(description="Generate flashcards from text.")
    p.add_argument("text", nargs="?", help="source text (or use --file / stdin)")
    p.add_argument("-f", "--file", help="read text from a file")
    p.add_argument("-n", "--count", type=int, default=5, help="number of cards (default 5)")
    p.add_argument("--json", action="store_true", help="output as JSON")
    p.add_argument("--csv", metavar="FILE", help="save cards to a CSV file (front,back)")
    p.add_argument("--study", action="store_true", help="study the cards interactively")
    p.add_argument("--offline", action="store_true", help="use the offline generator")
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
        cards = offline_cards(text, a.count)
    else:
        try:
            cards = ai_cards(text, a.count, key, os.environ.get("XAI_MODEL", DEFAULT_MODEL))
        except Exception as e:
            sys.exit(f"API error: {e}")
    if not cards:
        sys.exit("could not build flashcards - try longer text")

    if a.csv:
        with open(a.csv, "w", newline="", encoding="utf-8") as f:
            csv.writer(f).writerows([c["front"], c["back"]] for c in cards)
        print(f"Saved {len(cards)} cards to {a.csv}")
    if a.study:
        study(cards)
    elif a.json:
        print(json.dumps(cards, indent=2))
    elif not a.csv:
        for i, c in enumerate(cards, 1):
            print(f"[{i}] Q: {c['front']}\n    A: {c['back']}\n")


if __name__ == "__main__":
    main()
