# Day 60: AI Text Rewriter

Rewrite any text in a different tone with the xAI (Grok) API, with an offline rule-based fallback.

**Difficulty:** Medium

## Features
- AI rewriting via xAI chat completions in 5 tones: formal, casual, concise, friendly, professional
- Input from an argument, a file (`--file`) or stdin
- Offline rewriter (`--offline`, or automatic with no key): contractions, filler-word removal

## Install
Python 3.8+, standard library only.

## API setup
Copy `.env.example` to `.env` and put your key from https://console.x.ai in `XAI_API_KEY`.

## Usage
```bash
python main.py --tone formal "we can't do it, it's too hard"
python main.py --file draft.txt --tone concise
echo "I am really happy" | python main.py --offline --tone casual
```

## Example
```
$ python main.py --offline --tone formal "we can't do it"
We cannot do it
```

## Requirements
No third-party packages.
