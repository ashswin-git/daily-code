# Day 66: AI Flashcard Generator

Turn any text into study flashcards with the xAI (Grok) API, with an offline fallback. Study them in the terminal or export to CSV (Anki-friendly).

**Difficulty:** Medium

## Features
- AI-written front/back flashcards
- `-n` card count, `--json` output, `--csv FILE` export, `--study` interactive mode
- Input from an argument, a file (`--file`) or stdin
- Offline mode (`--offline`, or automatic with no key)

## Install
Python 3.8+, standard library only.

## API setup
Copy `.env.example` to `.env` and put your key from https://console.x.ai in `XAI_API_KEY`.

## Usage
```bash
python main.py "Photosynthesis converts light energy into chemical energy in plants." -n 3
python main.py --file notes.txt --csv cards.csv
python main.py --file notes.txt --study --offline
```

## Example
```
[1] Q: _____ converts light energy into chemical energy in plants.
    A: Photosynthesis
```

## Requirements
No third-party packages.
