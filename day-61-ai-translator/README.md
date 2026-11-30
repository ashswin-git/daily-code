# Day 61: AI Translator

Translate text into any language with the xAI (Grok) API, with a tiny offline phrasebook fallback.

**Difficulty:** Medium

## Features
- AI translation via xAI chat completions, any target language
- Optional source language (auto-detected by default)
- Input from an argument, a file (`--file`) or stdin
- Offline phrasebook (`--offline`, or automatic with no key) for common phrases in Spanish, French, German, Hindi

## Install
Python 3.8+, standard library only.

## API setup
Copy `.env.example` to `.env` and put your key from https://console.x.ai in `XAI_API_KEY`.

## Usage
```bash
python main.py --to French "Good morning, how are you?"
python main.py --file notes.txt --to German
echo "thank you" | python main.py --offline --to Spanish
```

## Example
```
$ python main.py --offline --to Spanish "thank you"
gracias
```

## Requirements
No third-party packages.
