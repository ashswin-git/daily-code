# Day 67: AI Code Explainer

Paste a code snippet or point to a file and get a plain-English explanation from the xAI (Grok) API. Includes an offline mode that summarises Python code with the `ast` module.

**Difficulty:** Medium

## Features
- Step-by-step AI explanation with bug/improvement hints
- `--level` beginner / intermediate / expert, `--lang` hint
- Input from an argument, a file (`--file`) or stdin
- Offline mode (`--offline`, or automatic with no key) for Python

## Install
Python 3.8+, standard library only.

## API setup
Copy `.env.example` to `.env` and put your key from https://console.x.ai in `XAI_API_KEY`.

## Usage
```bash
python main.py "print(sum(x*x for x in range(10)))" --level beginner
python main.py --file script.py --level expert
cat script.py | python main.py --offline
```

## Example
```
Code has 3 lines.
Imports: os
Function: greet(name)
Control flow: 1 loop(s), 0 if-statement(s).
```

## Requirements
No third-party packages.
