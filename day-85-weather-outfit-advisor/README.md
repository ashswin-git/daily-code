# Day 85: Weather & Outfit Advisor 🌦️👕

> Open the popup, see live weather with animated icons, and instantly know what to wear and what to carry today.

![Weather & Outfit Advisor Screenshot](./screenshot.png)

**Type:** Browser extension (Manifest V3) · **Difficulty:** Medium · **Download:** [weather-outfit-advisor.zip](./dist-zip/weather-outfit-advisor.zip)

Direct zip download: [weather-outfit-advisor.zip](https://github.com/ashswin-git/daily-code/raw/master/day-85-weather-outfit-advisor/dist-zip/weather-outfit-advisor.zip)

## Why it's cool
- 🎨 **Weather-adaptive design:** the whole popup smoothly shifts its gradient for Sunny, Cloudy, Rainy, Stormy, Snowy and Clear Night, with matching background particles (sun dust, rain streaks, snow, twinkling stars, lightning flashes)
- ☀️ **Animated weather icons:** custom SVG + CSS art with rotating sun rays, drifting clouds, falling rain, flashing lightning, drifting snow and a floating moon with twinkling stars. No static emojis for the weather itself
- 👕 **Smart Outfit Advisor:** recommends Top, Bottom, Footwear and Layer from the live feels-like temperature, rain chance, wind and UV index
- 🎓 **Vibe Switcher:** College/Casual, Formal/Office and Sporty/Gym instantly restyle the outfit picks
- 🎒 **What to Carry checklist:** smart essentials (umbrella, sunscreen, sunglasses, water bottle, jacket, lip balm and more) with tick-off checkboxes and an animated readiness ring
- 🔥 **Desi Roast / Fun Mode:** switch clean pro tips for witty Hinglish quips like "42°C hai bhai, sunscreen lagao warna tandoori ban jaoge"
- 📤 **Shareable Outfit Card:** renders a 1080×1350 PNG with the city, live temperature, weather badge, outfit picks, carry list and the tip or roast
- 🌍 **Live Open-Meteo data, no API key:** current conditions plus a 6-hour mini forecast, city search, preset chips, My Location and a saved favourite city

## Features
- Current temperature (count-up animation), feels-like, today's high/low, condition and day/night state
- Humidity, wind speed, UV index and rain chance stat tiles
- Animated SVG comfort-score ring (0–100) based on feels-like temperature, humidity, wind, rain and storms
- Next 6 hours strip with mini animated icons, temperature and rain probability
- City search via the Open-Meteo Geocoding API with keyboard navigation
- Quick preset chips: New Delhi, Mumbai, Bengaluru, Jaipur, Kolkata, London, Tokyo
- "My Location" button using `navigator.geolocation` with a graceful fallback message if denied
- Favourite city (star) and last viewed city remembered in `chrome.storage.local` (falls back to `localStorage` so it also works as a normal web page)
- °C / °F toggle and Dark / Light theme toggle
- Offline demo weather with a friendly notice if the network fails, so the popup never looks broken
- Glassmorphism cards, Poppins typography with system-ui fallback, hover card lift and smooth micro-animations
- Respects `prefers-reduced-motion`

## Install

### Option 1: Load unpacked (from this repo)
1. Download or clone the repo: `git clone https://github.com/ashswin-git/daily-code.git`
2. Open `chrome://extensions` (or `edge://extensions` in Edge)
3. Turn on **Developer mode**
4. Click **Load unpacked** and select the `day-85-weather-outfit-advisor` folder
5. Pin **Weather & Outfit Advisor** from the puzzle-piece menu and click it

### Option 2: From the zip
1. Download [`dist-zip/weather-outfit-advisor.zip`](https://github.com/ashswin-git/daily-code/raw/master/day-85-weather-outfit-advisor/dist-zip/weather-outfit-advisor.zip)
2. Unzip it anywhere
3. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the unzipped folder

You can also open `popup.html` directly in a browser tab.

## How to use
1. Pick a preset city, search for any city, or tap the location button
2. Check the live weather, comfort score and next 6 hours
3. Switch the vibe (College, Formal, Sporty) to see outfit picks for your day
4. Tick off carry items as you pack
5. Turn on **Roast mode** for Hinglish weather quips
6. Click **Share Outfit Card (PNG)** and download the card

## How it works
- `app.js` calls the Open-Meteo Forecast API (`current`, `hourly`, `daily`) and maps WMO weather codes plus `is_day` to a condition, a theme and an animated SVG icon
- Outfit rules bucket the feels-like temperature into hot, warm, mild, cool and cold, then adjust footwear and layers for rain, snow, wind and UV, with a separate clothing set per vibe
- The carry list is built from the same signals (rain chance, UV, cold, fog, night)
- The share card is drawn on a hidden `<canvas>` and exported as PNG
- Background particles are drawn on a full-popup canvas and change with the weather theme

## Files
```
manifest.json      MV3 manifest (storage + Open-Meteo host permissions)
popup.html         popup markup
style.css          themes, glassmorphism and animations
app.js             weather fetching, advisor logic, icons and share card
icons/             16, 32, 48, 128 px icons
dist-zip/          ready-to-install zip
tools/             Pillow script that draws the icons
screenshot.png     popup screenshot
```

## Built with
- HTML5, CSS3, Vanilla JavaScript (no framework, no build step)
- Chrome Extensions Manifest V3: `chrome.storage`
- [Open-Meteo Forecast API](https://open-meteo.com/) and [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) (free, no key)
- Canvas API (particles and share card), inline animated SVG icons
- [Poppins](https://fonts.google.com/specimen/Poppins) from Google Fonts
- Python + Pillow (icons), Playwright + headless Chrome (testing and screenshot)
