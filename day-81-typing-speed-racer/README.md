# Day 81: Typing Speed Racer 🏎️

> Race neon AI bots across a live track, build insane typing streaks on real CSE code snippets, and download a shareable PNG result card at the finish line.

![Typing Speed Racer Screenshot](./screenshot.png)

**Live demo:** https://ashswin-git.github.io/daily-code/day-81-typing-speed-racer/

**Difficulty:** Medium

## Why it's cool
- 🏎️ **Live Animated Race Track:** watch your neon cyan car race against Campus Rookie (40 WPM), CSE Pro (65 WPM), 10x Dev (95 WPM), plus your own Personal Best ghost marker
- 💻 **CSE-Ready Tracks:** switch between **CSE & Code** (Python, C++, JavaScript, DSA, SQL), **Tech & AI**, and **Quotes & Hustle**
- ⏱️ **Race Mode + Timed Sprints:** finish the passage first in Race Mode or sprint against a 30s / 60s countdown
- 🔥 **Live Telemetry & Audio:** real-time WPM, color-coded accuracy, combo streak fire, smooth blinking caret, and optional Web Audio mechanical key clicks & victory chime
- 📈 **Post-Race Celebration:** confetti burst, animated WPM-over-time SVG sparkline, Rank Badge, unlockable achievements, and a localStorage High Scores Leaderboard
- 📸 **Shareable PNG Result Card:** one-click HTML5 Canvas export that downloads `typing-speed-racer-result.png` with your WPM, accuracy, rank, race place, and sparkline
- 🌗 **Dark & Light Mode:** sleek neon glassmorphism dashboard with a working theme toggle and zero build step

## Features
- Instant-start typing arena — click or start typing anywhere to launch off the grid
- Tab to restart the current passage; Escape to close the results modal
- Pre-seeded High Scores Leaderboard and 6 unlockable achievement badges persisted in `localStorage`
- Responsive layout that works cleanly on desktop and mobile screens

## How to open
1. Open the live demo link above, or run locally by opening `index.html` in any modern browser (or run `python3 -m http.server` inside this folder).
2. Pick a mode (**Race**, **30s**, or **60s**) and category (**CSE & Code**, **Tech & AI**, or **Quotes**).
3. Start typing to race the bots and beat your Personal Best ghost.
4. Click **Download Result Card (PNG)** at the finish line to save your stats card.

## Built with
HTML, CSS, vanilla JavaScript, SVG, HTML5 Canvas API, Web Audio API, localStorage, Google Fonts (Poppins, JetBrains Mono).
