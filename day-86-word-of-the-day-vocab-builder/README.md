# Day 86: Word of the Day Vocab Builder (WordSpark) ✨📖

> One word a day. A sharper you. A premium vocab builder with a 3D flip Word of the Day card, Hindi clues, memory hooks, quizzes on your past words and a shareable word poster.

![WordSpark screenshot](./screenshot.png)

**Type:** Android app (APK) + web app · **Difficulty:** Medium

📱 **Download APK:** [Releases → day-86-apk](https://github.com/ashswin-git/daily-code/releases/tag/day-86-apk) · 🌐 **Live web app:** [ashswin-git.github.io/daily-code/day-86-word-of-the-day-vocab-builder](https://ashswin-git.github.io/daily-code/day-86-word-of-the-day-vocab-builder/)

## Why it's cool
- 🃏 **3D flip Word of the Day card:** the front shows the word in Playfair Display, IPA, part of speech, meaning and a Hindi/Hinglish clue; tap to flip for two real examples, synonyms, antonyms and a clever memory hook
- 🔊 **Pronunciation** with the Web Speech API and animated sound bars while the word is spoken
- 📸 **Share Card (PNG):** one tap renders a gorgeous 1080×1350 poster of the word on a canvas, ready to download or share
- 🎯 **Quiz on past words:** three modes (Meaning Match, Fill-in-the-Blank Example, Synonym Blitz) built only from words you have already unlocked, with a combo multiplier, instant explanations and confetti at 80%+
- 🔎 **Live Word Lookup** powered by the free, no-key Free Dictionary API: search any English word and save it to your Vault (falls back to the built-in bank when offline)
- 🔥 Streak fire pill, animated daily goal ring and 7-day activity dots keep you coming back
- 💎 Dark glassmorphism in midnight indigo, electric violet and warm gold, plus a light mode
- 🔒 No account, no server, no tracking. Everything stays in `localStorage` on your device

## Features
- 68 curated GRE, placement, tech and everyday power words, each with IPA, part of speech, meaning, Hindi/Hinglish clue, two examples (college/daily + professional/tech), synonyms, antonyms, memory hook, category and difficulty
- A new Word of the Day every day, picked deterministically from the bank, plus a **Next Word** explorer to browse more
- **Mark Mastered** with a confetti burst, XP and a sound effect; **Bookmark** words to revise later
- Daily goal: flip today's card, master or bookmark it, and finish a quiz
- Your Vault opens pre-seeded with the past week's words (4 mastered, 2 bookmarked, 5-day streak, 320 XP) so it looks alive from the first launch
- Vault search across words, meanings, Hindi clues and synonyms, with All / Learning / Mastered / Bookmarked filters and expandable word cards
- Quiz progress bar, combo streak multiplier (up to x4 XP), quiz history and best score per mode
- Stats: mastery ring, XP levels (Novice → Apprentice → Wordsmith → Lexicon Master → Word Wizard), accuracy chart and 8 unlockable badges
- Sound mute toggle and dark/light theme toggle (remembered)
- Mobile-first, safe-area aware, large touch targets, respects `prefers-reduced-motion`

## Install / open

### Android (APK)
1. Open the [day-86-apk release](https://github.com/ashswin-git/daily-code/releases/tag/day-86-apk) on your phone
2. Download the `.apk` file under **Assets**
3. Open it and allow "Install unknown apps" for your browser if Android asks
4. Launch **WordSpark** from your home screen

> It is a debug build signed with the standard Android debug key, so Play Protect may show a warning. That is normal for apps installed outside the Play Store.

### Web
Open the live app: **https://ashswin-git.github.io/daily-code/day-86-word-of-the-day-vocab-builder/**

Or run it locally (no build step):
```bash
git clone https://github.com/ashswin-git/daily-code.git
cd daily-code/day-86-word-of-the-day-vocab-builder/www
python3 -m http.server 8080   # then open http://localhost:8080
```

### Build the APK yourself
Needs Node.js 18+, JDK 17 and the Android SDK.
```bash
cd day-86-word-of-the-day-vocab-builder
npm install
npx cap add android
bash android-assets.sh        # custom icon, splash and splash colour
npx cap sync android
cd android && ./gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```
The repo's [`build-apk.yml`](../.github/workflows/build-apk.yml) workflow does all of this automatically when a `day-86-apk` tag is pushed and attaches the APK to a GitHub Release.

## Files
```
index.html             redirects to www/ (so the Pages URL works)
www/index.html         the app
www/style.css          glassmorphism theme, 3D flip card, animations, dark/light
www/app.js             state, vault, quiz engine, stats, lookup, share card
www/words.js           the 68-word vocabulary bank
www/fonts/             Playfair Display + Plus Jakarta Sans (bundled locally, SIL Open Font License)
www/icons/             web app icons
capacitor.config.json  app name "WordSpark", id com.ashswin.vocabbuilder
package.json           Capacitor dependencies
android-res/           Android launcher icons, adaptive icon and splash images
android-assets.sh      copies android-res/ into the generated Android project
resources/icon.png     1024 px app icon
tools/make_assets.py   regenerates icons and splash screens
```

## Built with
- JavaScript, HTML, CSS (no framework, no build step)
- CSS 3D transforms (flip card), SVG (goal, score and mastery rings), Canvas API (confetti and share card), `localStorage`
- Web Speech API (pronunciation) and Web Audio API (sound effects)
- [Free Dictionary API](https://dictionaryapi.dev/) for live word lookup (free, no key)
- [Capacitor](https://capacitorjs.com/) 6 (`@capacitor/core`, `@capacitor/cli`, `@capacitor/android`) for the Android app
- Gradle + Android SDK + JDK 17, built on GitHub Actions
- [Playfair Display](https://fonts.google.com/specimen/Playfair+Display) and [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) fonts, bundled locally
- GitHub Pages (web hosting) and GitHub Releases (APK download)
- Python + Pillow (icons, splash screens and screenshot), Playwright + headless Chromium (testing and screenshots)
