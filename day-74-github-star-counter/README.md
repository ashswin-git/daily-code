# Day 74: GitHub Star Counter

Count GitHub stars in one command. Give it a user, an org or a repo and get the total stars, top repos and a side-by-side leaderboard when you compare several.

**Difficulty:** Medium

## Features
- Accepts `username`, `@org`, `owner/repo` or any `github.com` URL (also `.git` clone URLs)
- **User / org:** total stars across all public repos (paged, so big accounts work), repos with stars, total forks, top repos with bar charts
- **Repo:** stars, forks, watchers, open issues, creation date, stars per year and stars per fork
- Compare many targets at once and get a ranked leaderboard
- `--forks` to include forked repos in user totals, `--top N` to show more repos
- `--json` output for scripts and badges

## Install
Python 3.8+. Standard library only.

## API setup (optional)
Works without a token (GitHub allows 60 requests/hour). For a higher limit, copy `.env.example` to `.env` and put a GitHub personal access token in `GITHUB_TOKEN` (create one at https://github.com/settings/tokens, no scopes needed for public data).

## Usage
```bash
python main.py tiangolo
python main.py pallets/click
python main.py pallets/flask psf/requests https://github.com/pallets/click
python main.py tiangolo --top 10 --forks
python main.py psf/requests --json
```

## Example
```
$ python main.py pallets/click @tiangolo --top 2
====================================================
 pallets/click  (Python)
====================================================
 Stars 17,874   Forks 3,378   Watchers 181   Open issues 83
 Created 2014-04-24   ~1.4k stars/year   5.3 stars per fork
====================================================
====================================================
 @tiangolo  (User)
====================================================
 Total stars  16,231   (16.2k)
 Repos 45   with stars 44   forks 2,849

 Top 2 repos
  ############   3,003  uwsgi-nginx-flask-docker   Python
  ############   2,914  uvicorn-gunicorn-fastapi-d Python
====================================================

 Leaderboard
  1st  pallets/click                ####################  17.9k
  2nd  tiangolo                     ##################..  16.2k
```

## Requirements
- Python 3.8+
- Internet connection (GitHub REST API)
