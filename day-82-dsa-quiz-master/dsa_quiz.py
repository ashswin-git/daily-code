#!/usr/bin/env python3
"""DSA Quiz Master - CSE interview MCQ practice in your terminal.

Built with Python 3 and Rich.
"""
from __future__ import annotations

import argparse
import json
import os
import random
import sys
import tempfile
import time
from datetime import datetime
from pathlib import Path

try:
    from rich import box
    from rich.align import Align
    from rich.columns import Columns
    from rich.console import Console, Group
    from rich.panel import Panel
    from rich.progress import BarColumn, Progress, SpinnerColumn, TextColumn
    from rich.prompt import Prompt
    from rich.rule import Rule
    from rich.table import Table
    from rich.terminal_theme import TerminalTheme
    from rich.text import Text
except ImportError:  # pragma: no cover
    sys.stderr.write("Rich is required. Install it with: pip install rich\n")
    sys.exit(1)

from questions import QUESTIONS, TOPICS

VERSION = "1.0.0"
WIDTH = 124
DATA_FILE = Path(os.environ.get("DSA_QUIZ_DATA", Path.home() / ".dsa_quiz" / "scores.json"))

# ---------------------------------------------------------------- palette ---
CYAN = "#7dcfff"
BLUE = "#7aa2f7"
VIOLET = "#bb9af7"
MAGENTA = "#ff7ad9"
EMERALD = "#9ece6a"
TEAL = "#73daca"
AMBER = "#e0af68"
ORANGE = "#ff9e64"
RED = "#f7768e"
FG = "#c0caf5"
MUTED = "#8b93b8"
DIM = "#565f89"
BG = "#1a1b26"

TOKYO_NIGHT = TerminalTheme(
    (26, 27, 38),
    (192, 202, 245),
    [(21, 22, 30), (247, 118, 142), (158, 206, 106), (224, 175, 104),
     (122, 162, 247), (187, 154, 247), (125, 207, 255), (169, 177, 214)],
    [(86, 95, 137), (247, 118, 142), (158, 206, 106), (224, 175, 104),
     (122, 162, 247), (187, 154, 247), (125, 207, 255), (192, 202, 245)],
)

GRAD = ["#ff7ad9", "#d98cf0", "#bb9af7", "#9b9df7", "#7aa2f7", "#7cb8fb", "#7dcfff"]

BANNER = [
    "██████╗ ███████╗ █████╗    ██████╗ ██╗   ██╗██╗███████╗   ███╗   ███╗ █████╗ ███████╗████████╗███████╗██████╗ ",
    "██╔══██╗██╔════╝██╔══██╗  ██╔═══██╗██║   ██║██║╚══███╔╝   ████╗ ████║██╔══██╗██╔════╝╚══██╔══╝██╔════╝██╔══██╗",
    "██║  ██║███████╗███████║  ██║   ██║██║   ██║██║  ███╔╝    ██╔████╔██║███████║███████╗   ██║   █████╗  ██████╔╝",
    "██║  ██║╚════██║██╔══██║  ██║▄▄ ██║██║   ██║██║ ███╔╝     ██║╚██╔╝██║██╔══██║╚════██║   ██║   ██╔══╝  ██╔══██╗",
    "██████╔╝███████║██║  ██║  ╚██████╔╝╚██████╔╝██║███████╗   ██║ ╚═╝ ██║██║  ██║███████║   ██║   ███████╗██║  ██║",
    "╚═════╝ ╚══════╝╚═╝  ╚═╝   ╚══▀▀═╝  ╚═════╝ ╚═╝╚══════╝   ╚═╝     ╚═╝╚═╝  ╚═╝╚══════╝   ╚═╝   ╚══════╝╚═╝  ╚═╝",
]

DIFF_STYLE = {"Easy": EMERALD, "Medium": AMBER, "Hard": RED}
DIFF_POINTS = {"Easy": 10, "Medium": 15, "Hard": 20}
LETTERS = "ABCD"


def lerp(c1: str, c2: str, t: float) -> str:
    a = [int(c1[i:i + 2], 16) for i in (1, 3, 5)]
    b = [int(c2[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(a, b))


def grad_color(t: float, stops: list[str] = GRAD) -> str:
    t = min(max(t, 0.0), 1.0)
    pos = t * (len(stops) - 1)
    i = min(int(pos), len(stops) - 2)
    return lerp(stops[i], stops[i + 1], pos - i)


def gradient_text(s: str, stops: list[str] = GRAD, bold: bool = True) -> Text:
    t = Text()
    n = max(len(s) - 1, 1)
    for i, ch in enumerate(s):
        t.append(ch, style=("bold " if bold else "") + grad_color(i / n, stops))
    return t


def banner() -> Group:
    lines = []
    width = max(len(l) for l in BANNER)
    for row, line in enumerate(BANNER):
        t = Text()
        for col, ch in enumerate(line.ljust(width)):
            t.append(ch, style="bold " + grad_color(col / width * 0.8 + row / len(BANNER) * 0.2))
        lines.append(t)
    tag = gradient_text("⚡  Crack CSE interviews, one MCQ at a time  ⚡", [CYAN, VIOLET, MAGENTA])
    return Group(*lines, Text(""), tag)


def header_panel() -> Panel:
    return Panel(Align.center(banner()), border_style=VIOLET, box=box.DOUBLE,
                 subtitle=f"[{MUTED}]Day 82 · 100 Days of Code · v{VERSION}[/]", padding=(1, 2))


# ---------------------------------------------------------------- storage ---
def empty_data() -> dict:
    return {"player": None, "xp": 0, "attempts": [], "badges": [], "topic_best": {}}


def load_data(path: Path = DATA_FILE) -> dict:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        base = empty_data()
        base.update(data)
        return base
    except (OSError, ValueError):
        return empty_data()


def save_data(data: dict, path: Path = DATA_FILE) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=2), encoding="utf-8")
    tmp.replace(path)


# ----------------------------------------------------------------- levels ---
LEVELS = [(0, "Intern"), (150, "Junior Dev"), (400, "SDE-1"), (800, "SDE-2"),
          (1400, "Senior SDE"), (2200, "Staff Engineer"), (3200, "Principal · Interview God")]


def level_for(xp: int) -> tuple[int, str, int | None]:
    idx = 0
    for i, (need, _) in enumerate(LEVELS):
        if xp >= need:
            idx = i
    nxt = LEVELS[idx + 1][0] if idx + 1 < len(LEVELS) else None
    return idx + 1, LEVELS[idx][1], nxt


def streak_multiplier(streak: int) -> float:
    if streak >= 8:
        return 3.0
    if streak >= 5:
        return 2.0
    if streak >= 3:
        return 1.5
    return 1.0


# ------------------------------------------------------------ achievements ---
BADGES = [
    ("first_quiz", "🎬", "First Steps", "Finish your first quiz"),
    ("perfect", "💯", "Perfect Score", "Score 100% in a quiz of 5+ questions"),
    ("streak5", "🔥", "On Fire", "Get 5 correct answers in a row"),
    ("streak10", "🌋", "Unstoppable", "Get 10 correct answers in a row"),
    ("speedster", "⚡", "Speedster", "Average under 6 s per question with 70%+ accuracy"),
    ("comeback", "🔁", "Comeback Kid", "Recover from 2 wrong answers to 3 correct in a row"),
    ("all_rounder", "🧭", "All-Rounder", "Attempt every topic at least once"),
    ("topic_master", "👑", "Topic Master", "Score 100% on any topic with 3+ questions"),
    ("hard_hitter", "🥊", "Hard Hitter", "Answer 3 Hard questions correctly in one quiz"),
    ("veteran", "📚", "Veteran", "Answer 100 questions in total"),
    ("interview_ready", "🏆", "Interview Ready", "Reach SDE-2 level (800 XP)"),
]
BADGE_BY_ID = {b[0]: b for b in BADGES}


def evaluate_badges(data: dict, session: dict) -> list[str]:
    """Return newly unlocked badge ids given lifetime data (already including this session)."""
    have = set(data["badges"])
    new = []

    def unlock(bid: str, cond: bool) -> None:
        if cond and bid not in have and bid not in new:
            new.append(bid)

    results = session["results"]
    unlock("first_quiz", len(data["attempts"]) >= 1)
    unlock("perfect", session["total"] >= 5 and session["correct"] == session["total"])
    unlock("streak5", session["best_streak"] >= 5)
    unlock("streak10", session["best_streak"] >= 10)
    acc = session["correct"] / session["total"] if session["total"] else 0
    unlock("speedster", session["total"] >= 5 and session["seconds"] / session["total"] < 6 and acc >= 0.7)
    unlock("comeback", session.get("comeback", False))
    seen = set()
    for a in data["attempts"]:
        seen.update(a.get("topics", {}).keys())
    unlock("all_rounder", all(t in seen for t in TOPICS))
    unlock("topic_master", any(c == t and t >= 3 for c, t in session["topics"].values()))
    unlock("hard_hitter", sum(1 for r in results if r["difficulty"] == "Hard" and r["correct"]) >= 3)
    unlock("veteran", sum(a["total"] for a in data["attempts"]) >= 100)
    unlock("interview_ready", data["xp"] >= 800)
    return new


# ------------------------------------------------------------------- quiz ---
def pick_questions(mode: str, topic: str | None, count: int, data: dict, rng: random.Random) -> list[dict]:
    pool = list(QUESTIONS)
    if mode == "topic" and topic:
        pool = [q for q in pool if q["topic"] == topic]
    elif mode == "weak":
        weak = weakest_topics(data)
        if weak:
            pool = [q for q in pool if q["topic"] in weak] or pool
    elif mode == "hard":
        pool = [q for q in pool if q["difficulty"] in ("Medium", "Hard")]
    rng.shuffle(pool)
    return pool[: max(1, min(count, len(pool)))]


def topic_stats(data: dict) -> dict[str, list[int]]:
    stats = {t: [0, 0] for t in TOPICS}
    for a in data["attempts"]:
        for t, (c, n) in a.get("topics", {}).items():
            if t in stats:
                stats[t][0] += c
                stats[t][1] += n
    return stats


def weakest_topics(data: dict) -> list[str]:
    stats = topic_stats(data)
    tried = [(c / n, t) for t, (c, n) in stats.items() if n]
    if not tried:
        return []
    tried.sort()
    worst = tried[0][0]
    return [t for acc, t in tried if acc <= max(worst, 0.6) and acc < 0.8][:3]


def summarize(results: list[dict], seconds: float, mode: str, topic: str | None) -> dict:
    topics: dict[str, list[int]] = {}
    streak = best = 0
    wrong_run = 0
    comeback = False
    after_two_wrong = False
    xp = 0
    for r in results:
        t = topics.setdefault(r["topic"], [0, 0])
        t[1] += 1
        if r["correct"]:
            t[0] += 1
            streak += 1
            best = max(best, streak)
            wrong_run = 0
            xp += round(DIFF_POINTS[r["difficulty"]] * streak_multiplier(streak))
            if after_two_wrong and streak >= 3:
                comeback = True
        else:
            streak = 0
            wrong_run += 1
            if wrong_run >= 2:
                after_two_wrong = True
    return {
        "date": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "mode": mode,
        "topic": topic,
        "total": len(results),
        "correct": sum(1 for r in results if r["correct"]),
        "best_streak": best,
        "seconds": round(seconds, 1),
        "xp": xp,
        "topics": topics,
        "results": results,
        "comeback": comeback,
    }


def record_session(data: dict, session: dict) -> list[str]:
    entry = {k: v for k, v in session.items() if k != "results"}
    data["attempts"].append(entry)
    data["xp"] += session["xp"]
    for t, (c, n) in session["topics"].items():
        pct = round(100 * c / n)
        if pct > data["topic_best"].get(t, -1):
            data["topic_best"][t] = pct
    new = evaluate_badges(data, session)
    data["badges"].extend(new)
    return new


# ----------------------------------------------------------------- render ---
def bar(frac: float, width: int = 18, color: str | None = None) -> Text:
    frac = min(max(frac, 0), 1)
    filled = round(frac * width)
    t = Text()
    for i in range(width):
        if i < filled:
            c = color or (EMERALD if frac >= 0.8 else AMBER if frac >= 0.5 else RED)
            t.append("█", style=c)
        else:
            t.append("░", style=DIM)
    return t


def xp_panel(data: dict) -> Panel:
    lvl, name, nxt = level_for(data["xp"])
    cur_need = LEVELS[lvl - 1][0]
    if nxt:
        frac = (data["xp"] - cur_need) / (nxt - cur_need)
        tail = Text(f"  {data['xp']} XP · {nxt - data['xp']} to {LEVELS[lvl][1]}", style=MUTED)
    else:
        frac = 1.0
        tail = Text(f"  {data['xp']} XP · max level", style=MUTED)
    line = Text()
    line.append(f" Lv {lvl}  ", style=f"bold {BG} on {VIOLET}")
    line.append(f" {name}  ", style=f"bold {VIOLET}")
    line.append_text(bar(frac, 22, BLUE))
    line.append_text(tail)
    who = data.get("player") or "Coder"
    line.append(f"    👤 {who}", style=CYAN)
    return Panel(line, border_style=DIM, box=box.ROUNDED, padding=(0, 1))


def question_panel(q: dict, idx: int, total: int, score: int, streak: int, chosen: int | None = None) -> Panel:
    head = Text()
    head.append(f" Question {idx}/{total} ", style=f"bold {BG} on {CYAN}")
    head.append("  ")
    head.append(f" {q['topic']} ", style=f"bold {VIOLET}")
    head.append(f" ● {q['difficulty']} ", style=f"bold {DIFF_STYLE[q['difficulty']]}")
    head.append(f"   Score {score}", style=FG)
    mult = streak_multiplier(streak)
    if streak >= 2:
        head.append(f"   🔥 x{streak} streak", style=f"bold {ORANGE}")
        if mult > 1:
            head.append(f" ({mult:g}x XP)", style=AMBER)
    body = [head, Text(""), Text(q["q"], style=f"bold {FG}"), Text("")]
    for i, opt in enumerate(q["options"]):
        line = Text()
        if chosen is None:
            line.append(f"  {LETTERS[i]}  ", style=f"bold {BG} on {BLUE}")
            line.append(f"  {opt}", style=FG)
        else:
            if i == q["answer"]:
                line.append(f"  {LETTERS[i]}  ", style=f"bold {BG} on {EMERALD}")
                line.append(f"  {opt}  ✔", style=f"bold {EMERALD}")
            elif i == chosen:
                line.append(f"  {LETTERS[i]}  ", style=f"bold {BG} on {RED}")
                line.append(f"  {opt}  ✘", style=f"bold {RED}")
            else:
                line.append(f"  {LETTERS[i]}  ", style=DIM)
                line.append(f"  {opt}", style=MUTED)
        body.append(line)
    prog = Text("\n ")
    prog.append_text(bar(idx / total if chosen is not None else (idx - 1) / total, 40, VIOLET))
    body.append(prog)
    return Panel(Group(*body), border_style=CYAN, box=box.ROUNDED, padding=(1, 2),
                 title=gradient_text("DSA QUIZ MASTER"), title_align="left")


def explanation_panel(q: dict, correct: bool, gained: int) -> Panel:
    if correct:
        title = Text(f" ✔ Correct!  +{gained} XP ", style=f"bold {EMERALD}")
        border = EMERALD
    else:
        title = Text(f" ✘ Not quite. Answer: {LETTERS[q['answer']]} · {q['options'][q['answer']]} ", style=f"bold {RED}")
        border = RED
    body = Text()
    body.append("💡 Why: ", style=f"bold {AMBER}")
    body.append(q["explain"], style=FG)
    return Panel(body, title=title, title_align="left", border_style=border, box=box.ROUNDED, padding=(0, 2))


def topic_table(topics: dict[str, list[int]]) -> Table:
    table = Table(box=box.SIMPLE_HEAVY, border_style=DIM, header_style=f"bold {VIOLET}",
                  title=gradient_text("Topic-wise scorecard"), title_justify="left", expand=True)
    table.add_column("Topic", style=FG, no_wrap=True)
    table.add_column("Correct", justify="center")
    table.add_column("Accuracy", min_width=20)
    table.add_column("Mastery", justify="left")
    for t in TOPICS:
        if t not in topics:
            continue
        c, n = topics[t]
        frac = c / n if n else 0
        label, col = (("Mastered", EMERALD) if frac == 1 else ("Strong", TEAL) if frac >= 0.75
                      else ("Practice", AMBER) if frac >= 0.5 else ("Revise", RED))
        acc = Text()
        acc.append_text(bar(frac, 14))
        acc.append(f" {frac * 100:3.0f}%", style=FG)
        table.add_row(t, f"{c}/{n}", acc, Text(label, style=f"bold {col}"))
    return table


def badges_panel(data: dict, new: list[str]) -> Panel:
    cells = []
    for bid, icon, name, desc in BADGES:
        unlocked = bid in data["badges"]
        t = Text()
        if bid in new:
            t.append(f"{icon} {name} ", style=f"bold {BG} on {AMBER}")
            t.append(" NEW!\n", style=f"bold {AMBER}")
            t.append(desc, style=FG)
        elif unlocked:
            t.append(f"{icon} {name}\n", style=f"bold {AMBER}")
            t.append(desc, style=MUTED)
        else:
            t.append(f"🔒 {name}\n", style=DIM)
            t.append(desc, style=DIM)
        cells.append(Panel(t, border_style=AMBER if unlocked else DIM, box=box.ROUNDED, padding=(0, 1), expand=True))
    count = len([b for b in data["badges"] if b in BADGE_BY_ID])
    grid = Table.grid(padding=(0, 1), expand=True)
    per_row = 3
    for _ in range(per_row):
        grid.add_column(ratio=1)
    for i in range(0, len(cells), per_row):
        row = cells[i:i + per_row]
        row += [""] * (per_row - len(row))
        grid.add_row(*row)
    return Panel(grid, border_style=AMBER, box=box.ROUNDED,
                 title=gradient_text(f"🏅 Achievements  {count}/{len(BADGES)}", [AMBER, ORANGE, MAGENTA]),
                 title_align="left")


def grade(acc: float) -> tuple[str, str, str]:
    if acc == 1:
        return "S", "Flawless. Offer letter incoming!", EMERALD
    if acc >= 0.85:
        return "A", "Interview ready. Keep the streak alive!", EMERALD
    if acc >= 0.7:
        return "B", "Solid. Polish the weak topics.", TEAL
    if acc >= 0.5:
        return "C", "Getting there. Revise and retry.", AMBER
    return "D", "Every expert was once a beginner. Try Weak-Spot Drill.", RED


def results_view(data: dict, session: dict, new: list[str]) -> Group:
    acc = session["correct"] / session["total"] if session["total"] else 0
    g, msg, col = grade(acc)
    kpis = []

    def kpi(label: str, value: str, color: str) -> Panel:
        return Panel(Align.center(Group(Text(value, style=f"bold {color}", justify="center"),
                                       Text(label, style=MUTED, justify="center"))),
                     border_style=color, box=box.ROUNDED, width=18)

    kpis.append(kpi("Score", f"{session['correct']} / {session['total']}", CYAN))
    kpis.append(kpi("Accuracy", f"{acc * 100:.0f}%", col))
    kpis.append(kpi("Grade", g, col))
    kpis.append(kpi("Best streak", f"🔥 {session['best_streak']}", ORANGE))
    kpis.append(kpi("XP earned", f"+{session['xp']}", VIOLET))
    parts: list = [header_panel(), Text(""),
                   Rule(gradient_text("  RESULTS  ", [CYAN, MAGENTA]), style=DIM),
                   Align.center(Columns(kpis, padding=(0, 1))),
                   Align.center(Text(msg, style=f"italic {col}")), Text(""),
                   topic_table(session["topics"])]
    weak = [t for t, (c, n) in session["topics"].items() if n and c / n < 0.6]
    if weak:
        tip = Text()
        tip.append("🎯 Weak-spot tip: ", style=f"bold {ORANGE}")
        tip.append("revise " + ", ".join(weak) + ", then run the Weak-Spot Drill from the menu.", style=FG)
        parts.append(Panel(tip, border_style=ORANGE, box=box.ROUNDED))
    parts += [xp_panel(data), Text(""), badges_panel(data, new)]
    return Group(*parts)


def history_view(data: dict) -> Group:
    stats = topic_stats(data)
    table = Table(box=box.SIMPLE_HEAVY, border_style=DIM, header_style=f"bold {VIOLET}", expand=True,
                  title=gradient_text("Lifetime topic mastery"), title_justify="left")
    table.add_column("Topic", style=FG)
    table.add_column("Correct", justify="center")
    table.add_column("Accuracy", min_width=22)
    table.add_column("Best quiz", justify="center")
    for t in TOPICS:
        c, n = stats[t]
        frac = c / n if n else 0
        acc = Text()
        acc.append_text(bar(frac, 16))
        acc.append(f" {frac * 100:3.0f}%" if n else "   -", style=FG if n else DIM)
        best = data["topic_best"].get(t)
        table.add_row(t, f"{c}/{n}", acc, f"{best}%" if best is not None else "-")
    recent = Table(box=box.SIMPLE, border_style=DIM, header_style=f"bold {CYAN}", expand=True,
                   title=gradient_text("Recent attempts"), title_justify="left")
    for col in ("Date", "Mode", "Score", "Accuracy", "Streak", "XP", "Time"):
        recent.add_column(col)
    for a in data["attempts"][-8:][::-1]:
        acc = a["correct"] / a["total"] if a["total"] else 0
        mode = a["mode"] + (f" · {a['topic']}" if a.get("topic") else "")
        recent.add_row(a["date"], mode, f"{a['correct']}/{a['total']}", f"{acc * 100:.0f}%",
                       str(a["best_streak"]), f"+{a['xp']}", f"{a['seconds']:.0f}s")
    if not data["attempts"]:
        recent.add_row("-", "No attempts yet", "-", "-", "-", "-", "-")
    return Group(header_panel(), xp_panel(data), table, recent, badges_panel(data, []))


# ------------------------------------------------------------ interactive ---
def loading(console: Console) -> None:
    with console.status(Text(f"Loading {len(QUESTIONS)} interview questions...", style=CYAN), spinner="dots12"):
        time.sleep(0.8)
    with Progress(SpinnerColumn(style=VIOLET), TextColumn("[progress.description]{task.description}"),
                  BarColumn(bar_width=40, complete_style=VIOLET, finished_style=EMERALD),
                  TextColumn("{task.percentage:>3.0f}%"), console=console, transient=True) as progress:
        task = progress.add_task("Shuffling the question deck", total=100)
        for _ in range(20):
            progress.advance(task, 5)
            time.sleep(0.02)


def ask_answer(console: Console) -> int | None:
    while True:
        ans = Prompt.ask(Text("Your answer (A-D, or Q to quit quiz)", style=CYAN),
                         console=console, show_choices=False).strip().upper()
        if ans in ("Q", "QUIT"):
            return None
        if ans in LETTERS:
            return LETTERS.index(ans)
        if ans in "1234" and ans:
            return int(ans) - 1
        console.print(Text("Please type A, B, C or D.", style=RED))


def run_quiz(console: Console, data: dict, mode: str, topic: str | None, count: int,
             rng: random.Random, path: Path) -> None:
    qs = pick_questions(mode, topic, count, data, rng)
    results = []
    score = streak = 0
    start = time.time()
    for i, q in enumerate(qs, 1):
        console.clear()
        console.print(question_panel(q, i, len(qs), score, streak))
        chosen = ask_answer(console)
        if chosen is None:
            break
        correct = chosen == q["answer"]
        if correct:
            streak += 1
            score += 1
        else:
            streak = 0
        gained = round(DIFF_POINTS[q["difficulty"]] * streak_multiplier(streak)) if correct else 0
        results.append({"topic": q["topic"], "difficulty": q["difficulty"], "correct": correct})
        console.clear()
        console.print(question_panel(q, i, len(qs), score, streak, chosen))
        console.print(explanation_panel(q, correct, gained))
        if i < len(qs):
            Prompt.ask(Text("Press Enter for the next question", style=MUTED), console=console,
                       default="", show_default=False)
    if not results:
        return
    Prompt.ask(Text("Press Enter to see your results", style=MUTED), console=console,
               default="", show_default=False)
    session = summarize(results, time.time() - start, mode, topic)
    new = record_session(data, session)
    save_data(data, path)
    console.clear()
    console.print(results_view(data, session, new))
    if new:
        console.print(Align.center(gradient_text("🎉  New achievement unlocked!  🎉", [AMBER, MAGENTA, CYAN])))


def menu(console: Console, data: dict) -> str:
    console.clear()
    console.print(header_panel())
    console.print(xp_panel(data))
    table = Table(box=box.ROUNDED, border_style=VIOLET, show_header=False, padding=(0, 2), expand=False)
    table.add_column(justify="center")
    table.add_column()
    table.add_column(style=MUTED)
    rows = [
        ("1", "🎲 Mixed Interview Round", f"{len(QUESTIONS)} questions across {len(TOPICS)} topics"),
        ("2", "📚 Topic Practice", "Focus on one topic"),
        ("3", "🎯 Weak-Spot Drill", "Questions from your weakest topics"),
        ("4", "🥊 Hard Mode", "Only Medium and Hard questions"),
        ("5", "📊 My Progress & Badges", "Lifetime topic mastery and history"),
        ("6", "👋 Quit", ""),
    ]
    for k, name, desc in rows:
        table.add_row(Text(f" {k} ", style=f"bold {BG} on {CYAN}"), Text(name, style=f"bold {FG}"), desc)
    console.print(Align.center(table))
    return Prompt.ask(Text("Choose", style=CYAN), choices=["1", "2", "3", "4", "5", "6"],
                      default="1", console=console)


def choose_topic(console: Console) -> str:
    for i, t in enumerate(TOPICS, 1):
        n = sum(1 for q in QUESTIONS if q["topic"] == t)
        console.print(Text(f"   {i}. ", style=CYAN) + Text(t, style=FG) + Text(f"  ({n} questions)", style=MUTED))
    pick = Prompt.ask(Text("Topic", style=CYAN), choices=[str(i) for i in range(1, len(TOPICS) + 1)],
                      default="1", console=console)
    return TOPICS[int(pick) - 1]


def interactive(path: Path) -> int:
    console = Console()
    rng = random.Random()
    data = load_data(path)
    loading(console)
    if not data.get("player"):
        console.print(header_panel())
        data["player"] = Prompt.ask(Text("What's your name, challenger?", style=CYAN), default="Coder",
                                   console=console).strip()[:24] or "Coder"
        save_data(data, path)
    while True:
        try:
            choice = menu(console, data)
            if choice == "6":
                console.print(gradient_text("Good luck with your interviews! 🚀"))
                return 0
            if choice == "5":
                console.clear()
                console.print(history_view(data))
                Prompt.ask(Text("Press Enter to go back", style=MUTED), console=console, default="", show_default=False)
                continue
            topic = None
            mode = {"1": "mixed", "2": "topic", "3": "weak", "4": "hard"}[choice]
            if mode == "topic":
                topic = choose_topic(console)
            default_n = 10
            count = Prompt.ask(Text("How many questions?", style=CYAN), default=str(default_n), console=console)
            count = int(count) if count.strip().isdigit() and int(count) > 0 else default_n
            run_quiz(console, data, mode, topic, count, rng, path)
            Prompt.ask(Text("Press Enter for the menu", style=MUTED), console=console, default="", show_default=False)
        except (KeyboardInterrupt, EOFError):
            console.print("\n" + "Bye! Progress saved.")
            return 0


# ------------------------------------------------------------------- demo ---
def demo_data() -> tuple[dict, dict, list[str]]:
    """Deterministic sample player + finished quiz for screenshots and demos."""
    rng = random.Random(82)
    data = empty_data()
    data["player"] = "Ashwini"
    plan = [  # (mode, topic, pattern of correctness)
        ("mixed", None, "CCWCCCWCCC"),
        ("topic", "Trees", "CCCCCC"),
        ("mixed", None, "CWCCWCWCWC"),
        ("topic", "Dynamic Programming", "CWCWCW"),
        ("hard", None, "CCCWCCWC"),
        ("topic", "Graphs", "CCWCCW"),
    ]
    for k, (mode, topic, pattern) in enumerate(plan):
        qs = pick_questions(mode, topic, len(pattern), data, rng)
        results = [{"topic": q["topic"], "difficulty": q["difficulty"], "correct": p == "C"}
                   for q, p in zip(qs, pattern)]
        s = summarize(results, 7.5 * len(results), mode, topic)
        s["date"] = f"2026-12-{14 + k:02d} 21:1{k}"
        record_session(data, s)
    final_pattern = "CCCCCWCCWC"
    qs = pick_questions("mixed", None, 10, data, random.Random(7))
    results = [{"topic": q["topic"], "difficulty": q["difficulty"], "correct": p == "C"}
               for q, p in zip(qs, final_pattern)]
    session = summarize(results, 58.0, "mixed", None)
    session["date"] = "2026-12-20 09:15"
    new = record_session(data, session)
    return data, session, new


def render_demo(console: Console) -> None:
    data, session, new = demo_data()
    console.print(results_view(data, session, new))


def export_svg(path: Path, width: int = WIDTH) -> Path:
    con = Console(record=True, width=width, height=80, file=open(os.devnull, "w"), force_terminal=True, color_system="truecolor")
    render_demo(con)
    path.write_text(con.export_svg(title="DSA Quiz Master", theme=TOKYO_NIGHT), encoding="utf-8")
    return path


# --------------------------------------------------------------- selftest ---
def selftest() -> int:
    checks: list[tuple[str, bool, str]] = []

    def check(name: str, cond: bool, info: str = "") -> None:
        checks.append((name, bool(cond), info))

    check("at least 40 questions", len(QUESTIONS) >= 40, str(len(QUESTIONS)))
    counts = {t: sum(1 for q in QUESTIONS if q["topic"] == t) for t in TOPICS}
    check("every topic has questions", all(v >= 4 for v in counts.values()), str(counts))
    check("required DSA topics present", all(t in TOPICS for t in
          ["Arrays", "Linked Lists", "Trees", "Graphs", "Sorting & Searching", "Dynamic Programming", "Complexity"]))
    valid = all(len(q["options"]) == 4 and len(set(q["options"])) == 4 and 0 <= q["answer"] < 4
                and q["explain"].strip() and q["difficulty"] in DIFF_POINTS and q["topic"] in TOPICS
                for q in QUESTIONS)
    check("all questions well-formed (4 unique options, valid answer, explanation)", valid)
    check("question texts unique", len({q["q"] for q in QUESTIONS}) == len(QUESTIONS))

    rng = random.Random(1)
    d = empty_data()
    qs = pick_questions("topic", "Trees", 50, d, rng)
    check("topic mode returns only that topic", qs and all(q["topic"] == "Trees" for q in qs))
    qs = pick_questions("hard", None, 50, d, rng)
    check("hard mode excludes Easy", all(q["difficulty"] != "Easy" for q in qs))
    check("mixed mode respects count", len(pick_questions("mixed", None, 10, d, rng)) == 10)

    res = [{"topic": "Arrays", "difficulty": "Easy", "correct": c} for c in [True] * 5]
    s = summarize(res, 20, "mixed", None)
    check("perfect quiz scoring", s["correct"] == 5 and s["best_streak"] == 5 and s["topics"]["Arrays"] == [5, 5])
    check("streak multiplier boosts XP", s["xp"] == 10 + 10 + 15 + 15 + 20, str(s["xp"]))
    res = [{"topic": "Graphs", "difficulty": "Medium", "correct": c}
           for c in [False, False, True, True, True]]
    s2 = summarize(res, 30, "mixed", None)
    check("comeback detection", s2["comeback"] and s2["best_streak"] == 3)

    with tempfile.TemporaryDirectory() as td:
        p = Path(td) / "sub" / "scores.json"
        data = empty_data()
        new = record_session(data, s)
        save_data(data, p)
        loaded = load_data(p)
        check("JSON save/load round trip", loaded["xp"] == data["xp"] and len(loaded["attempts"]) == 1)
        check("badges: first quiz, perfect, streak5", {"first_quiz", "perfect", "streak5"} <= set(new), str(new))
        check("speedster unlocked for fast perfect run", "speedster" in new)
        p.write_text("{corrupt", encoding="utf-8")
        check("corrupt save file recovers to empty data", load_data(p) == empty_data())

        demo, session, newd = demo_data()
        check("demo data has attempts and badges", len(demo["attempts"]) == 7 and len(demo["badges"]) >= 3,
              str(demo["badges"]))
        con = Console(record=True, width=WIDTH, file=open(os.devnull, "w"), force_terminal=True)
        con.print(results_view(demo, session, newd))
        con.print(history_view(demo))
        q = QUESTIONS[0]
        con.print(question_panel(q, 1, 10, 0, 0))
        con.print(question_panel(q, 1, 10, 0, 0, 1))
        con.print(explanation_panel(q, False, 0))
        txt = con.export_text()
        check("results screen renders topic scorecard and badges", "Topic-wise scorecard" in txt and "Achievements" in txt)
        svg = Path(td) / "demo.svg"
        export_svg(svg)
        check("SVG export writes valid SVG", svg.read_text(encoding="utf-8").lstrip().startswith("<svg"))

    check("level thresholds ascend", all(LEVELS[i][0] < LEVELS[i + 1][0] for i in range(len(LEVELS) - 1)))
    check("level lookup", level_for(0)[1] == "Intern" and level_for(850)[1] == "SDE-2")

    out = Console()
    table = Table(title="DSA Quiz Master · self-test", box=box.ROUNDED, border_style=VIOLET)
    table.add_column("Check", style=FG)
    table.add_column("Result", justify="center")
    table.add_column("Info", style=MUTED)
    for name, ok, info in checks:
        table.add_row(name, Text("PASS", style=f"bold {EMERALD}") if ok else Text("FAIL", style=f"bold {RED}"), info)
    out.print(table)
    failed = [c for c in checks if not c[1]]
    out.print(Text(f"{len(checks) - len(failed)}/{len(checks)} checks passed", style=f"bold {EMERALD if not failed else RED}"))
    return 1 if failed else 0


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="DSA Quiz Master - CSE interview MCQs in the terminal.")
    ap.add_argument("--selftest", action="store_true", help="run automated tests (non-interactive)")
    ap.add_argument("--demo", action="store_true", help="show a sample results dashboard (non-interactive)")
    ap.add_argument("--export-svg", metavar="FILE", help="export the demo results dashboard as SVG")
    ap.add_argument("--stats", action="store_true", help="show saved progress and badges")
    ap.add_argument("--reset", action="store_true", help="delete saved scores")
    ap.add_argument("--width", type=int, default=WIDTH, help="render width for demo/SVG")
    ap.add_argument("--data", help=f"scores file (default: {DATA_FILE})")
    ap.add_argument("--version", action="version", version=f"DSA Quiz Master {VERSION}")
    args = ap.parse_args(argv)
    path = Path(args.data).expanduser() if args.data else DATA_FILE

    if args.selftest:
        return selftest()
    if args.export_svg:
        p = export_svg(Path(args.export_svg).expanduser(), args.width)
        Console().print(Text(f"Saved {p}", style=f"bold {EMERALD}"))
        return 0
    if args.demo:
        render_demo(Console(width=args.width, height=60, force_terminal=True, color_system="truecolor"))
        return 0
    if args.stats:
        Console().print(history_view(load_data(path)))
        return 0
    if args.reset:
        if path.exists():
            path.unlink()
        Console().print(Text("Saved scores deleted.", style=AMBER))
        return 0
    if not sys.stdin.isatty():
        Console().print(Text("No interactive terminal detected. Try --demo, --stats or --selftest.", style=AMBER))
        return 0
    return interactive(path)


if __name__ == "__main__":
    sys.exit(main())
