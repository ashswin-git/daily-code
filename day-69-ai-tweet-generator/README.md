# Day 69: AI Tweet Generator

Write short X/Twitter posts about any topic with the xAI (Grok) API, with an offline template fallback. Every tweet stays within the 280-character limit.

**Difficulty:** Medium

## Features
- Several tweet variations from one topic
- Tones: casual, professional, funny, inspirational, punchy
- Optional numbered thread (`--thread`)
- Optional hashtags taken from the topic (`--hashtags N`)
- Character count shown as `n/280`
- Offline templates (`--offline`, or automatic when no key is set)

## Install
Python 3.8+, standard library only.

## API setup
Copy `.env.example` to `.env` and put your key from https://console.x.ai in `XAI_API_KEY`.

## Usage
```bash
python main.py "shipping a tiny python project every day"
python main.py "100 days of code" -n 5 --tone funny --hashtags 2
python main.py --thread -n 3 --tone professional "launching a telegram shop"
echo "learning python" | python main.py --offline
```

## Example
```
$ python main.py "100 days of code" --offline -n 2 --tone punchy
Tweet 1 (45/280)
100 days of code. That's it. That's the post.

Tweet 2 (33/280)
Stop scrolling. 100 days of code.
```

## Requirements
No third-party packages.
