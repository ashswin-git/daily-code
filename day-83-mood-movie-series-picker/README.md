# Day 83: Mood-Based Movie & Series Picker (MoodReel) 🍿

> Pick a mood, spin the Mood Reel, and let it land on your next movie or series. Save the good ones to your watchlist and share your pick as a ticket-style card.

![MoodReel screenshot](./screenshot.png)

**Type:** Browser extension (Manifest V3) · **Difficulty:** Medium · **Download:** [mood-movie-series-picker.zip](./dist-zip/mood-movie-series-picker.zip)

## Why it's cool
- 🎰 **Mood Reel spin:** titles race through a slot-machine reel with blinking lights, slow down and land on your pick, then confetti bursts. Deciding what to watch becomes a tiny game
- 😄 **10 mood emojis:** Happy, Need a hug, Pumped, Bored, Romantic, Spooky, Mind-blown, Motivated, Chill and Nostalgic, each with its own curated pool of picks
- 📤 **Shareable pick card:** one click turns your pick into a 1080×1350 cinema-ticket PNG with the mood, rating and synopsis, ready to download or copy and send to friends
- 🔖 **Watchlist that tracks progress:** mark titles as watched, see a progress bar, filter by To watch / Watched, and clear finished ones
- 💎 Dark glassmorphism design with a rose-to-violet gradient accent, glowing mood buttons, film-strip poster art and smooth micro-animations
- 🍿 Friendly empty states with sample crowd favourites you can add in one tap
- 📦 Plain HTML, CSS and JS. No build step, no API key, no network requests. 81 bundled titles, and your watchlist stays in `chrome.storage`

## Features
- Mood grid with 10 moods; the header tagline changes to match the mood you pick
- Movies / Series / All filter
- Slot-machine Mood Reel with a decelerating spin, blinking marquee lights and a golden landing glow
- No-repeat spins: recently shown titles are skipped until most of the pool has been seen
- Pick card with a gradient film-strip poster, genre icon, year, runtime or seasons, genres, rating and a short synopsis
- **+ Watchlist**, **🎲 Next** (spin again) and **Share** actions on every pick
- Watchlist tab with watched progress, filters, share, mark watched and remove
- Confetti when the reel lands, when you save a pick and when you mark something watched
- Remembers your watchlist, last mood type filter and last pick
- Keyboard: `Space` spins, `Esc` closes the share card; `Alt+Shift+M` opens the popup
- Works offline, and also opens as a normal web page (falls back to `localStorage`)
- Respects `prefers-reduced-motion`

## Install

### Option 1: Load unpacked (from this repo)
1. Download or clone the repo: `git clone https://github.com/ashswin-git/daily-code.git`
2. Open `chrome://extensions` (or `edge://extensions` in Edge)
3. Turn on **Developer mode**
4. Click **Load unpacked** and select the `day-83-mood-movie-series-picker` folder
5. Pin **MoodReel** from the puzzle-piece menu and click it to start

### Option 2: From the zip
1. Download [`dist-zip/mood-movie-series-picker.zip`](./dist-zip/mood-movie-series-picker.zip)
2. Unzip it anywhere
3. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the unzipped folder

## How to use
1. Tap a mood emoji
2. Optionally choose **Movies** or **Series**
3. Press **Spin the Mood Reel** and wait for it to land
4. Save it with **+ Watchlist**, spin again with **Next**, or share it as a card

## How it works
- `data.js` holds 10 moods and 81 hand-picked movies and series (Bollywood, Hollywood, Korean, Spanish and more), each tagged with the moods it fits
- `popup.js` builds a long strip of random titles that ends on the chosen pick, then animates it with a CSS `cubic-bezier` ease-out so it slows down like a real reel
- The watchlist is stored in `chrome.storage.local` (or `localStorage` outside the extension)
- The share card is drawn on a `<canvas>` and exported as PNG
- Genre icons are inline SVGs, so they look the same on every system

## Files
```
manifest.json      MV3 manifest (storage permission only)
popup.html/css/js  the popup UI and logic
data.js            moods + 81 curated movies and series
icons/             16, 32, 48, 128 px icons
fonts/             Poppins (bundled locally, SIL Open Font License)
dist-zip/          ready-to-install zip
screenshot.png     popup screenshot
```

## Built with
- JavaScript, HTML, CSS (no framework, no build step)
- Chrome Extensions Manifest V3: `chrome.storage`
- Canvas (confetti and share card), inline SVG icons
- [Poppins](https://fonts.google.com/specimen/Poppins) font, bundled locally
- Python + Pillow (icons), Playwright + headless Chromium (screenshot)
