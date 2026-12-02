# Day 63: AI Sentiment Analyzer

Classify text as positive, negative or neutral with the xAI (Grok) API, with an offline word-list fallback.

**Difficulty:** Medium

## Features
- AI sentiment label, score (-1 to 1) and short explanation
- JSON output (`--json`)
- Input from an argument, a file (`--file`) or stdin
- Offline mode (`--offline`, or automatic with no key) with simple negation handling

## Install
Python 3.8+, standard library only.

## API setup
Copy `.env.example` to `.env` and put your key from https://console.x.ai in `XAI_API_KEY`.

## Usage
```bash
python main.py "I love this app, it is great"
python main.py --file review.txt --json
echo "this was terrible" | python main.py --offline
```

## Example
```
$ python main.py --offline "I love this, it is great"
Sentiment: positive
Score: 0.41
Why: word-list score 2
```

## Requirements
No third-party packages.
