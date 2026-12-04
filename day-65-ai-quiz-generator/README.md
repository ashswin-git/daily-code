# Day 65: AI Quiz Generator

Turn any text into a multiple-choice quiz with the xAI (Grok) API, with an offline fallback. Take it right in the terminal.

**Difficulty:** Medium

## Features
- AI-written multiple-choice questions with answers
- `-n` question count, `--json` output, `--take` interactive mode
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
python main.py --file notes.txt --take --offline
```

## Example
```
Q1. _____ converts light energy into chemical energy in plants.
  A) energy
  B) photosynthesis
  C) light
  D) plants
  Answer: B
```
(Offline needs a few sentences so it can pick distractors.)

## Requirements
No third-party packages.
