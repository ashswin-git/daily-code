# Day 64: AI Question Generator

Generate study questions from any text with the xAI (Grok) API, with an offline fill-in-the-blank fallback.

**Difficulty:** Medium

## Features
- AI-written questions from your text
- Choose how many (`-n`), JSON output (`--json`)
- Input from an argument, a file (`--file`) or stdin
- Offline mode (`--offline`, or automatic with no key)

## Install
Python 3.8+, standard library only.

## API setup
Copy `.env.example` to `.env` and put your key from https://console.x.ai in `XAI_API_KEY`.

## Usage
```bash
python main.py "Photosynthesis converts light energy into chemical energy in plants." -n 3
python main.py --file notes.txt --json
echo "Python is a popular programming language." | python main.py --offline
```

## Example
```
$ python main.py --offline "Photosynthesis converts light energy into chemical energy in plants."
1. _____ converts light energy into chemical energy in plants.
```

## Requirements
No third-party packages.
