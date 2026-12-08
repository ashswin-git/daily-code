#!/usr/bin/env python3
"""AI Tweet Generator - write short X/Twitter posts with the xAI (Grok) API.

Falls back to offline templates with --offline or when no API key is set.
Every tweet is kept within the 280-character limit.
"""
import argparse
import json
import os
import re
import sys
import urllib.request

API_URL = "https://api.x.ai/v1/chat/completions"
DEFAULT_MODEL = "grok-3-mini"
MAX_LEN = 280
TONES = ["casual", "professional", "funny", "inspirational", "punchy"]
STOPWORDS = set(
    "a an the and or but of to in on at for with from by is are was were be been "
    "it this that these those i my me we our you your as about into over just so "
    "very really more most".split()
)

TEMPLATES = {
    "casual": [
        "Been thinking about {topic} lately. What's your take?",
        "Quick thought: {topic} is more interesting than it looks.",
        "{topic} is one of those things I keep coming back to.",
        "Small update: still working on {topic}.",
        "Not me spending the whole day on {topic} again.",
    ],
    "professional": [
        "Sharing a short note on {topic}.",
        "Here's what matters about {topic}, and why it is worth your attention.",
        "A practical look at {topic}: start small, measure, then improve.",
        "Update on {topic}: progress is steady, and the next step is clear.",
        "If you are exploring {topic}, focus on the fundamentals first.",
    ],
    "funny": [
        "Me pretending I fully understand {topic}.",
        "Plot twist: {topic} was the plan all along.",
        "Nobody: ... Me at 2am: let me just check {topic}.",
        "My to-do list: 1. {topic} 2. pretend {topic} is done.",
        "I came for a quick look at {topic}. I stayed for three hours.",
    ],
    "inspirational": [
        "Small steps on {topic} add up. Keep going.",
        "You do not need to master {topic} today. You just need to start.",
        "Progress on {topic} is still progress, even when it feels slow.",
        "Show up for {topic} one more time. That is how it compounds.",
        "The best time to start {topic} was earlier. The next best time is now.",
    ],
    "punchy": [
        "{topic}. That's it. That's the post.",
        "Stop scrolling. {topic}.",
        "{topic}: do it today.",
        "Less noise. More {topic}.",
        "{topic}. No excuses.",
    ],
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


def clip(text, limit=MAX_LEN):
    """Trim text to limit characters, preferring a word boundary."""
    text = " ".join(text.split())
    if len(text) <= limit:
        return text
    cut = text[: limit - 1].rstrip()
    if " " in cut:
        cut = cut.rsplit(" ", 1)[0]
    return cut + "…"


def clean_tag(text):
    words = re.findall(r"[A-Za-z0-9]+", text)
    return "#" + "".join(w[:1].upper() + w[1:] for w in words) if words else ""


def topic_hashtags(topic, count):
    words = [w.lower() for w in re.findall(r"[A-Za-z0-9']+", topic)]
    keys = [w.replace("'", "") for w in words if w not in STOPWORDS and len(w) > 2]
    tags, seen = [], set()
    for w in keys:
        tag = clean_tag(w)
        if tag and tag.lower() not in seen:
            seen.add(tag.lower())
            tags.append(tag)
        if len(tags) >= count:
            break
    return tags


def with_hashtags(tweet, tags):
    if not tags:
        return clip(tweet)
    suffix = " " + " ".join(tags)
    room = MAX_LEN - len(suffix)
    if room < 20:
        return clip(tweet)
    return clip(tweet, room) + suffix


def ai_tweets(topic, count, tone, thread, key, model):
    if thread:
        ask = (
            f"Write a connected X/Twitter thread of exactly {count} tweets about: {topic}. "
            f"Tone: {tone}. Number them 1/{count}, 2/{count}, and so on. "
        )
    else:
        ask = (
            f"Write exactly {count} different standalone tweets about: {topic}. "
            f"Tone: {tone}. "
        )
    prompt = (
        ask
        + "Each tweet must be at most 280 characters. "
        "Return only the tweets, one per line, with no extra commentary, quotes or numbering "
        "unless this is a thread."
    )
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": "You write concise, natural tweets for X."},
            {"role": "user", "content": prompt},
        ],
    }
    req = urllib.request.Request(
        API_URL,
        data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}"},
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.load(resp)
    text = data["choices"][0]["message"]["content"].strip()
    lines = [ln.strip().strip('"') for ln in text.splitlines() if ln.strip()]
    return lines[:count]


def offline_tweets(topic, count, tone, thread):
    templates = TEMPLATES[tone]
    tweets = []
    for i in range(count):
        body = templates[i % len(templates)].format(topic=topic)
        if thread:
            body = f"{i + 1}/{count} {body}"
        tweets.append(body)
    return tweets


def main():
    p = argparse.ArgumentParser(description="Generate tweets with AI.")
    p.add_argument("topic", nargs="*", help="topic or idea (reads stdin if omitted)")
    p.add_argument("-n", "--count", type=int, default=3, help="number of tweets (default 3)")
    p.add_argument("-t", "--tone", choices=TONES, default="casual")
    p.add_argument("--hashtags", type=int, default=0, metavar="N",
                   help="append up to N hashtags from the topic")
    p.add_argument("--thread", action="store_true", help="write a numbered thread instead of separate tweets")
    p.add_argument("--offline", action="store_true", help="use offline templates")
    a = p.parse_args()

    topic = " ".join(a.topic).strip() if a.topic else sys.stdin.read().strip()
    if not topic:
        p.error("provide a topic, or pipe it via stdin")
    if a.count < 1 or a.count > 10:
        p.error("--count must be between 1 and 10")
    if a.hashtags < 0 or a.hashtags > 5:
        p.error("--hashtags must be between 0 and 5")

    load_env()
    key = os.environ.get("XAI_API_KEY")
    if a.offline or not key:
        if not a.offline:
            print("[no XAI_API_KEY found - using offline templates]", file=sys.stderr)
        tweets = offline_tweets(topic, a.count, a.tone, a.thread)
    else:
        try:
            tweets = ai_tweets(topic, a.count, a.tone, a.thread, key,
                               os.environ.get("XAI_MODEL", DEFAULT_MODEL))
        except Exception as e:
            sys.exit(f"API error: {e}")

    tags = topic_hashtags(topic, a.hashtags) if a.hashtags else []
    for i, tweet in enumerate(tweets, 1):
        tweet = with_hashtags(tweet, tags)
        label = "Thread" if a.thread else "Tweet"
        print(f"{label} {i} ({len(tweet)}/{MAX_LEN})")
        print(tweet)
        if i != len(tweets):
            print()


if __name__ == "__main__":
    main()
