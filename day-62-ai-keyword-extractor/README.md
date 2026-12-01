# Day 62: AI Keyword Extractor

Extract the most important keywords from any text with the xAI (Grok) API, with an offline word-frequency fallback.

**Difficulty:** Medium

## Features
- AI keyword and key-phrase extraction via xAI chat completions
- Choose how many keywords (`-n`) and output as JSON (`--json`)
- Input from an argument, a file (`--file`) or stdin
- Offline mode (`--offline`, or automatic with no key) using word frequency

## Install
Python 3.8+, standard library only.

## API setup
Copy `.env.example` to `.env` and put your key from https://console.x.ai in `XAI_API_KEY`.

## Usage
```bash
python main.py "Python is a popular programming language for data science and web development" -n 5
python main.py --file article.txt --json
echo "some text" | python main.py --offline
```

## Example
```
$ python main.py --offline -n 3 "Python makes data science easy. Python is great for data."
1. python
2. data
3. science
```

## Requirements
No third-party packages.
