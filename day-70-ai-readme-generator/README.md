# Day 70: AI README Generator

Point it at a project folder and get a ready-to-use `README.md`. It scans the code (docstring, CLI options, imports, files, `.env.example`) and asks the xAI (Grok) API to write a clean README. An offline mode builds a solid template from the scan alone.

**Difficulty:** Medium

## Features
- Scans the entry file (`main.py`, `app.py` or `cli.py`) with `ast`: docstring, argparse options, third-party imports
- Reads `requirements.txt` and `.env.example` when present
- AI mode writes a polished README and never invents features the scan doesn't show
- Offline mode (`--offline`, or automatic with no key) builds a template README
- Print to the terminal or save with `-o README.md` (`--force` to overwrite)
- Custom tone with `--tone`

## Install
Python 3.8+, standard library only.

## API setup
Copy `.env.example` to `.env` and put your key from https://console.x.ai in `XAI_API_KEY`.

## Usage
```bash
python main.py ../day-68-ai-error-explainer
python main.py ./my-project -o README.md --force
python main.py . --offline
python main.py ./my-project --tone "fun and casual"
```

## Example
```
$ python main.py ../day-17-uuid-generator --offline
# Day 17 UUID Generator

Day 17 - UUID Generator.

Generate UUIDs (v1, v3, v4, v5, v7) in several formats, and inspect any UUID
to see its version, variant, and embedded timestamp. Standard library only.

## Features
- `-v, --version`
- `-n, --count` - how many to make
- `-u, --upper` - uppercase output
...
```

## Requirements
No third-party packages.
