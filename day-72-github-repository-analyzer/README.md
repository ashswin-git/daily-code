# Day 72: GitHub Repository Analyzer

Point it at any public GitHub repo and get a clean terminal report: stars, forks, issues, language breakdown, top contributors, latest release, recent commits and a simple health score out of 100.

**Difficulty:** Medium

## Features
- Accepts `owner/name` or a full GitHub URL (one or many repos)
- Stars, forks, watchers, open issues, license, size, last push
- Language breakdown with bar charts
- Top 5 contributors and the 5 latest commits
- Latest release tag
- Health score (description, README, license, topics, recent activity, release, not archived) with what is missing
- `--json` output for scripts

## Install
Python 3.8+. Standard library only.

## API setup (optional)
Works without a token (GitHub allows 60 requests/hour). For a higher limit, copy `.env.example` to `.env` and put a GitHub personal access token in `GITHUB_TOKEN` (create one at https://github.com/settings/tokens, no scopes needed for public repos).

## Usage
```bash
python main.py psf/requests
python main.py https://github.com/ashswin-git/daily-code
python main.py torvalds/linux pallets/flask
python main.py psf/requests --json
```

## Example
```
$ python main.py ashswin-git/daily-code
========================================================
 ashswin-git/daily-code
 Daily code posts
========================================================
 Stars 0   Forks 0   Watchers 0   Open issues 0
 License none   Branch master   Size 389 KB
 Created 2026-09-29   Last push 0 day(s) ago

 Languages
  Python         #################### 100.0%

 Top contributors
  ashswin-git              152 commits

 Latest release: none

 Recent commits
  - Merge pull request #78 from ashswin-git/day-71-ai-commit-message-gener
  - Day 71: AI Commit Message Generator
  - Merge pull request #77 from ashswin-git/day-70-readme-progress
  - Day 70: update README progress
  - Merge pull request #76 from ashswin-git/day-70-ai-readme-generator

 Health score: 65/100  [#############.......]
  missing: has a license
  missing: has topics
  missing: has a release
```

## Requirements
No third-party packages.
