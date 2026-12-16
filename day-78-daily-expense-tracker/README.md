# Day 78: Daily Expense Tracker 💸

> Know where every rupee goes. A premium expense tracker with a living budget health ring, animated charts, confetti when you're under budget and a roast mode that calls you out when you're not.

![Daily Expense Tracker screenshot](./screenshot.png)

**Type:** Android app (APK) + web app · **Difficulty:** Medium

📱 **Download APK:** [Releases → day-78-apk](https://github.com/ashswin-git/daily-code/releases/tag/day-78-apk) · 🌐 **Live web app:** [ashswin-git.github.io/daily-code/day-78-daily-expense-tracker](https://ashswin-git.github.io/daily-code/day-78-daily-expense-tracker/)

## Why it's cool
- 🩺 **Budget health ring** that fills as you spend and shifts colour: green when healthy, amber when you are on pace to overshoot, glowing and pulsing red when you go over
- 🎉 **Confetti** when a health check says you're under budget
- 🔥 **Roast mode:** cross your budget and the app roasts you ("Your savings account called. It wants to see other people. 💔") with an emoji rain
- 📸 **Shareable monthly summary card:** one tap renders a 1080×1350 PNG with your spend, budget, top categories and a verdict, ready to download or share
- 🍩 **Animated donut chart** by category; tap a slice or a category to filter your transactions
- 📊 **Daily spending bars** with a dashed "safe daily limit" line, today's bar glowing, and over-limit days in red
- 💎 Dark glassmorphism with a violet → pink → orange gradient accent, plus a light mode
- 🔒 No account, no server, no tracking. Everything stays in `localStorage` on your device

## Features
- Add, edit and delete expenses from a smooth bottom sheet: big ₹ amount, quick +50/+100/+500/+1000 chips, 10 emoji categories, note and date
- Categories: 🍔 Food, 🛒 Groceries, 🚕 Transport, 🛍️ Shopping, 💡 Bills, 🎬 Fun, 💊 Health, 📚 Study, ✈️ Travel, 📦 Other
- Monthly budget in ₹ (Indian number format, e.g. ₹1,20,000)
- "Left this month", "Safe to spend per day" and "Month-end pace" projections
- Today, last 7 days and daily average stat cards with count-up numbers
- Month switcher to browse past months
- Transactions grouped by day with daily totals and category filter chips
- Friendly empty state with a one-tap **sample data** mode (and a "Start fresh" button)
- Export all expenses to CSV
- Toggles for roast mode and confetti
- Dark/light theme toggle (remembered)
- Keyboard: `N` adds an expense, `Esc` closes sheets
- Mobile-first, safe-area aware, respects `prefers-reduced-motion`

## Install / open

### Android (APK)
1. Open the [day-78-apk release](https://github.com/ashswin-git/daily-code/releases/tag/day-78-apk) on your phone
2. Download the `.apk` file under **Assets**
3. Open it and allow "Install unknown apps" for your browser if Android asks
4. Launch **Expense Tracker** from your home screen

> It is a debug build signed with the standard Android debug key, so Play Protect may show a warning. That is normal for apps installed outside the Play Store.

### Web
Open the live app: **https://ashswin-git.github.io/daily-code/day-78-daily-expense-tracker/**

Or run it locally (no build step):
```bash
git clone https://github.com/ashswin-git/daily-code.git
cd daily-code/day-78-daily-expense-tracker/www
python3 -m http.server 8080   # then open http://localhost:8080
```

### Build the APK yourself
Needs Node.js 18+, JDK 17 and the Android SDK.
```bash
cd day-78-daily-expense-tracker
npm install
npx cap add android
bash android-assets.sh        # custom icon, splash and splash colour
npx cap sync android
cd android && ./gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```
The repo's [`build-apk.yml`](../.github/workflows/build-apk.yml) workflow does all of this automatically when a `day-78-apk` tag is pushed and attaches the APK to a GitHub Release.

## Files
```
index.html             redirects to www/ (so the Pages URL works)
www/index.html         the app
www/style.css          glassmorphism theme, animations, dark/light
www/app.js             state, charts, health ring, roast mode, share card
www/fonts/             Poppins (bundled locally, SIL Open Font License)
www/icons/             web app icons
capacitor.config.json  app name "Expense Tracker", id com.ashswin.expensetracker
package.json           Capacitor dependencies
android-res/           Android launcher icons, adaptive icon and splash images
android-assets.sh      copies android-res/ into the generated Android project
resources/icon.png     1024 px app icon
```

## Built with
- JavaScript, HTML, CSS (no framework, no build step)
- SVG (budget ring and donut chart), Canvas API (confetti and share card), `localStorage`
- [Capacitor](https://capacitorjs.com/) 6 (`@capacitor/core`, `@capacitor/cli`, `@capacitor/android`) for the Android app
- Gradle + Android SDK + JDK 17, built on GitHub Actions
- [Poppins](https://fonts.google.com/specimen/Poppins) font, bundled locally
- GitHub Pages (web hosting) and GitHub Releases (APK download)
- Python + Pillow (icons, splash and screenshot), Playwright + headless Chromium (testing and screenshot)
