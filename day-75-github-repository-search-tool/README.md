# Day 75: GitHub Repository Search Tool

Search public GitHub repositories from your terminal. Mix keywords with filters for language, stars, topics, owner and recent activity, then get a clean ranked list or JSON.

**Difficulty:** Medium

## Features
- Keyword search plus filters: `--language`, `--min-stars`, `--topic` (repeatable), `--user`
- Activity filters: `--pushed-days N` (recently active) and `--created-after YYYY-MM-DD`
- Sort by `stars` (default), `forks`, `updated` or GitHub's `best` match
- Rich view: description, star bar, forks, language, license, last push, topics and link
- `--compact` one-line view, `--json` output for scripts
- Hides forks by default (`--forks` to include), `--no-archived` to skip archived repos

## Install
Python 3.8+. Standard library only.

## API setup (optional)
Works without a token (GitHub allows about 10 searches per minute). For a higher limit, copy `.env.example` to `.env` and put a GitHub personal access token in `GITHUB_TOKEN` (create one at https://github.com/settings/tokens, no scopes needed for public data).

## Usage
```bash
python main.py cli tool --language python --min-stars 5000
python main.py --user pallets --compact
python main.py --topic fastapi --limit 5
python main.py telegram bot -l python --pushed-days 30 --sort updated
python main.py --topic machine-learning --json -n 3
```

## Example
```
$ python main.py --user pallets --compact -n 5
============================================================
 Query: user:pallets fork:false
 Found 16 repos, showing 5
============================================================
  1. pallets/flask                           74.6k *  Python
  2. pallets/click                           17.9k *  Python
  3. pallets/jinja                           11.8k *  Python
  4. pallets/werkzeug                         6.9k *  Python
  5. pallets/quart                            3.7k *  Python
============================================================
```

## Requirements
- Python 3.8+
- Internet connection (GitHub Search API)

## Built with
- Python standard library (`urllib`, `argparse`, `json`)
- GitHub REST Search API
