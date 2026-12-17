# Day 79: Attendance Calculator 📊

> Bunk smart, not hard. BunkMeter tells you, subject by subject, exactly how many classes you can safely skip or must attend to stay above the 75% rule, before you find out the hard way.

![BunkMeter screenshot](./screenshot.png)

**Live demo:** https://ashswin-git.github.io/daily-code/day-79-attendance-calculator/

**Difficulty:** Medium

## Why it's cool
- 🧪 **Bunk Planner:** drag a slider to simulate skipping (or attending) the next N classes and watch a live meter show if you'd still be safe
- 🎛️ Animated speedometer gauge with a bouncing needle for your overall attendance, plus a marker for your target
- 💍 Progress ring per subject with SAFE, ON EDGE or DANGER tags
- 🔥 Roast mode (Hinglish) or 😇 praise mode messages based on how many subjects are in danger
- 🎉 Confetti the moment every subject is safe
- 🖼️ One-tap attendance report card downloaded as a PNG, ready for your story or class group
- 🌗 Glassmorphism dark theme with a light mode, mobile-friendly, zero dependencies

## Features
- Configurable target (50% to 95%, default 75%); everything recalculates instantly
- For each subject: "you can safely bunk X classes" or "attend Y classes in a row to hit the target"
- Quick ✅ Present / ❌ Absent buttons to log today's class in one tap
- Add, edit and delete subjects with an emoji icon, attended and total classes (with validation)
- Overall stats: safe subjects, danger subjects, total bunks left, total classes to attend
- Count-up numbers, animated rings, hover and micro-animations
- Sample B.Tech CSE subjects (DSA, DBMS, OS, COA, Maths III, Python Lab) on first open, clear them with one click
- Everything (subjects, target, theme, mode) saved in localStorage

## The maths
With `a` classes attended out of `t` and target `p`:
- Safe bunks = `floor(a / p - t)` (largest `k` where `a / (t + k) >= p`)
- Classes to attend = `ceil((p * t - a) / (1 - p))` (smallest `n` where `(a + n) / (t + n) >= p`)

## How to open
1. Open the live link, or run it locally: open `index.html` in a browser (no build step), or run `python3 -m http.server` in this folder.
2. Replace the sample subjects with yours (tap **clear** or edit each card).
3. Tap ✅ / ❌ after every class, and use the **Bunk Planner** before you skip.
4. Tap **Report card** to download your attendance summary as an image.

## Built with
HTML, CSS, vanilla JavaScript, SVG, Canvas API, localStorage, Google Fonts (Poppins).

## Screenshots
Mobile view: [screenshot-mobile.png](./screenshot-mobile.png)
