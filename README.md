# daily-code

![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)
![Days](https://img.shields.io/badge/progress-86%2F100-brightgreen)

100 days of small, self-contained Python projects.

Each day lives in its own folder under this monorepo. Original standalone repos may still exist for history; this repo is the consolidated home going forward.

## Features

- One small, runnable command-line project per day, each in its own `day-NN-name` folder
- Every day ships with its own README, usage examples and `--help`
- Mostly zero-dependency: standard library only unless a day says otherwise
- Milestones tracked automatically in [`ACHIEVEMENTS.md`](./ACHIEVEMENTS.md)

## Built with

- **Language:** Python 3.10+
- **Standard library:** `argparse`, `pathlib`, `json`, `re`, `urllib`, `secrets`, `hashlib`, `csv`, `socket`, `concurrent.futures`, `datetime` and more
- **Third-party:** [`segno`](https://pypi.org/project/segno/) (Day 3 QR code generator only)
- **Free public APIs (no key):** TinyURL / is.gd (Day 9), ZenQuotes (Day 19)
- **Workflow:** Git + GitHub pull requests, one PR per day

## Days

| Day | Folder | Description |
|-----|--------|-------------|
| 1 | [day-01-random-password-generator](./day-01-random-password-generator/) | CLI random password generator (`secrets`) |
| 2 | [day-02-username-generator](./day-02-username-generator/) | CLI adjective/noun username generator |
| 3 | [day-03-qr-code-generator](./day-03-qr-code-generator/) | CLI QR code generator (terminal / SVG / PNG via `segno`) |
| 4 | [day-04-unit-converter](./day-04-unit-converter/) | CLI length / mass / temperature / volume converter |
| 5 | [day-05-tip-calculator](./day-05-tip-calculator/) | CLI tip calculator with split and currency |
| 6 | [day-06-bmi-calculator](./day-06-bmi-calculator/) | CLI BMI calculator (metric / imperial, WHO categories) |
| 7 | [day-07-age-calculator](./day-07-age-calculator/) | CLI exact age + next birthday countdown |
| 8 | [day-08-dice-roller](./day-08-dice-roller/) | CLI tabletop dice roller (`2d6+3`, keep highest, advantage) |
| 9 | [day-09-url-shortener](./day-09-url-shortener/) | CLI URL shortener + link expander (TinyURL / is.gd, no API key) |
| 10 | [day-10-word-counter](./day-10-word-counter/) | CLI word counter with reading time + top-words chart |
| 11 | [day-11-character-counter](./day-11-character-counter/) | CLI character counter by type + frequency chart |
| 12 | [day-12-text-case-converter](./day-12-text-case-converter/) | CLI text case converter (snake, camel, title, kebab and more) |
| 13 | [day-13-json-formatter](./day-13-json-formatter/) | CLI JSON formatter + validator with friendly errors |
| 14 | [day-14-json-minifier](./day-14-json-minifier/) | CLI JSON minifier that reports bytes saved |
| 15 | [day-15-base64-encoder-decoder](./day-15-base64-encoder-decoder/) | CLI Base64 encoder/decoder (URL-safe, files, binary-safe) |
| 16 | [day-16-url-encoder-decoder](./day-16-url-encoder-decoder/) | CLI URL encoder/decoder + URL inspector |
| 17 | [day-17-uuid-generator](./day-17-uuid-generator/) | CLI UUID generator (v1/v3/v4/v5/v7) + UUID inspector |
| 18 | [day-18-random-number-generator](./day-18-random-number-generator/) | CLI random number generator (int/float/unique/secure/gauss) |
| 19 | [day-19-random-quote-generator](./day-19-random-quote-generator/) | CLI random quote generator (offline + free ZenQuotes API, quote of the day) |
| 20 | [day-20-fake-data-generator](./day-20-fake-data-generator/) | CLI fake test data generator (people/users/orders as table, JSON, CSV) |
| 21 | [day-21-email-validator](./day-21-email-validator/) | CLI email validator (syntax, typo hints, disposable/role flags, DNS check) |
| 22 | [day-22-phone-number-validator](./day-22-phone-number-validator/) | Offline CLI phone number validator (country detection, E.164 + national format) |
| 23 | [day-23-ip-address-checker](./day-23-ip-address-checker/) | CLI IP address checker (IPv4/IPv6 type, subnet calculator, rDNS, free geo lookup) |
| 24 | [day-24-port-checker](./day-24-port-checker/) | CLI TCP port checker (lists, ranges, common preset, parallel scan, JSON) |
| 25 | [day-25-website-status-checker](./day-25-website-status-checker/) | CLI website uptime checker (status, latency, redirects, title, JSON) |
| 26 | [day-26-file-extension-finder](./day-26-file-extension-finder/) | Folder scanner that summarizes file extensions (counts, sizes, categories) or lists files by extension |
| 27 | [day-27-file-size-calculator](./day-27-file-size-calculator/) | File size CLI with totals, KB/KiB unit conversion and download-time estimates |
| 28 | [day-28-folder-size-calculator](./day-28-folder-size-calculator/) | Mini du: folder total, largest-first breakdown, biggest files and space by file type |
| 29 | [day-29-duplicate-file-finder](./day-29-duplicate-file-finder/) | Finds identical files by size + SHA-256, shows wasted space, optional safe delete |
| 30 | [day-30-file-renamer](./day-30-file-renamer/) | Bulk renamer: find/replace, regex, case styles, numbering, dates, preview + undo |
| 31 | [day-31-file-organizer](./day-31-file-organizer/) | Sort a folder into subfolders by type, extension or month, preview + undo |
| 32 | [day-32-text-file-search-tool](./day-32-text-file-search-tool/) | Mini grep: search files or folders by text, word or regex with context and filters |
| 33 | [day-33-txt-to-json-converter](./day-33-txt-to-json-converter/) | Turn text files into JSON: lines, key/value, tables or paragraphs with auto-detect |
| 34 | [day-34-csv-to-json-converter](./day-34-csv-to-json-converter/) | CSV to JSON as objects, arrays, keyed map or JSON Lines, with types and nesting |
| 35 | [day-35-json-to-csv-converter](./day-35-json-to-csv-converter/) | JSON or JSON Lines to CSV with flattening, column picking and custom delimiters |
| 36 | [day-36-markdown-to-html-converter](./day-36-markdown-to-html-converter/) | Markdown to HTML fragments or styled pages with lists, tables and code blocks |
| 37 | [day-37-html-to-text-converter](./day-37-html-to-text-converter/) | HTML to clean plain text with lists, quotes, tables, numbered links and wrapping |
| 38 | [day-38-hex-rgb-color-converter](./day-38-hex-rgb-color-converter/) | HEX / RGB / HSL color converter with swatch, contrast check and named-color hints |
| 39 | [day-39-color-palette-generator](./day-39-color-palette-generator/) | Color palette generator (harmonies, shades/tints, CSS variables, JSON) |
| 40 | [day-40-stopwatch](./day-40-stopwatch/) | Terminal stopwatch with lap splits and a fastest/slowest summary |
| 41 | [day-41-countdown-timer](./day-41-countdown-timer/) | Terminal countdown from a duration or to a specific date and time |
| 42 | [day-42-pomodoro-timer](./day-42-pomodoro-timer/) | Terminal Pomodoro timer with work sessions and short/long breaks |
| 43 | [day-43-digital-clock](./day-43-digital-clock/) | Live big-digit terminal clock with 12/24-hour modes and UTC offset |
| 44 | [day-44-currency-converter](./day-44-currency-converter/) | Convert an amount between currencies using live exchange rates |
| 45 | [day-45-simple-calculator](./day-45-simple-calculator/) | Evaluate arithmetic expressions from the CLI or an interactive prompt |
| 46 | [day-46-scientific-calculator](./day-46-scientific-calculator/) | Calculator with trigonometry, logarithms, roots and constants |
| 47 | [day-47-percentage-calculator](./day-47-percentage-calculator/) | Everyday percentage problems from the command line |
| 48 | [day-48-emi-calculator](./day-48-emi-calculator/) | Loan EMI calculator (reducing-balance method) |
| 49 | [day-49-random-decision-maker](./day-49-random-decision-maker/) | Pick a random choice from a list of options |
| 50 | [day-50-to-do-cli](./day-50-to-do-cli/) | Tiny command-line task manager stored in a local JSON file |
| 51 | [day-51-notes-cli](./day-51-notes-cli/) | Tiny command-line note taker stored in a local JSON file |
| 52 | [day-52-ai-text-summarizer](./day-52-ai-text-summarizer/) | Summarize text with the xAI (Grok) API, with an offline fallback |
| 53 | [day-53-ai-title-generator](./day-53-ai-title-generator/) | Generate catchy titles with the xAI (Grok) API, with an offline fallback |
| 54 | [day-54-ai-caption-generator](./day-54-ai-caption-generator/) | Generate social captions with the xAI (Grok) API, with an offline fallback |
| 55 | [day-55-ai-hashtag-generator](./day-55-ai-hashtag-generator/) | Generate hashtags with the xAI (Grok) API, with an offline fallback |
| 56 | [day-56-ai-bio-generator](./day-56-ai-bio-generator/) | Generate short social bios with the xAI (Grok) API, with an offline fallback |
| 57 | [day-57-ai-email-generator](./day-57-ai-email-generator/) | Draft emails with the xAI (Grok) API, with an offline template fallback |
| 58 | [day-58-ai-blog-idea-generator](./day-58-ai-blog-idea-generator/) | Brainstorm blog ideas with the xAI (Grok) API, with an offline fallback |
| 59 | [day-59-ai-grammar-checker](./day-59-ai-grammar-checker/) | Fix grammar, spelling and punctuation with the xAI (Grok) API, offline fallback |
| 60 | [day-60-ai-text-rewriter](./day-60-ai-text-rewriter/) | Rewrite text in a different tone with the xAI (Grok) API, offline fallback |
| 61 | [day-61-ai-translator](./day-61-ai-translator/) | Translate text with the xAI (Grok) API, with a tiny offline phrasebook |
| 62 | [day-62-ai-keyword-extractor](./day-62-ai-keyword-extractor/) | Extract keywords with the xAI (Grok) API, offline word-frequency fallback |
| 63 | [day-63-ai-sentiment-analyzer](./day-63-ai-sentiment-analyzer/) | Classify sentiment with the xAI (Grok) API, offline word-list fallback |
| 64 | [day-64-ai-question-generator](./day-64-ai-question-generator/) | Generate study questions with the xAI (Grok) API, offline fallback |
| 65 | [day-65-ai-quiz-generator](./day-65-ai-quiz-generator/) | Turn text into a multiple-choice quiz with the xAI (Grok) API |
| 66 | [day-66-ai-flashcard-generator](./day-66-ai-flashcard-generator/) | Turn text into flashcards with the xAI (Grok) API, CSV export |
| 67 | [day-67-ai-code-explainer](./day-67-ai-code-explainer/) | Explain code with the xAI (Grok) API, offline Python ast summary |
| 68 | [day-68-ai-error-explainer](./day-68-ai-error-explainer/) | Explain errors and tracebacks with the xAI (Grok) API, offline hints |
| 69 | [day-69-ai-tweet-generator](./day-69-ai-tweet-generator/) | Write tweets and threads with the xAI (Grok) API, offline templates, 280-char limit |
| 70 | [day-70-ai-readme-generator](./day-70-ai-readme-generator/) | Scan a project folder and write a README.md with the xAI (Grok) API, offline template mode |
| 71 | [day-71-ai-commit-message-generator](./day-71-ai-commit-message-generator/) | Turn your git diff into a Conventional Commit message with the xAI (Grok) API, offline mode |
| 72 | [day-72-github-repository-analyzer](./day-72-github-repository-analyzer/) | Analyze any public GitHub repo: stats, languages, contributors, commits and a health score |
| 73 | [day-73-github-profile-analyzer](./day-73-github-profile-analyzer/) | Analyze any GitHub user: stars, top languages, best repos, activity and a profile score |
| 74 | [day-74-github-star-counter](./day-74-github-star-counter/) | Count stars for any GitHub user, org or repo and compare them in a leaderboard |
| 75 | [day-75-github-repository-search-tool](./day-75-github-repository-search-tool/) | Search GitHub repos by keywords, language, stars, topic, owner and recent activity |
| 76 | [day-76-exam-countdown-study-planner](./day-76-exam-countdown-study-planner/) | Exam countdown and auto study planner website with progress rings, streaks, confetti and a shareable card |
| 77 | [day-77-focus-garden-pomodoro](./day-77-focus-garden-pomodoro/) | Chrome/Edge MV3 Pomodoro extension where a plant grows with every focus session, with streaks, badges and confetti |
| 78 | [day-78-daily-expense-tracker](./day-78-daily-expense-tracker/) | Android APK + web expense tracker with a budget health ring, animated charts, roast mode and a shareable monthly card |
| 79 | [day-79-attendance-calculator](./day-79-attendance-calculator/) | 75% rule attendance calculator website with a Bunk Planner, animated gauge, roast mode, confetti and a PNG report card |
| 80 | [day-80-sgpa-cgpa-goal-planner](./day-80-sgpa-cgpa-goal-planner/) | CLI SGPA/CGPA calculator and goal planner with a Target CGPA Goal Planner, Next-Semester Grade Recipe, What-If simulator, badges and an SVG report card |
| 81 | [day-81-typing-speed-racer](./day-81-typing-speed-racer/) | Neon typing speed racer website with a live 4-lane AI bot race track, CSE code & AI tracks, WPM sparkline, badges, leaderboard and a PNG result card |
| 82 | [day-82-dsa-quiz-master](./day-82-dsa-quiz-master/) | Rich terminal CSE interview MCQ quiz with 49 questions, topic-wise scorecards, explanations, Weak-Spot Drill, XP levels and 11 unlockable badges |
| 83 | [day-83-mood-movie-series-picker](./day-83-mood-movie-series-picker/) | Chrome/Edge MV3 MoodReel extension: pick a mood, spin a slot-machine Mood Reel for movie & series picks, keep a watchlist and share a ticket-style pick card |
| 84 | [day-84-habit-streak-tracker](./day-84-habit-streak-tracker/) | Windows desktop (EXE) habit streak tracker with an animated streak fire, GitHub-style contribution grid, confetti and 8 achievements |
| 85 | [day-85-weather-outfit-advisor](./day-85-weather-outfit-advisor/) | Chrome/Edge MV3 Weather & Outfit Advisor with live Open-Meteo data, animated weather icons, weather-adaptive themes, vibe-based outfit picks, a carry checklist, Desi Roast mode and a PNG outfit card |
| 86 | [day-86-word-of-the-day-vocab-builder](./day-86-word-of-the-day-vocab-builder/) | Android (APK) + web WordSpark vocab builder with a 3D flip Word of the Day card, Hindi clues, memory hooks, live dictionary lookup, quizzes on past words, streaks, badges and a PNG share card |

## Progress

Track series milestones, difficulty counts, and completed day folders in [`ACHIEVEMENTS.md`](./ACHIEVEMENTS.md).

**Currently done:**

- [day-01-random-password-generator](./day-01-random-password-generator/)
- [day-02-username-generator](./day-02-username-generator/)
- [day-03-qr-code-generator](./day-03-qr-code-generator/)
- [day-04-unit-converter](./day-04-unit-converter/)
- [day-05-tip-calculator](./day-05-tip-calculator/)
- [day-06-bmi-calculator](./day-06-bmi-calculator/)
- [day-07-age-calculator](./day-07-age-calculator/)
- [day-08-dice-roller](./day-08-dice-roller/)
- [day-09-url-shortener](./day-09-url-shortener/)
- [day-10-word-counter](./day-10-word-counter/)
- [day-11-character-counter](./day-11-character-counter/)
- [day-12-text-case-converter](./day-12-text-case-converter/)
- [day-13-json-formatter](./day-13-json-formatter/)
- [day-14-json-minifier](./day-14-json-minifier/)
- [day-15-base64-encoder-decoder](./day-15-base64-encoder-decoder/)
- [day-16-url-encoder-decoder](./day-16-url-encoder-decoder/)
- [day-17-uuid-generator](./day-17-uuid-generator/)
- [day-18-random-number-generator](./day-18-random-number-generator/)
- [day-19-random-quote-generator](./day-19-random-quote-generator/)
- [day-20-fake-data-generator](./day-20-fake-data-generator/)
- [day-21-email-validator](./day-21-email-validator/)
- [day-22-phone-number-validator](./day-22-phone-number-validator/)
- [day-23-ip-address-checker](./day-23-ip-address-checker/)
- [day-24-port-checker](./day-24-port-checker/)
- [day-25-website-status-checker](./day-25-website-status-checker/)
- [day-26-file-extension-finder](./day-26-file-extension-finder/)
- [day-27-file-size-calculator](./day-27-file-size-calculator/)
- [day-28-folder-size-calculator](./day-28-folder-size-calculator/)
- [day-29-duplicate-file-finder](./day-29-duplicate-file-finder/)
- [day-30-file-renamer](./day-30-file-renamer/)
- [day-31-file-organizer](./day-31-file-organizer/)
- [day-32-text-file-search-tool](./day-32-text-file-search-tool/)
- [day-33-txt-to-json-converter](./day-33-txt-to-json-converter/)
- [day-34-csv-to-json-converter](./day-34-csv-to-json-converter/)
- [day-35-json-to-csv-converter](./day-35-json-to-csv-converter/)
- [day-36-markdown-to-html-converter](./day-36-markdown-to-html-converter/)
- [day-37-html-to-text-converter](./day-37-html-to-text-converter/)
- [day-38-hex-rgb-color-converter](./day-38-hex-rgb-color-converter/)
- [day-39-color-palette-generator](./day-39-color-palette-generator/)
- [day-40-stopwatch](./day-40-stopwatch/)
- [day-41-countdown-timer](./day-41-countdown-timer/)
- [day-42-pomodoro-timer](./day-42-pomodoro-timer/)
- [day-43-digital-clock](./day-43-digital-clock/)
- [day-44-currency-converter](./day-44-currency-converter/)
- [day-45-simple-calculator](./day-45-simple-calculator/)
- [day-46-scientific-calculator](./day-46-scientific-calculator/)
- [day-47-percentage-calculator](./day-47-percentage-calculator/)
- [day-48-emi-calculator](./day-48-emi-calculator/)
- [day-49-random-decision-maker](./day-49-random-decision-maker/)
- [day-50-to-do-cli](./day-50-to-do-cli/)
- [day-51-notes-cli](./day-51-notes-cli/)
- [day-52-ai-text-summarizer](./day-52-ai-text-summarizer/)
- [day-53-ai-title-generator](./day-53-ai-title-generator/)
- [day-54-ai-caption-generator](./day-54-ai-caption-generator/)
- [day-55-ai-hashtag-generator](./day-55-ai-hashtag-generator/)
- [day-56-ai-bio-generator](./day-56-ai-bio-generator/)
- [day-57-ai-email-generator](./day-57-ai-email-generator/)
- [day-58-ai-blog-idea-generator](./day-58-ai-blog-idea-generator/)
- [day-59-ai-grammar-checker](./day-59-ai-grammar-checker/)
- [day-60-ai-text-rewriter](./day-60-ai-text-rewriter/)
- [day-61-ai-translator](./day-61-ai-translator/)
- [day-62-ai-keyword-extractor](./day-62-ai-keyword-extractor/)
- [day-63-ai-sentiment-analyzer](./day-63-ai-sentiment-analyzer/)
- [day-64-ai-question-generator](./day-64-ai-question-generator/)
- [day-65-ai-quiz-generator](./day-65-ai-quiz-generator/)
- [day-66-ai-flashcard-generator](./day-66-ai-flashcard-generator/)
- [day-67-ai-code-explainer](./day-67-ai-code-explainer/)
- [day-68-ai-error-explainer](./day-68-ai-error-explainer/)
- [day-69-ai-tweet-generator](./day-69-ai-tweet-generator/)
- [day-70-ai-readme-generator](./day-70-ai-readme-generator/)
- [day-71-ai-commit-message-generator](./day-71-ai-commit-message-generator/)
- [day-72-github-repository-analyzer](./day-72-github-repository-analyzer/)
- [day-73-github-profile-analyzer](./day-73-github-profile-analyzer/)
- [day-74-github-star-counter](./day-74-github-star-counter/)
- [day-75-github-repository-search-tool](./day-75-github-repository-search-tool/)
- [day-76-exam-countdown-study-planner](./day-76-exam-countdown-study-planner/)
- [day-77-focus-garden-pomodoro](./day-77-focus-garden-pomodoro/)
- [day-78-daily-expense-tracker](./day-78-daily-expense-tracker/)
- [day-79-attendance-calculator](./day-79-attendance-calculator/)
- [day-80-sgpa-cgpa-goal-planner](./day-80-sgpa-cgpa-goal-planner/)
- [day-81-typing-speed-racer](./day-81-typing-speed-racer/)
- [day-82-dsa-quiz-master](./day-82-dsa-quiz-master/)
- [day-83-mood-movie-series-picker](./day-83-mood-movie-series-picker/)
- [day-84-habit-streak-tracker](./day-84-habit-streak-tracker/)
- [day-85-weather-outfit-advisor](./day-85-weather-outfit-advisor/)
- [day-86-word-of-the-day-vocab-builder](./day-86-word-of-the-day-vocab-builder/)

Regenerate the achievements doc after adding a day:

```bash
python3 scripts/update_achievements.py
```

## Quick start

```bash
git clone https://github.com/ashswin-git/daily-code.git
cd daily-code/day-01-random-password-generator
python3 main.py --help
```

Python 3.10+, standard library only unless a day says otherwise.

## Posts

Short daily notes live under [`posts/`](./posts/).

## License

MIT unless a day folder says otherwise.
