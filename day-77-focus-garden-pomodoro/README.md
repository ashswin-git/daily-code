# Day 77: Focus Garden Pomodoro 🌱

> A Pomodoro timer for Chrome and Edge where every focus session grows a plant. Finish 6 sessions, watch it burst into full bloom with confetti, and fill a garden with everything you actually got done.

![Focus Garden Pomodoro screenshot](./screenshot.png)

**Type:** Browser extension (Manifest V3) · **Difficulty:** Medium · **Download:** [focus-garden-pomodoro.zip](./dist-zip/focus-garden-pomodoro.zip)

## Why it's cool
- 🌱 **Your plant grows while you focus.** The stem stretches live during a session, new leaves pop in when it ends, and after 6 sessions it blooms in a random color and moves to your garden
- 🎉 **Confetti and a chime** when a session finishes, plus a toast for every new badge
- 🔥 **Streaks that feel alive:** the fire flickers when you are on a run, and greys out when it breaks
- ⏰ **Works with the popup closed.** The timer runs in the background service worker with `chrome.alarms`, then sends a notification with a one-click "Start break" button
- 🏅 **12 achievements** to unlock: Hat-trick, Week Warrior, Night Owl, Monk Mode and more
- 💎 Dark glassmorphism design with a gradient progress ring that switches from purple (focus) to teal (break)
- 📦 Plain HTML, CSS and JS. No build step, no tracking, no network requests. Your data stays in `chrome.storage`

## Features
- Focus, short break and long break modes with a smooth segmented switcher
- Animated progress ring with a glowing head and minute ticks
- Plant that goes through 7 stages: Seed, Sprout, Seedling, Sapling, Young plant, Budding, Full bloom
- Garden shelf with every plant you grew and the date it bloomed
- This-week bar chart, total sessions, focus hours and best streak
- Daily goal ring (default 6 sessions)
- Long break every N sessions (default 4)
- Minutes left shown on the toolbar icon badge
- Desktop notifications with a "Start next" button
- Optional sounds made with the Web Audio API (they play from an offscreen page, so they work with the popup closed)
- Auto-start next session toggle
- Settings: focus, short break and long break lengths, long break interval, daily goal
- Keyboard: `Space` start/pause, `R` reset, `S` skip, `Alt+Shift+F` opens the popup
- Friendly first-open state: an empty pot with a seed that says "Press start to plant"
- Respects `prefers-reduced-motion`

## Install

### Option 1: Load unpacked (from this repo)
1. Download or clone the repo: `git clone https://github.com/ashswin-git/daily-code.git`
2. Open `chrome://extensions` (or `edge://extensions` in Edge)
3. Turn on **Developer mode**
4. Click **Load unpacked** and select the `day-77-focus-garden-pomodoro` folder
5. Pin **Focus Garden** from the puzzle-piece menu and click it to start

### Option 2: From the zip
1. Download [`dist-zip/focus-garden-pomodoro.zip`](./dist-zip/focus-garden-pomodoro.zip)
2. Unzip it anywhere
3. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the unzipped folder

## How it works
- `background.js` (service worker) owns the timer. It stores `endAt` and schedules a `chrome.alarms` alarm, so the countdown is exact even if the popup is closed or the worker sleeps
- When the alarm fires it credits the session, updates the streak, grows the plant, checks badges and shows a notification
- `popup.js` only reads `chrome.storage.local` and sends actions (`start`, `pause`, `skip`, `reset`) to the worker, so the UI is always in sync
- `plant.js` draws the plant as an SVG and animates each stage with CSS transforms

## Files
```
manifest.json      MV3 manifest (storage, alarms, notifications, offscreen)
background.js      service worker: timer, stats, streaks, badges, notifications
popup.html/css/js  the popup UI
plant.js           the growing SVG plant
shared.js          defaults, stages and badge rules
sound.js           Web Audio chimes
offscreen.html/js  plays chimes when the popup is closed
icons/             16, 32, 48, 128 px icons
fonts/             Poppins (bundled locally, SIL Open Font License)
dist-zip/          ready-to-install zip
```

## Built with
- JavaScript, HTML, CSS (no framework, no build step)
- Chrome Extensions Manifest V3: `chrome.alarms`, `chrome.storage`, `chrome.notifications`, `chrome.offscreen`, `chrome.action`
- SVG, Canvas (confetti), Web Audio API
- [Poppins](https://fonts.google.com/specimen/Poppins) font, bundled locally
- Python + Pillow (icons and screenshot), Playwright + headless Chromium (screenshot)
