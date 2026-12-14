# Day 76: Exam Countdown & Smart Study Planner 🎯

> Add your exams, get a daily plan that spreads every topic before exam day, and watch your streak 🔥 grow. Built for B.Tech students who study best with a ticking clock.

![ExamOrbit screenshot](./screenshot.png)

**Live demo:** https://ashswin-git.github.io/daily-code/day-76-exam-countdown-study-planner/

**Difficulty:** Medium

## Why it's cool
- ⏳ A live countdown (days, hours, minutes, seconds) to your next exam, so the deadline feels real
- 🧠 Auto study plan: topics are spread evenly from today until the exam, and re-spread when you change the date or add topics
- 🎉 Finish the day's plan and confetti pops, and your 🔥 streak goes up
- 💍 Animated progress rings for each subject, with count-up numbers
- 🖼️ One-tap shareable progress card (PNG) for your story or study group
- 🌗 Glassmorphism dark theme with a light mode, and mobile-friendly layout
- 📦 Zero dependencies: plain HTML, CSS and JS, your data stays in your browser

## Features
- Add subjects with an exam date, icon and a topic list (one per line or comma separated)
- Countdown card per exam with urgency badge (On track, This week, Crunch time)
- Daily plan grouped by subject, tick topics off, untick to undo
- Subject detail view with the scheduled date for every remaining topic
- Edit the exam date, add topics later, delete an exam
- Streak counter that only grows when the whole day's plan is done
- Dark/light toggle, saved in localStorage along with all your data
- Sample data on first open (clear it with one click)
- Export or share the progress card as a PNG (canvas)

## How to use
1. Open the live link, or run it locally: open `index.html` in a browser (no build step), or run `python3 -m http.server` in this folder.
2. Tap **Add exam**, enter the subject, date and topics.
3. Check **Today's plan** and tick topics as you finish them.
4. Complete everything for the day to see the confetti and keep your streak.
5. Tap **Share card** to download your progress as an image.

## Built with
HTML, CSS, vanilla JavaScript, Canvas API, Google Fonts (Poppins).

## Screenshots
Mobile view: [screenshot-mobile.png](./screenshot-mobile.png)
