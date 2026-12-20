# Day 82: DSA Quiz Master 🧠

> Crack CSE interviews, one MCQ at a time. A colourful terminal quiz that turns DSA revision into a streak-chasing game with XP levels, badges and a topic-wise scorecard.

![DSA Quiz Master CLI Screenshot](./screenshot.png)

**Format:** [CLI] Python 3 terminal app with Rich
**Difficulty:** Medium

## Why it's cool
- 🏅 **Badges, XP & Levels (wow feature):** every correct answer earns XP boosted by a streak multiplier (3 in a row = 1.5x, 5 = 2x, 8 = 3x), levelling you up from Intern to Principal · Interview God, and 11 unlockable achievements like On Fire, Speedster, Comeback Kid and Topic Master turn revision into a game you want to keep playing
- 📊 **Topic-wise scorecard:** after each quiz see accuracy bars and a Mastery label (Mastered / Strong / Practice / Revise) for every topic, plus a Weak-Spot Drill that serves questions from the topics you struggle with
- 💡 **Explanations after every answer:** each question tells you *why* the right option is right, so a wrong answer becomes a mini lesson
- 🌈 Gradient ASCII banner, KPI result cards, difficulty pills and a Tokyo Night inspired palette
- ⏳ Loading spinners and progress bars while the question deck is shuffled, and a quiz progress bar on every question

## Features
- 49 hand-written CSE interview MCQs across 8 topics: Arrays, Linked Lists, Trees, Graphs, Sorting & Searching, Dynamic Programming, Complexity, and OS & DBMS
- Game modes: Mixed Interview Round, Topic Practice, Weak-Spot Drill and Hard Mode (Medium + Hard only)
- Choose how many questions per quiz; answer with A-D or 1-4, press Q to end early
- Difficulty-weighted scoring: Easy 10 XP, Medium 15 XP, Hard 20 XP
- Grades S / A / B / C / D with a motivational message on the results screen
- Achievements: First Steps, Perfect Score, On Fire, Unstoppable, Speedster, Comeback Kid, All-Rounder, Topic Master, Hard Hitter, Veteran, Interview Ready
- Lifetime progress screen with topic mastery, best quiz per topic and recent attempts
- Scores, XP and badges saved locally in `~/.dsa_quiz/scores.json` (override with `--data` or `DSA_QUIZ_DATA`)
- Non-interactive modes for demos, screenshots and testing: `--demo`, `--stats`, `--export-svg`, `--selftest`

## How to install & run
```bash
cd day-82-dsa-quiz-master
pip install -r requirements.txt

python3 dsa_quiz.py                        # play (interactive menu)
python3 dsa_quiz.py --demo                 # sample results dashboard, no input needed
python3 dsa_quiz.py --stats                # your saved progress and badges
python3 dsa_quiz.py --export-svg out.svg   # export the demo dashboard as SVG
python3 dsa_quiz.py --reset                # delete saved scores
python3 dsa_quiz.py --selftest             # run the automated tests
python3 dsa_quiz.py --help                 # all options
```

Tip: use a terminal at least 124 columns wide for the full banner.

## Built with
Python 3, Rich.
