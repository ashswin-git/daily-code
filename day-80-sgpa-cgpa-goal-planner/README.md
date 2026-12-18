# Day 80: SGPA/CGPA Calculator & Goal Planner 🎓

> Know your grades, own your goal. GradePulse turns your semester marksheets into a live CGPA dashboard and tells you exactly which grades you need next semester to hit your target.

![GradePulse CLI Screenshot](./screenshot.png)

**Format:** [CLI] Python 3 terminal app with Rich
**Difficulty:** Medium

## Why it's cool
- 🎯 **Target CGPA Goal Planner:** set a target like 8.80 and it works out the exact average SGPA you need across your remaining semesters, with a Feasibility Meter (Smooth Sailing / Achievable Push / Beast Mode / Impossible)
- 🧾 **Next-Semester Grade Recipe:** turns that required SGPA into a concrete plan, e.g. "Across 21 credits: aim for 1x O (10), 7x A+ (9)", mapped subject by subject
- 🔮 **What-If Grade Simulator:** change any subject's grade and instantly see the SGPA, CGPA and target-gap delta, without touching your saved data
- 🏅 **Achievement Badges:** Upward Streak, 9-Pointer, 8.5+ Club, Target Locked, O-Grade Ace, No Backlogs and Credit Warrior
- 🖼️ **Shareable SVG report card:** export the whole dashboard as a styled dark-theme SVG in one command
- 🌈 Gradient ASCII banner, KPI cards, color-coded grade pills and an SGPA trend bar chart in a Tokyo Night inspired palette

## Features
- SGPA per semester and credit-weighted CGPA on the Indian 10-point CBCS scale (O=10, A+=9, A=8, B+=7, B=6, C=5, P=4, F=0)
- Percentage conversion with switchable formulas: CGPA x 9.5, (CGPA - 0.75) x 10 (AICTE), or CGPA x 10
- Academic standing: Outstanding, First Class with Distinction, First Class, Second Class, Pass Class
- Semester breakdown table with running CGPA, O-grade count and trend vs the previous semester
- Add, edit, rename and delete semesters and subjects (half credits like 1.5 supported)
- Pre-loaded realistic B.Tech CSE Semester 1-3 sample data on first run; start fresh or restore the sample from Settings
- Everything saved locally in `data/grades.json`
- Built-in self-test covering the SGPA/CGPA maths, goal planner, recipe solver, JSON storage and SVG export

## The maths
- SGPA = Σ(credits x grade point) / Σ(credits) for one semester
- CGPA = Σ(credits x grade point) / Σ(credits) across all semesters
- Required average SGPA = (target x (credits done + credits left) - points earned) / credits left

## How to install & run
```bash
cd day-80-sgpa-cgpa-goal-planner
pip install -r requirements.txt

python3 gradepulse.py                        # full interactive menu-driven dashboard
python3 gradepulse.py --demo                 # render the full dashboard with sample data
python3 gradepulse.py --goal 8.8             # quick goal planner check against your saved data
python3 gradepulse.py --export-svg out.svg   # export the dashboard as a dark SVG report card
python3 gradepulse.py --selftest             # run the automated tests
python3 gradepulse.py --help                 # all options
```

Add `--demo` to `--export-svg` to export the sample dashboard instead of your saved data. Use `--width 112` to control the render width.

## Built with
Python 3, Rich.
