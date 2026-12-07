# Day 68: AI Error Explainer

Paste an error message or full traceback and get a plain-English explanation, likely cause and fix steps from the xAI (Grok) API. Includes an offline mode with hints for common Python errors.

**Difficulty:** Medium

## Features
- AI explanation: meaning, cause, how to fix
- Input from an argument, a file (`--file`) or stdin
- Offline mode (`--offline`, or automatic with no key) with 16 common Python error hints
- Extracts the error type, message and last file/line from tracebacks

## Install
Python 3.8+, standard library only.

## API setup
Copy `.env.example` to `.env` and put your key from https://console.x.ai in `XAI_API_KEY`.

## Usage
```bash
python main.py "KeyError: 'name'"
python main.py --file error.log
python script.py 2>&1 | python main.py --offline
```

## Example
```
Error type: KeyError
Message: 'name'
Meaning: The dictionary has no such key. Use dict.get(key) or check 'key in dict' first.
```

## Requirements
No third-party packages.
