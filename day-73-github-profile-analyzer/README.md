# Day 73: GitHub Profile Analyzer

Type any GitHub username and get a clean terminal report: followers, account age, repos, total stars and forks, top languages, most-starred repos, recent public activity and a profile score out of 100 with quick wins.

**Difficulty:** Medium

## Features
- Accepts `username`, `@username` or a full `github.com/username` URL (one or many)
- Followers, following, account age, original vs forked repos
- Total stars and forks across original repos, repos active in the last 30 days
- Top languages with bar charts
- Top 5 repos by stars
- Recent public activity summary (pushes, PRs, issues...)
- Profile score (name, bio, location, website, profile README, activity, descriptions, followers) with what is missing
- `--json` output for scripts

## Install
Python 3.8+. Standard library only.

## API setup (optional)
Works without a token (GitHub allows 60 requests/hour). For a higher limit, copy `.env.example` to `.env` and put a GitHub personal access token in `GITHUB_TOKEN` (create one at https://github.com/settings/tokens, no scopes needed for public data).

## Usage
```bash
python main.py ashswin-git
python main.py @torvalds https://github.com/gvanrossum
python main.py ashswin-git --json
```

## Example
```
$ python main.py ashswin-git
========================================================
 @ashswin-git  (Ashwini)
========================================================
 Followers 3   Following 7   Account age 2y 35d
 Repos 33 (22 original, 11 forks)
 Total stars 0   Total forks 1   Active (30d) 5

 Top languages (by repo count)
  Python         ############........ 9
  JavaScript     ####................ 3

 Top repos
  * 0     global-pulse                   JavaScript
  * 0     daily-code                     Python

 Recent public activity (last 30 events)
  PullRequest x18, Push x6, Create x4, Delete x2

 Profile score: 50/100  [##########..........]
 Quick wins: has bio, has location, has website/blog, has a profile README repo, 10+ followers
========================================================
```

## Requirements
- Python 3.8+
- Internet connection (GitHub REST API)
