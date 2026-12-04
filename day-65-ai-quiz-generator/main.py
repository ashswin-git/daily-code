#!/usr/bin/env python3
"""AI Quiz Generator - make multiple-choice quizzes from text with the xAI (Grok) API.

With --offline (or no API key) it builds fill-in-the-blank multiple-choice questions.
Use --take to play the quiz in the terminal.
"""
import argparse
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


def ai_quiz(text, count, key, model):
    prompt = (f"Create exactly {count} multiple-choice questions from the user's text. Reply with only a JSON array of "
              'objects: {"question": str, "options": [4 strings], "answer": index 0-3}.')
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


def offline_quiz(text, count, seed=None):
    """Blank the longest word in a sentence; distractors come from other words in the text."""
    rnd = random.Random(seed)
    pool = list({w.lower() for w in re.findall(r"[A-Za-z]{4,}", text)})
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if len(s.split()) >= 5]
    quiz = []
    for s in sentences:
        words = re.findall(r"[A-Za-z]{4,}", s)
        if not words:
            continue
        target = max(words, key=len)
        others = [w for w in pool if w != target.lower()]
        if len(others) < 3:
            continue
        options = rnd.sample(others, 3) + [target.lower()]
        rnd.shuffle(options)
        quiz.append({"question": re.sub(r"\b%s\b" % re.escape(target), "_____", s, count=1),
                     "options": options, "answer": options.index(target.lower())})
        if len(quiz) >= count:
            break
    return quiz


def take_quiz(quiz):
    score = 0
    for i, q in enumerate(quiz, 1):
        print(f"\nQ{i}. {q['question']}")
        for j, o in enumerate(q["options"]):
            print(f"  {'ABCD'[j]}) {o}")
        ans = input("Your answer: ").strip().upper()[:1]
        right = "ABCD"[q["answer"]]
        if ans == right:
            score += 1
            print("Correct!")
        else:
            print(f"Wrong - answer: {right}) {q['options'][q['answer']]}")
    print(f"\nScore: {score}/{len(quiz)}")


def main():
    p = argparse.ArgumentParser(description="Generate a multiple-choice quiz from text.")
    p.add_argument("text", nargs="?", help="source text (or use --file / stdin)")
    p.add_argument("-f", "--file", help="read text from a file")
    p.add_argument("-n", "--count", type=int, default=5, help="number of questions (default 5)")
    p.add_argument("--json", action="store_true", help="output as JSON")
    p.add_argument("--take", action="store_true", help="take the quiz interactively")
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
        quiz = offline_quiz(text, a.count)
    else:
        try:
            quiz = ai_quiz(text, a.count, key, os.environ.get("XAI_MODEL", DEFAULT_MODEL))
        except Exception as e:
            sys.exit(f"API error: {e}")
    if not quiz:
        sys.exit("could not build a quiz - try longer text")

    if a.take:
        take_quiz(quiz)
    elif a.json:
        print(json.dumps(quiz, indent=2))
    else:
        for i, q in enumerate(quiz, 1):
            print(f"Q{i}. {q['question']}")
            for j, o in enumerate(q["options"]):
                print(f"  {'ABCD'[j]}) {o}")
            print(f"  Answer: {'ABCD'[q['answer']]}\n")


if __name__ == "__main__":
    main()
