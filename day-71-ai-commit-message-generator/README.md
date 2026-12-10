# Day 71: AI Commit Message Generator

Stage your changes, run one command, get a clean [Conventional Commits](https://www.conventionalcommits.org) message. It reads your git diff and asks the xAI (Grok) API to write it. No key? An offline mode builds a solid message from the diff itself.

**Difficulty:** Medium

## Features
- Reads `git diff --staged` (or `--unstaged`, a `--diff-file`, or piped stdin)
- AI mode writes `type(scope): subject` plus short bullet points
- Offline mode guesses the type (feat, fix, docs, test, ci, build, chore, refactor) and scope from file paths, and lists +/- lines per file
- Force a type or scope with `-t` / `-s`, print only the subject with `--short`
- `--commit` runs `git commit` with the message for you
- Falls back to offline mode if the API call fails

## Install
Python 3.8+ and git. Standard library only.

## API setup
Copy `.env.example` to `.env` and put your key from https://console.x.ai in `XAI_API_KEY`. Without a key the tool runs offline.

## Usage
```bash
git add .
python main.py                     # message for staged changes
python main.py --commit            # generate and commit
python main.py --unstaged --short  # subject line only
python main.py -t fix -s api       # force type and scope
git diff HEAD~1 | python main.py --offline
```

## Example
```
$ git add day-71-ai-commit-message-generator && python main.py --offline
feat(day-71-ai-commit-message-generator): add 4 files

- day-71-ai-commit-message-generator/.env.example: +2 -0 (new)
- day-71-ai-commit-message-generator/.gitignore: +2 -0 (new)
- day-71-ai-commit-message-generator/README.md: +37 -0 (new)
- day-71-ai-commit-message-generator/main.py: +185 -0 (new)
```

## Requirements
No third-party packages.
