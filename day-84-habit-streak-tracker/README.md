# Day 84: Habit Streak Tracker 🔥

> Keep the fire alive. A premium dark desktop app that turns daily habits into GitHub-style contribution grids, glowing streak flames and unlockable achievements.

![Habit Streak Tracker screenshot](./screenshot.png)

**Format:** [EXE] Windows desktop app (Python + CustomTkinter), single-file `.exe`
**Difficulty:** Medium

## Download

- ⬇️ **Windows:** [HabitStreakTracker.exe](https://github.com/ashswin-git/daily-code/releases/download/day-84-exe/HabitStreakTracker.exe) (from the [Day 84 release](https://github.com/ashswin-git/daily-code/releases/tag/day-84-exe)). No Python install needed, just double-click.
- 🐍 **From source:** see install steps below (Windows, macOS, Linux).

## Why it's cool

- 🔥 **Living streak fire (wow feature):** every habit has an animated flame that flickers and throws sparks, and grows bigger and hotter as the streak climbs, so keeping a streak feels rewarding at a glance
- 🟩 **GitHub-style contribution grid:** 27 weeks of history per habit, colour-coded by the habit's own accent colour; squares glow brighter as the streak behind them gets longer (3, 7 and 14+ days), with hover tooltips and click-to-toggle for missed days
- 🎉 **Confetti + achievement toasts:** checking in today launches a confetti burst, and 8 achievements (First Spark, On Fire, Blazing, Unstoppable, Half Century, Perfect Day...) pop up as toast notifications when unlocked
- 🌑 Premium dark UI with an orange → pink → violet gradient accent, rounded cards and a count-up streak number, never default grey tkinter
- 🧪 Opens with realistic sample data on first launch, so the grid and flames look alive immediately

## Features

- Create, edit and delete habits with 14 icons and 8 accent colours
- One-click **Check in today** button (or press Space); click again to undo
- Current streak, best streak, 30-day completion rate and total check-ins per habit
- Sidebar lists every habit with its live streak and whether it is done today
- Last 7 days strip with a highlighted "Today" marker
- Streak stays alive until the end of the day: if today is still open, yesterday's streak still counts
- Click any past day in the grid to fix a forgotten check-in
- Everything is saved locally as JSON (`%APPDATA%\HabitStreakTracker\habits.json` on Windows, `~/.local/share/HabitStreakTracker/habits.json` on Linux), written atomically, with automatic recovery if the file is damaged
- `--demo`, `--data`, `--today`, `--no-anim` and `--selftest` options for demos and testing

## How to install & run

```bash
cd day-84-habit-streak-tracker
pip install -r requirements.txt

python habit_streak_tracker.py              # launch the app
python habit_streak_tracker.py --demo       # fresh sample data, nothing is saved
python habit_streak_tracker.py --selftest   # run the headless logic tests
python habit_streak_tracker.py --help       # all options
```

### Build the .exe yourself

```bash
pip install pyinstaller
pyinstaller --onefile --windowed --collect-all customtkinter --name HabitStreakTracker habit_streak_tracker.py
```

The Windows `.exe` is also built automatically by the [`Build EXE`](../.github/workflows/build-exe.yml) workflow when a `day-*-exe` tag is pushed.

## Built with

Python 3, CustomTkinter, Pillow, Tkinter, JSON.
