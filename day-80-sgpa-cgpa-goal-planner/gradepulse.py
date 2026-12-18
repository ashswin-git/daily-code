#!/usr/bin/env python3
"""GradePulse - SGPA / CGPA Calculator & Goal Planner for B.Tech / college students.

Indian 10-point CBCS scale. Built with Python 3 and Rich.
"""
from __future__ import annotations

import argparse
import copy
import json
import math
import os
import sys
import tempfile
import time
from pathlib import Path

try:
    from rich import box
    from rich.align import Align
    from rich.console import Console, Group
    from rich.panel import Panel
    from rich.table import Table
    from rich.text import Text
    from rich.columns import Columns
    from rich.prompt import Prompt, Confirm, FloatPrompt, IntPrompt
    from rich.terminal_theme import TerminalTheme
    from rich.rule import Rule
except ImportError:  # pragma: no cover
    sys.stderr.write("Rich is required. Install it with: pip install rich\n")
    sys.exit(1)

APP_DIR = Path(__file__).resolve().parent
DATA_FILE = Path(os.environ.get("GRADEPULSE_DATA", APP_DIR / "data" / "grades.json"))

VERSION = "1.0.0"
WIDTH = 112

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
MUTED = "#6b7394"
DIM = "#565f89"

TOKYO_NIGHT = TerminalTheme(
    (22, 22, 32),
    (192, 202, 245),
    [(21, 22, 30), (247, 118, 142), (158, 206, 106), (224, 175, 104),
     (122, 162, 247), (187, 154, 247), (125, 207, 255), (169, 177, 214)],
    [(65, 72, 104), (247, 118, 142), (158, 206, 106), (224, 175, 104),
     (122, 162, 247), (187, 154, 247), (125, 207, 255), (192, 202, 245)],
)

# ------------------------------------------------------------ grade scale ---
GRADES = {"O": 10, "A+": 9, "A": 8, "B+": 7, "B": 6, "C": 5, "P": 4, "F": 0}
GRADE_ORDER = ["O", "A+", "A", "B+", "B", "C", "P", "F"]
GRADE_COLOR = {
    "O": EMERALD, "A+": TEAL, "A": CYAN, "B+": BLUE,
    "B": VIOLET, "C": AMBER, "P": ORANGE, "F": RED,
}
GRADE_WORDS = {
    "O": "Outstanding", "A+": "Excellent", "A": "Very Good", "B+": "Good",
    "B": "Above Average", "C": "Average", "P": "Pass", "F": "Fail",
}

FORMULAS = {
    "9.5": ("CGPA x 9.5", lambda g: g * 9.5),
    "aicte": ("(CGPA - 0.75) x 10", lambda g: (g - 0.75) * 10),
    "10": ("CGPA x 10", lambda g: g * 10),
}

# ------------------------------------------------------------ sample data ---
SAMPLE = {
    "student": "Ashwini",
    "program": "B.Tech CSE",
    "total_semesters": 8,
    "formula": "9.5",
    "target": 8.8,
    "semesters": [
        {"name": "Semester 1", "subjects": [
            {"code": "MA101", "name": "Engineering Mathematics I", "credits": 4, "grade": "B+"},
            {"code": "PH101", "name": "Engineering Physics", "credits": 3, "grade": "A"},
            {"code": "CS101", "name": "Programming for Problem Solving", "credits": 3, "grade": "A+"},
            {"code": "EE101", "name": "Basic Electrical Engineering", "credits": 3, "grade": "B+"},
            {"code": "ME101", "name": "Engineering Graphics & Design", "credits": 3, "grade": "A"},
            {"code": "HS101", "name": "English for Communication", "credits": 2, "grade": "A"},
            {"code": "CS102", "name": "Programming Lab", "credits": 1.5, "grade": "O"},
            {"code": "PH102", "name": "Physics Lab", "credits": 1, "grade": "A"},
        ]},
        {"name": "Semester 2", "subjects": [
            {"code": "MA201", "name": "Engineering Mathematics II", "credits": 4, "grade": "A"},
            {"code": "CH201", "name": "Engineering Chemistry", "credits": 3, "grade": "B+"},
            {"code": "CS201", "name": "Data Structures", "credits": 3, "grade": "O"},
            {"code": "EC201", "name": "Digital Electronics", "credits": 3, "grade": "A"},
            {"code": "ME201", "name": "Workshop Practice", "credits": 2, "grade": "A+"},
            {"code": "HS201", "name": "Environmental Science", "credits": 2, "grade": "A"},
            {"code": "CS202", "name": "Data Structures Lab", "credits": 1.5, "grade": "O"},
            {"code": "CH202", "name": "Chemistry Lab", "credits": 1, "grade": "A+"},
        ]},
        {"name": "Semester 3", "subjects": [
            {"code": "MA301", "name": "Discrete Mathematics", "credits": 4, "grade": "A"},
            {"code": "CS301", "name": "Object Oriented Programming", "credits": 3, "grade": "O"},
            {"code": "CS302", "name": "Computer Organization & Architecture", "credits": 3, "grade": "A+"},
            {"code": "CS303", "name": "Design & Analysis of Algorithms", "credits": 3, "grade": "A"},
            {"code": "CS304", "name": "Database Management Systems", "credits": 3, "grade": "A+"},
            {"code": "HS301", "name": "Economics for Engineers", "credits": 2, "grade": "A"},
            {"code": "CS305", "name": "OOP Lab", "credits": 1.5, "grade": "O"},
            {"code": "CS306", "name": "DBMS Lab", "credits": 1.5, "grade": "A+"},
        ]},
    ],
}

EMPTY = {
    "student": "Student",
    "program": "B.Tech CSE",
    "total_semesters": 8,
    "formula": "9.5",
    "target": 8.5,
    "semesters": [],
}


# ------------------------------------------------------------- math core ----
def normalize_grade(g: str) -> str:
    g = str(g).strip().upper().replace(" ", "")
    aliases = {"O+": "O", "S": "O", "E": "A+", "D": "C", "AP": "A+", "BP": "B+"}
    g = aliases.get(g, g)
    if g not in GRADES:
        raise ValueError(f"Unknown grade: {g!r}. Use one of {', '.join(GRADE_ORDER)}")
    return g


def grade_points(g: str) -> int:
    return GRADES[normalize_grade(g)]


def sgpa(subjects: list[dict]) -> float:
    credits = sum(float(s["credits"]) for s in subjects)
    if credits <= 0:
        return 0.0
    pts = sum(float(s["credits"]) * grade_points(s["grade"]) for s in subjects)
    return pts / credits


def sem_credits(sem: dict) -> float:
    return sum(float(s["credits"]) for s in sem["subjects"])


def total_credits(data: dict) -> float:
    return sum(sem_credits(s) for s in data["semesters"])


def total_points(data: dict) -> float:
    return sum(float(x["credits"]) * grade_points(x["grade"])
               for s in data["semesters"] for x in s["subjects"])


def cgpa(data: dict) -> float:
    c = total_credits(data)
    return total_points(data) / c if c else 0.0


def to_percentage(g: float, formula: str = "9.5") -> float:
    return max(0.0, FORMULAS[formula][1](g))


def standing(g: float) -> tuple[str, str]:
    if g >= 9.0:
        return "Outstanding", EMERALD
    if g >= 8.0:
        return "First Class with Distinction", TEAL
    if g >= 6.5:
        return "First Class", CYAN
    if g >= 5.5:
        return "Second Class", AMBER
    if g >= 5.0:
        return "Pass Class", ORANGE
    return "Below Pass", RED


def fmt_credits(c: float) -> str:
    return str(int(c)) if float(c).is_integer() else f"{c:g}"


# ---------------------------------------------------------- goal planner ----
def remaining_credits_estimate(data: dict) -> tuple[int, float]:
    done = len(data["semesters"])
    left = max(0, int(data.get("total_semesters", 8)) - done)
    avg = total_credits(data) / done if done else 22.0
    return left, avg * left


def required_sgpa(data: dict, target: float, rem_credits: float | None = None) -> float:
    """Average SGPA needed across remaining credits to finish at target CGPA."""
    if rem_credits is None:
        _, rem_credits = remaining_credits_estimate(data)
    done_c = total_credits(data)
    if rem_credits <= 0:
        return 0.0 if cgpa(data) >= target else math.inf
    return (target * (done_c + rem_credits) - total_points(data)) / rem_credits


def feasibility(req: float) -> tuple[str, str, str]:
    if req > 10.0 + 1e-9:
        return "IMPOSSIBLE", RED, "✖"
    if req >= 9.3:
        return "BEAST MODE", ORANGE, "◆"
    if req >= 8.3:
        return "ACHIEVABLE PUSH", AMBER, "▲"
    if req <= 0:
        return "ALREADY SECURED", EMERALD, "★"
    return "SMOOTH SAILING", EMERALD, "●"


def feasibility_fill(req: float) -> float:
    """0..1 where 1 = easiest."""
    if req <= 0:
        return 1.0
    if req > 10:
        return 0.0
    return max(0.0, min(1.0, 1 - (req - 4) / 6.5)) if req > 4 else 1.0


def next_sem_template(data: dict) -> list[float]:
    if data["semesters"]:
        return [float(s["credits"]) for s in data["semesters"][-1]["subjects"]]
    return [4, 3, 3, 3, 3, 2, 1.5, 1.5]


def grade_recipe(credits: list[float], required: float) -> dict:
    """Find a friendly grade mix for the next semester reaching >= required SGPA.

    Strategy: give every subject the highest grade whose point is <= required,
    then upgrade as few credits as possible to the next grade up, choosing the
    upgrade set with the smallest overshoot (ties: fewer upgraded subjects).
    The result only ever uses two adjacent grades, e.g. "5x O, 3x A+".
    """
    n = len(credits)
    total_c = sum(credits)
    if n == 0:
        return {"possible": False, "grades": [], "sgpa": 0.0, "counts": {}}
    if required > 10 + 1e-9:
        return {"possible": False, "grades": ["O"] * n, "sgpa": 10.0,
                "counts": {"O": n}, "credits": total_c, "required": required}
    if required <= 0:
        grades = ["P"] * n  # just pass everything
    elif required >= 10 - 1e-9:
        grades = ["O"] * n
    else:
        # base = lowest-effort grade with point <= required; upper = next grade up
        lower_idx = min(i for i, gname in enumerate(GRADE_ORDER) if GRADES[gname] <= required + 1e-9)
        base = GRADE_ORDER[lower_idx]
        upper = GRADE_ORDER[lower_idx - 1]
        base_gp, up_gp = GRADES[base], GRADES[upper]
        grades = [base] * n
        if base_gp < required - 1e-9:
            scale = 2
            cr = [int(round(c * scale)) for c in credits]
            deficit = (required - base_gp) * sum(cr) - 1e-9
            gain = up_gp - base_gp
            # subset DP: reachable upgrade sums -> (count, mask)
            reach: dict[int, tuple[int, int]] = {0: (0, 0)}
            for i, c in enumerate(cr):
                add = c * gain
                for sm, (cnt, mask) in list(reach.items()):
                    ns = sm + add
                    if ns not in reach or cnt + 1 < reach[ns][0]:
                        reach[ns] = (cnt + 1, mask | (1 << i))
                reach = dict(reach)
            best = min((sm for sm in reach if sm >= deficit), key=lambda sm: (sm, reach[sm][0]))
            mask = reach[best][1]
            grades = [upper if mask & (1 << i) else base for i in range(n)]
    counts = {g: grades.count(g) for g in GRADE_ORDER if g in grades}
    got = sum(c * GRADES[g] for c, g in zip(credits, grades)) / total_c
    return {"possible": True, "grades": grades, "sgpa": got,
            "counts": counts, "credits": total_c, "required": required}


def recipe_text(recipe: dict) -> str:
    parts = [f"{n}x {g} ({GRADES[g]})" for g, n in recipe["counts"].items()]
    return ", ".join(parts)


# ----------------------------------------------------------- badges ---------
def badges(data: dict) -> list[tuple[str, str, bool, str]]:
    sems = data["semesters"]
    sg = [sgpa(s["subjects"]) for s in sems]
    g = cgpa(data)
    target = float(data.get("target", 8.5))
    all_grades = [normalize_grade(x["grade"]) for s in sems for x in s["subjects"]]
    o_count = all_grades.count("O")
    upward = len(sg) >= 2 and all(b > a for a, b in zip(sg, sg[1:]))
    streak = 1
    for a, b in zip(reversed(sg[:-1]), reversed(sg[1:])):
        if b > a:
            streak += 1
        else:
            break
    out = [
        ("Upward Streak", "STREAK", upward and streak >= 2,
         f"SGPA rose {streak} semesters in a row" if upward else "SGPA rising every semester"),
        ("9-Pointer", "9.0+", g >= 9.0, "CGPA of 9.0 or higher"),
        ("8.5+ Club", "8.5+", g >= 8.5, "CGPA of 8.5 or higher"),
        ("Target Locked", "GOAL", g >= target, f"Current CGPA at or above target {target:.2f}"),
        ("O-Grade Ace", "ACE", o_count >= 5, f"{o_count} O grades earned (need 5)"),
        ("No Backlogs", "CLEAN", "F" not in all_grades and bool(all_grades), "Zero F grades so far"),
        ("Credit Warrior", "CR", total_credits(data) >= 60, f"{fmt_credits(total_credits(data))} credits done (need 60)"),
    ]
    return out


# ------------------------------------------------------------- storage ------
def validate(data: dict) -> dict:
    if not isinstance(data, dict) or "semesters" not in data:
        raise ValueError("Invalid GradePulse data file")
    for sem in data["semesters"]:
        for s in sem["subjects"]:
            s["grade"] = normalize_grade(s["grade"])
            s["credits"] = float(s["credits"])
            if s["credits"] <= 0:
                raise ValueError("Credits must be positive")
    data.setdefault("formula", "9.5")
    data.setdefault("target", 8.5)
    data.setdefault("total_semesters", 8)
    return data


def load_data(path: Path = DATA_FILE, create: bool = True) -> dict:
    if path.exists():
        with open(path, encoding="utf-8") as f:
            return validate(json.load(f))
    data = copy.deepcopy(SAMPLE)
    if create:
        save_data(data, path)
    return data


def save_data(data: dict, path: Path = DATA_FILE) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    tmp.replace(path)


# -------------------------------------------------------------- render ------
BANNER = [
    " ██████╗ ██████╗  █████╗ ██████╗ ███████╗    ██████╗ ██╗   ██╗██╗     ███████╗███████╗",
    "██╔════╝ ██╔══██╗██╔══██╗██╔══██╗██╔════╝    ██╔══██╗██║   ██║██║     ██╔════╝██╔════╝",
    "██║  ███╗██████╔╝███████║██║  ██║█████╗      ██████╔╝██║   ██║██║     ███████╗█████╗  ",
    "██║   ██║██╔══██╗██╔══██║██║  ██║██╔══╝      ██╔═══╝ ██║   ██║██║     ╚════██║██╔══╝  ",
    "╚██████╔╝██║  ██║██║  ██║██████╔╝███████╗    ██║     ╚██████╔╝███████╗███████║███████╗",
    " ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝╚═════╝ ╚══════╝    ╚═╝      ╚═════╝ ╚══════╝╚══════╝╚══════╝",
]
GRAD_STOPS = [(125, 207, 255), (122, 162, 247), (255, 122, 217), (187, 154, 247)]


def _grad(t: float) -> str:
    t = max(0.0, min(1.0, t)) * (len(GRAD_STOPS) - 1)
    i = min(int(t), len(GRAD_STOPS) - 2)
    f = t - i
    a, b = GRAD_STOPS[i], GRAD_STOPS[i + 1]
    return "#{:02x}{:02x}{:02x}".format(*(round(x + (y - x) * f) for x, y in zip(a, b)))


COMPACT_BANNER = [
    "█▀▀ █▀█ ▄▀█ █▀▄ █▀▀   █▀█ █ █ █   █▀▀ █▀▀",
    "█▄█ █▀▄ █▀█ █▄▀ ██▄   █▀▀ █▄█ █▄▄ ▄██ ██▄",
]


def banner(data: dict, compact: bool = False) -> Panel:
    art = COMPACT_BANNER if compact else BANNER
    width = max(len(l) for l in art)
    t = Text(justify="center")
    for row in art:
        for i, ch in enumerate(row):
            t.append(ch, style=f"bold {_grad(i / max(1, width - 1))}")
        t.append("\n")
    if compact:
        t.append("\nSGPA / CGPA Calculator & Goal Planner\n", style=f"bold {FG}")
        t.append("Indian 10-point CBCS scale", style=CYAN)
        t.append("  ·  ", style=DIM)
        t.append(f"{data.get('student', 'Student')} | {data.get('program', 'B.Tech CSE')}", style=VIOLET)
        return Panel(Align.center(t), box=box.ROUNDED, border_style=VIOLET, padding=(0, 1))
    t.append("\n")
    t.append("SGPA / CGPA Calculator & Goal Planner", style=f"bold {FG}")
    t.append("   ·   ", style=DIM)
    t.append("Indian 10-point CBCS scale", style=CYAN)
    t.append("   ·   ", style=DIM)
    t.append(f"{data.get('student', 'Student')}  |  {data.get('program', 'B.Tech CSE')}", style=VIOLET)
    return Panel(Align.center(t), box=box.ROUNDED, border_style=VIOLET, padding=(0, 1))


def bar(frac: float, width: int, color: str, empty_color: str = "#2f3450",
        fill="█", empty="░") -> Text:
    frac = max(0.0, min(1.0, frac))
    full = frac * width
    n = int(full)
    t = Text()
    t.append(fill * n, style=color)
    rem = full - n
    partials = " ▏▎▍▌▋▊▉"
    if n < width and rem > 0.12:
        t.append(partials[int(rem * 8)], style=color)
        n += 1
    t.append(empty * (width - n), style=empty_color)
    return t


def grade_pill(g: str) -> Text:
    g = normalize_grade(g)
    return Text(f" {g:^2} ", style=f"bold #16161e on {GRADE_COLOR[g]}")


def kpi_cards(data: dict) -> Columns:
    g = cgpa(data)
    formula = data.get("formula", "9.5")
    pct = to_percentage(g, formula)
    st, stc = standing(g)
    target = float(data.get("target", 8.5))
    gap = target - g
    credits = total_credits(data)
    sems = len(data["semesters"])
    all_grades = [normalize_grade(x["grade"]) for s in data["semesters"] for x in s["subjects"]]

    def card(title, value, sub, color):
        body = Text(justify="center")
        body.append(value + "\n", style=f"bold {color}")
        body.append(sub, style=MUTED)
        return Panel(body, title=Text(title, style=f"bold {color}"), box=box.ROUNDED,
                     border_style=color, padding=(0, 1), expand=True)

    cards = [
        card("CGPA", f"{g:.2f}", f"across {sems} semesters", CYAN),
        card("PERCENTAGE", f"{pct:.1f}%", FORMULAS[formula][0], VIOLET),
        card("CREDITS", fmt_credits(credits), f"{len(all_grades)} subjects", EMERALD),
        card("STANDING", st.replace("First Class with ", "FC + "), f"CGPA {g:.2f} / 10", stc),
        card("TARGET", f"{target:.2f}",
             "reached" if gap <= 0 else f"{gap:.2f} to go", AMBER if gap > 0 else EMERALD),
    ]
    grid = Table.grid(expand=True, padding=(0, 1))
    for _ in cards:
        grid.add_column(ratio=1)
    grid.add_row(*cards)
    return grid


def semester_table(data: dict) -> Panel:
    tb = Table(box=box.SIMPLE_HEAD, expand=True, header_style=f"bold {VIOLET}",
               pad_edge=False, show_edge=False)
    tb.add_column("Sem", style=f"bold {FG}")
    tb.add_column("Cr", justify="right", style=MUTED)
    tb.add_column("SGPA", justify="right")
    tb.add_column("CGPA so far", justify="right", style=CYAN)
    tb.add_column("O", justify="center", style=EMERALD)
    tb.add_column("Trend", justify="center")
    run_pts = run_cr = 0.0
    prev = None
    for i, sem in enumerate(data["semesters"], 1):
        s = sgpa(sem["subjects"])
        c = sem_credits(sem)
        run_pts += s * c
        run_cr += c
        _, col = standing(s)
        o = sum(1 for x in sem["subjects"] if normalize_grade(x["grade"]) == "O")
        if prev is None:
            trend = Text("-", style=DIM)
        elif s > prev + 1e-9:
            trend = Text(f"+{s - prev:.2f}", style=EMERALD)
        elif s < prev - 1e-9:
            trend = Text(f"-{prev - s:.2f}", style=RED)
        else:
            trend = Text("=", style=MUTED)
        tb.add_row(f"Sem {i}", fmt_credits(c), Text(f"{s:.2f}", style=f"bold {col}"),
                   f"{run_pts / run_cr:.2f}", str(o), trend)
        prev = s
    if not data["semesters"]:
        tb.add_row("-", "-", "-", "-", "-", "-")
    sg_all = [sgpa(x["subjects"]) for x in data["semesters"]]
    foot = Text(" ")
    if len(sg_all) >= 2:
        d = sg_all[-1] - sg_all[0]
        foot.append("Sem 1 -> Sem " + str(len(sg_all)) + ": ", style=MUTED)
        foot.append(f"{'+' if d >= 0 else '-'}{abs(d):.2f} SGPA", style=f"bold {EMERALD if d >= 0 else RED}")
        foot.append("   credits: ", style=MUTED)
        foot.append(fmt_credits(total_credits(data)), style=f"bold {FG}")
    return Panel(Group(tb, foot), title=Text(" Semester Breakdown ", style=f"bold {CYAN}"),
                 border_style=BLUE, box=box.ROUNDED)


def trend_chart(data: dict) -> Panel:
    body = Text()
    target = float(data.get("target", 8.5))
    width = 26
    sg = [sgpa(s["subjects"]) for s in data["semesters"]]
    for i, s in enumerate(sg, 1):
        _, col = standing(s)
        body.append(f" Sem {i} ", style=f"bold {FG}")
        body.append_text(bar(s / 10, width, col))
        body.append(f" {s:.2f}", style=f"bold {col}")
        body.append("\n")
    body.append("\n")
    g = cgpa(data)
    _, gc = standing(g)
    body.append(" CGPA  ", style=f"bold {FG}")
    body.append_text(bar(g / 10, width, gc, fill="▰", empty="▱"))
    body.append(f" {g:.2f}", style=f"bold {gc}")
    body.append("\n")
    st, _ = standing(g)
    body.append(" Standing: ", style=MUTED)
    body.append(st.replace("First Class with Distinction", "Distinction"), style=f"bold {gc}")
    body.append("   Target: ", style=MUTED)
    body.append(f"{target:.2f}", style=f"bold {AMBER}")
    return Panel(body, title=Text(" SGPA Trend ", style=f"bold {MAGENTA}"),
                 border_style=MAGENTA, box=box.ROUNDED)


def subject_table(data: dict, idx: int) -> Panel:
    sem = data["semesters"][idx]
    tb = Table(box=box.SIMPLE_HEAD, expand=True, header_style=f"bold {VIOLET}",
               pad_edge=False, show_edge=False)
    tb.add_column("#", style=DIM, justify="right")
    tb.add_column("Code", style=CYAN)
    tb.add_column("Subject", style=FG)
    tb.add_column("Credits", justify="right", style=MUTED)
    tb.add_column("Grade", justify="center")
    tb.add_column("GP", justify="center", style=FG)
    tb.add_column("Cr x GP", justify="right", style=AMBER)
    for i, s in enumerate(sem["subjects"], 1):
        gp = grade_points(s["grade"])
        tb.add_row(str(i), s.get("code", ""), s["name"], fmt_credits(s["credits"]),
                   grade_pill(s["grade"]), str(gp), f"{s['credits'] * gp:g}")
    s_val = sgpa(sem["subjects"])
    c = sem_credits(sem)
    pts = sum(x["credits"] * grade_points(x["grade"]) for x in sem["subjects"])
    tb.add_section()
    _, col = standing(s_val)
    tb.add_row("", "", Text("Total", style=f"bold {FG}"), Text(fmt_credits(c), style=f"bold {FG}"),
               "", "", Text(f"{pts:g}", style=f"bold {AMBER}"))
    foot = Text()
    foot.append(f" SGPA = {pts:g} / {fmt_credits(c)} = ", style=MUTED)
    foot.append(f"{s_val:.2f}", style=f"bold {col}")
    foot.append("    Percentage ≈ ", style=MUTED)
    foot.append(f"{to_percentage(s_val, data.get('formula', '9.5')):.1f}%", style=f"bold {VIOLET}")
    return Panel(Group(tb, foot), title=Text(f" {sem['name']} · Subject Grades ", style=f"bold {TEAL}"),
                 border_style=TEAL, box=box.ROUNDED)


def goal_panel(data: dict, target: float | None = None) -> Panel:
    target = float(data.get("target", 8.5) if target is None else target)
    left, rem = remaining_credits_estimate(data)
    g = cgpa(data)
    done_c = total_credits(data)
    body = Text()
    if left == 0:
        body.append("All semesters completed. Final CGPA: ", style=FG)
        body.append(f"{g:.2f}", style=f"bold {CYAN}")
        return Panel(body, title=Text(" Target CGPA Goal Planner ", style=f"bold {AMBER}"),
                     border_style=AMBER, box=box.ROUNDED)
    req = required_sgpa(data, target, rem)
    label, col, icon = feasibility(req)
    per_sem = rem / left

    body.append(" Target CGPA ", style=MUTED)
    body.append(f"{target:.2f}", style=f"bold {AMBER}")
    body.append("   Current ", style=MUTED)
    body.append(f"{g:.2f}", style=f"bold {CYAN}")
    body.append("   Done ", style=MUTED)
    body.append(f"{fmt_credits(done_c)} cr", style=FG)
    body.append("   Left ", style=MUTED)
    body.append(f"{left} sem (~{fmt_credits(round(rem, 1))} cr)", style=FG)
    body.append("\n\n")
    body.append(" Required avg SGPA  ", style=f"bold {FG}")
    if math.isinf(req):
        body.append("n/a", style=RED)
    else:
        body.append(f"{max(req, 0):.2f}", style=f"bold {col}")
    body.append("\n")
    body.append(" Feasibility        ", style=f"bold {FG}")
    body.append_text(bar(feasibility_fill(req) if req <= 10 else 0.04, 24, col, fill="▰", empty="▱"))
    body.append(f"  {icon} ", style=col)
    body.append(label, style=f"bold {col}")
    body.append("\n\n")

    tmpl = next_sem_template(data)
    recipe = grade_recipe(tmpl, req if req > 0 else 0)
    body.append(" Next-Semester Grade Recipe", style=f"bold {MAGENTA}")
    body.append(f"  (Sem {len(data['semesters']) + 1}, {fmt_credits(sum(tmpl))} credits)\n", style=MUTED)
    if req > 10:
        body.append(" Even straight O grades in every remaining semester cannot reach this target.\n", style=RED)
        max_final = (total_points(data) + 10 * rem) / (done_c + rem)
        body.append(" Maximum possible final CGPA: ", style=MUTED)
        body.append(f"{max_final:.2f}", style=f"bold {ORANGE}")
    elif req <= 0:
        body.append(" Target already secured - keep doing what you do!\n", style=EMERALD)
    else:
        body.append(" Across ", style=FG)
        body.append(f"{fmt_credits(sum(tmpl))} credits", style=f"bold {FG}")
        body.append(": aim for ", style=FG)
        first = True
        for gr, n in recipe["counts"].items():
            if not first:
                body.append(", ", style=MUTED)
            body.append(f"{n}x ", style=f"bold {FG}")
            body.append_text(grade_pill(gr))
            body.append(f"({GRADES[gr]})", style=MUTED)
            first = False
        body.append("\n Gives SGPA ", style=MUTED)
        body.append(f"{recipe['sgpa']:.2f}", style=f"bold {EMERALD}")
        body.append("  vs required ", style=MUTED)
        body.append(f"{req:.2f}", style=f"bold {col}")
        body.append("\n Subject-wise: ", style=MUTED)
        for c, gr in zip(tmpl, recipe["grades"]):
            body.append(f"{fmt_credits(c)}cr ", style=MUTED)
            body.append_text(grade_pill(gr))
    return Panel(body, title=Text(" Target CGPA Goal Planner ", style=f"bold {AMBER}"),
                 border_style=AMBER, box=box.ROUNDED)


def badges_panel(data: dict) -> Panel:
    tb = Table.grid(padding=(0, 2), expand=True)
    tb.add_column()
    tb.add_column()
    items = badges(data)
    cells = []
    for name, tag, unlocked, desc in items:
        t = Text()
        if unlocked:
            t.append(f"[{tag}]", style=f"bold #16161e on {AMBER}")
            t.append(f" {name}", style=f"bold {FG}")
            t.append("  unlocked", style=EMERALD)
        else:
            t.append(f"[{tag}]", style=f"{DIM} on #24283b")
            t.append(f" {name}", style=DIM)
            t.append("  locked", style=MUTED)
        t.append(f"\n      {desc}", style=MUTED if unlocked else DIM)
        cells.append(t)
    for i in range(0, len(cells), 2):
        tb.add_row(cells[i], cells[i + 1] if i + 1 < len(cells) else "")
    unlocked = sum(1 for b in items if b[2])
    return Panel(tb, title=Text(f" Achievement Badges  {unlocked}/{len(items)} ", style=f"bold {ORANGE}"),
                 border_style=ORANGE, box=box.ROUNDED)


def what_if(data: dict, sem_i: int, sub_i: int, new_grade: str) -> dict:
    new_grade = normalize_grade(new_grade)
    sim = copy.deepcopy(data)
    old_grade = normalize_grade(sim["semesters"][sem_i]["subjects"][sub_i]["grade"])
    sim["semesters"][sem_i]["subjects"][sub_i]["grade"] = new_grade
    target = float(data.get("target", 8.5))
    before_req = required_sgpa(data, target)
    after_req = required_sgpa(sim, target)
    return {
        "subject": data["semesters"][sem_i]["subjects"][sub_i]["name"],
        "old_grade": old_grade, "new_grade": new_grade,
        "old_sgpa": sgpa(data["semesters"][sem_i]["subjects"]),
        "new_sgpa": sgpa(sim["semesters"][sem_i]["subjects"]),
        "old_cgpa": cgpa(data), "new_cgpa": cgpa(sim),
        "old_req": before_req, "new_req": after_req,
        "sim": sim,
    }


def what_if_panel(r: dict) -> Panel:
    def delta(a, b, invert=False):
        d = b - a
        good = d < 0 if invert else d > 0
        if abs(d) < 1e-9:
            return Text("  0.00", style=MUTED)
        return Text(f" {'+' if d > 0 else '-'}{abs(d):.2f}", style=f"bold {EMERALD if good else RED}")

    tb = Table(box=box.SIMPLE_HEAD, expand=True, header_style=f"bold {VIOLET}", show_edge=False)
    tb.add_column("Metric", style=FG)
    tb.add_column("Before", justify="right", style=MUTED)
    tb.add_column("After", justify="right", style=f"bold {CYAN}")
    tb.add_column("Delta", justify="right")
    tb.add_row("Semester SGPA", f"{r['old_sgpa']:.2f}", f"{r['new_sgpa']:.2f}", delta(r["old_sgpa"], r["new_sgpa"]))
    tb.add_row("Overall CGPA", f"{r['old_cgpa']:.2f}", f"{r['new_cgpa']:.2f}", delta(r["old_cgpa"], r["new_cgpa"]))
    if not (math.isinf(r["old_req"]) or math.isinf(r["new_req"])):
        tb.add_row("Required avg SGPA for target", f"{max(r['old_req'], 0):.2f}",
                   f"{max(r['new_req'], 0):.2f}", delta(r["old_req"], r["new_req"], invert=True))
    head = Text()
    head.append(" What if ", style=MUTED)
    head.append(r["subject"], style=f"bold {FG}")
    head.append(" was ", style=MUTED)
    head.append_text(grade_pill(r["old_grade"]))
    head.append(" -> ", style=MUTED)
    head.append_text(grade_pill(r["new_grade"]))
    head.append(" ?\n", style=MUTED)
    return Panel(Group(head, tb), title=Text(" What-If Grade Simulator ", style=f"bold {VIOLET}"),
                 border_style=VIOLET, box=box.ROUNDED)


def footer(data: dict) -> Text:
    t = Text(justify="center")
    t.append("GradePulse", style=f"bold {CYAN}")
    t.append(f" v{VERSION}", style=DIM)
    t.append("   ·   SGPA = Σ(credits x grade point) / Σcredits   ·   CGPA = credit-weighted across semesters", style=MUTED)
    return t


def dashboard(console: Console, data: dict, target: float | None = None) -> None:
    console.print(banner(data, compact=console.width < 92))
    console.print(kpi_cards(data))
    if data["semesters"]:
        grid = Table.grid(expand=True, padding=(0, 1))
        grid.add_column(ratio=1)
        grid.add_column(ratio=1)
        grid.add_row(semester_table(data), trend_chart(data))
        console.print(grid)
        console.print(subject_table(data, len(data["semesters"]) - 1))
    else:
        console.print(Panel(Align.center(Text("No semesters yet. Add one from the menu.", style=MUTED)),
                            border_style=BLUE))
    console.print(goal_panel(data, target))
    console.print(badges_panel(data))
    console.print(footer(data))


def export_svg(data: dict, path: Path, width: int = WIDTH, target: float | None = None) -> Path:
    con = Console(record=True, width=width, height=60, file=open(os.devnull, "w"), force_terminal=True,
                  color_system="truecolor")
    dashboard(con, data, target)
    path = Path(path)
    if path.parent and not path.parent.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
    con.save_svg(str(path), title="GradePulse - SGPA/CGPA Calculator & Goal Planner", theme=TOKYO_NIGHT)
    return path


# ---------------------------------------------------------- interactive -----
def make_console() -> Console:
    import shutil
    cols = shutil.get_terminal_size((WIDTH, 40)).columns
    if not sys.stdout.isatty() and not os.environ.get("COLUMNS"):
        cols = WIDTH
    return Console(width=cols, height=60)


def spin(console: Console, msg: str, secs: float = 0.6) -> None:
    if not console.is_terminal:
        return
    with console.status(Text(msg, style=CYAN), spinner="dots", spinner_style=VIOLET):
        time.sleep(secs)


def ask_grade(console: Console, default: str | None = None) -> str:
    while True:
        raw = Prompt.ask(Text("Grade (" + "/".join(GRADE_ORDER) + ")", style=CYAN),
                         default=default, console=console)
        try:
            return normalize_grade(raw)
        except ValueError as e:
            console.print(Text(str(e), style=RED))


def ask_credits(console: Console, default: float | None = None) -> float:
    while True:
        v = FloatPrompt.ask(Text("Credits", style=CYAN), default=default, console=console)
        if v and v > 0:
            return float(v)
        console.print(Text("Credits must be positive.", style=RED))


def pick_semester(console: Console, data: dict, prompt="Semester number") -> int | None:
    if not data["semesters"]:
        console.print(Text("No semesters yet.", style=AMBER))
        return None
    for i, s in enumerate(data["semesters"], 1):
        console.print(f"  [{CYAN}]{i}[/] {s['name']}")
    n = IntPrompt.ask(Text(prompt, style=CYAN), console=console)
    if 1 <= n <= len(data["semesters"]):
        return n - 1
    console.print(Text("Invalid semester.", style=RED))
    return None


def pick_subject(console: Console, sem: dict) -> int | None:
    for i, s in enumerate(sem["subjects"], 1):
        console.print(f"  [{CYAN}]{i}[/] {s.get('code', '')} {s['name']}  ({fmt_credits(s['credits'])} cr, {s['grade']})")
    if not sem["subjects"]:
        console.print(Text("No subjects in this semester.", style=AMBER))
        return None
    n = IntPrompt.ask(Text("Subject number", style=CYAN), console=console)
    if 1 <= n <= len(sem["subjects"]):
        return n - 1
    console.print(Text("Invalid subject.", style=RED))
    return None


def add_subject_flow(console: Console, sem: dict) -> None:
    code = Prompt.ask(Text("Subject code", style=CYAN), default="", console=console)
    name = Prompt.ask(Text("Subject name", style=CYAN), console=console)
    credits = ask_credits(console)
    grade = ask_grade(console)
    sem["subjects"].append({"code": code, "name": name, "credits": credits, "grade": grade})


def manage_menu(console: Console, data: dict) -> None:
    while True:
        console.print(Panel(Text.from_markup(
            f"[{CYAN}]1[/] Add semester     [{CYAN}]2[/] Add subject     [{CYAN}]3[/] Edit subject grade\n"
            f"[{CYAN}]4[/] Edit subject      [{CYAN}]5[/] Delete subject   [{CYAN}]6[/] Delete semester\n"
            f"[{CYAN}]7[/] Rename semester   [{CYAN}]0[/] Back"),
            title=Text(" Manage Semesters & Subjects ", style=f"bold {VIOLET}"), border_style=VIOLET))
        ch = Prompt.ask("Choose", choices=list("01234567"), default="0", console=console)
        if ch == "0":
            return
        if ch == "1":
            name = Prompt.ask("Semester name", default=f"Semester {len(data['semesters']) + 1}", console=console)
            sem = {"name": name, "subjects": []}
            while Confirm.ask("Add a subject now?", default=True, console=console):
                add_subject_flow(console, sem)
            data["semesters"].append(sem)
        elif ch in "2345":
            si = pick_semester(console, data)
            if si is None:
                continue
            sem = data["semesters"][si]
            if ch == "2":
                add_subject_flow(console, sem)
            else:
                sj = pick_subject(console, sem)
                if sj is None:
                    continue
                sub = sem["subjects"][sj]
                if ch == "3":
                    sub["grade"] = ask_grade(console, sub["grade"])
                elif ch == "4":
                    sub["name"] = Prompt.ask("Name", default=sub["name"], console=console)
                    sub["credits"] = ask_credits(console, sub["credits"])
                    sub["grade"] = ask_grade(console, sub["grade"])
                elif ch == "5" and Confirm.ask(f"Delete {sub['name']}?", default=False, console=console):
                    sem["subjects"].pop(sj)
        elif ch == "6":
            si = pick_semester(console, data)
            if si is not None and Confirm.ask("Delete this semester?", default=False, console=console):
                data["semesters"].pop(si)
        elif ch == "7":
            si = pick_semester(console, data)
            if si is not None:
                data["semesters"][si]["name"] = Prompt.ask("New name", default=data["semesters"][si]["name"], console=console)
        save_data(data)
        spin(console, "Saving...", 0.3)


def goal_flow(console: Console, data: dict) -> None:
    t = FloatPrompt.ask("Target CGPA", default=float(data.get("target", 8.5)), console=console)
    if not 0 < t <= 10:
        console.print(Text("Target must be between 0 and 10.", style=RED))
        return
    total = IntPrompt.ask("Total semesters in your degree", default=int(data.get("total_semesters", 8)), console=console)
    data["target"] = float(t)
    data["total_semesters"] = max(total, len(data["semesters"]))
    save_data(data)
    spin(console, "Crunching your goal...", 0.7)
    console.print(goal_panel(data))


def what_if_flow(console: Console, data: dict) -> None:
    si = pick_semester(console, data)
    if si is None:
        return
    sj = pick_subject(console, data["semesters"][si])
    if sj is None:
        return
    g = ask_grade(console)
    spin(console, "Simulating...", 0.5)
    console.print(what_if_panel(what_if(data, si, sj, g)))
    console.print(Text("Simulation only - your saved grades are unchanged.", style=MUTED))


def settings_flow(console: Console, data: dict) -> None:
    console.print(Panel(Text.from_markup(
        f"[{CYAN}]1[/] CGPA x 9.5 (CBSE / most universities)\n"
        f"[{CYAN}]2[/] (CGPA - 0.75) x 10 (AICTE)\n"
        f"[{CYAN}]3[/] CGPA x 10\n"
        f"[{CYAN}]4[/] Change student name / program\n"
        f"[{CYAN}]5[/] Restore sample data\n"
        f"[{CYAN}]6[/] Start fresh (clear all semesters)\n"
        f"[{CYAN}]0[/] Back"), title=Text(" Settings ", style=f"bold {VIOLET}"), border_style=VIOLET))
    ch = Prompt.ask("Choose", choices=list("0123456"), default="0", console=console)
    if ch in "123":
        data["formula"] = {"1": "9.5", "2": "aicte", "3": "10"}[ch]
    elif ch == "4":
        data["student"] = Prompt.ask("Student name", default=data.get("student", "Student"), console=console)
        data["program"] = Prompt.ask("Program", default=data.get("program", "B.Tech CSE"), console=console)
    elif ch == "5" and Confirm.ask("Replace current data with sample?", default=False, console=console):
        data.clear()
        data.update(copy.deepcopy(SAMPLE))
    elif ch == "6" and Confirm.ask("Clear all semesters?", default=False, console=console):
        data["semesters"] = []
    save_data(data)


def export_flow(console: Console, data: dict) -> None:
    out = Prompt.ask("Save SVG as", default=str(APP_DIR / "gradepulse-report.svg"), console=console)
    spin(console, "Rendering report card...", 0.8)
    p = export_svg(data, Path(out).expanduser())
    console.print(Text(f"Report card saved to {p}", style=f"bold {EMERALD}"))


MENU = [
    ("1", "Dashboard"), ("2", "View a semester"), ("3", "Manage semesters & subjects"),
    ("4", "Target CGPA Goal Planner"), ("5", "What-If Grade Simulator"),
    ("6", "Achievement Badges"), ("7", "Export SVG report card"),
    ("8", "Settings"), ("0", "Exit"),
]


def interactive() -> int:
    console = make_console()
    first = not DATA_FILE.exists()
    data = load_data()
    while True:
        console.clear()
        dashboard(console, data)
        if first:
            console.print(Text("Loaded sample B.Tech CSE Sem 1-3 data. Use Settings > Start fresh to begin with your own.",
                               style=MUTED))
            first = False
        grid = Table.grid(padding=(0, 3))
        for _ in range(3):
            grid.add_column()
        rows = [MENU[i:i + 3] for i in range(0, len(MENU), 3)]
        for row in rows:
            grid.add_row(*[Text.assemble((f" {k} ", f"bold #16161e on {CYAN}"), (f" {v}", FG)) for k, v in row])
        console.print(Panel(grid, title=Text(" Menu ", style=f"bold {CYAN}"), border_style=CYAN, box=box.ROUNDED))
        try:
            ch = Prompt.ask("Choose", choices=[k for k, _ in MENU], default="0", console=console)
            if ch == "0":
                save_data(data)
                console.print(Text("Saved. Keep the pulse going!", style=f"bold {VIOLET}"))
                return 0
            if ch == "1":
                pass
            elif ch == "2":
                si = pick_semester(console, data)
                if si is not None:
                    console.print(subject_table(data, si))
            elif ch == "3":
                manage_menu(console, data)
            elif ch == "4":
                goal_flow(console, data)
            elif ch == "5":
                what_if_flow(console, data)
            elif ch == "6":
                console.print(badges_panel(data))
            elif ch == "7":
                export_flow(console, data)
            elif ch == "8":
                settings_flow(console, data)
            if ch != "1":
                Prompt.ask(Text("Press Enter to continue", style=MUTED), default="", show_default=False, console=console)
        except (EOFError, KeyboardInterrupt):
            save_data(data)
            console.print("\nSaved. Bye!")
            return 0


# -------------------------------------------------------------- selftest ----
def selftest() -> int:
    results: list[tuple[str, bool, str]] = []

    def check(name, cond, info=""):
        results.append((name, bool(cond), info))

    def close(a, b, eps=1e-6):
        return abs(a - b) < eps

    # SGPA math
    subs = [{"credits": 4, "grade": "O"}, {"credits": 3, "grade": "A"}, {"credits": 3, "grade": "B+"}]
    check("SGPA weighted average", close(sgpa(subs), (40 + 24 + 21) / 10), f"{sgpa(subs):.4f}")
    check("SGPA with half credits", close(sgpa([{"credits": 1.5, "grade": "A+"}, {"credits": 0.5, "grade": "F"}]), 13.5 / 2))
    check("SGPA empty = 0", sgpa([]) == 0.0)
    check("Grade normalization a+ -> A+", normalize_grade("a+") == "A+")
    try:
        normalize_grade("Z")
        check("Unknown grade rejected", False)
    except ValueError:
        check("Unknown grade rejected", True)

    # CGPA math (credit-weighted, not plain mean of SGPAs)
    d = copy.deepcopy(SAMPLE)
    exp_pts = sum(s["credits"] * GRADES[s["grade"]] for sem in SAMPLE["semesters"] for s in sem["subjects"])
    exp_cr = sum(s["credits"] for sem in SAMPLE["semesters"] for s in sem["subjects"])
    check("CGPA credit-weighted", close(cgpa(d), exp_pts / exp_cr), f"{cgpa(d):.4f}")
    uneven = {"semesters": [{"subjects": [{"credits": 10, "grade": "O"}]}, {"subjects": [{"credits": 30, "grade": "B"}]}]}
    check("CGPA weights by credits", close(cgpa(uneven), (100 + 180) / 40))
    check("Percentage CGPA x 9.5", close(to_percentage(8.0, "9.5"), 76.0))
    check("Percentage (CGPA-0.75) x 10", close(to_percentage(8.0, "aicte"), 72.5))
    check("Standing distinction", standing(8.4)[0] == "First Class with Distinction")

    # Goal planner
    left, rem = remaining_credits_estimate(d)
    check("Remaining semesters", left == 5, f"{left}")
    req = required_sgpa(d, 8.8)
    final = (total_points(d) + req * rem) / (total_credits(d) + rem)
    check("Required SGPA hits target exactly", close(final, 8.8), f"req={req:.4f}")
    check("Feasibility smooth", feasibility(7.2)[0] == "SMOOTH SAILING")
    check("Feasibility push", feasibility(8.9)[0] == "ACHIEVABLE PUSH")
    check("Feasibility beast", feasibility(9.7)[0] == "BEAST MODE")
    check("Feasibility impossible", feasibility(10.2)[0] == "IMPOSSIBLE")
    check("Required SGPA monotonic in target", required_sgpa(d, 9.0) > required_sgpa(d, 8.5))

    # Recipe solver
    tmpl = next_sem_template(d)
    for r in [5.0, 7.3, 8.25, req, 9.1, 9.8, 10.0]:
        rec = grade_recipe(tmpl, r)
        ok = rec["possible"] and rec["sgpa"] + 1e-9 >= r
        if ok and r > 4:
            # balanced: lowest grade is as high as possible -> check no lower floor needed
            pass
        check(f"Recipe reaches required {r:.2f}", ok, f"{recipe_text(rec)} -> {rec['sgpa']:.2f}")
    rec = grade_recipe(tmpl, 10.0)
    check("Recipe for 10.0 is all O", rec["counts"] == {"O": len(tmpl)})
    check("Recipe impossible above 10", not grade_recipe(tmpl, 10.5)["possible"])
    rec = grade_recipe([4, 4, 3, 3], 8.5)
    gps = sorted({GRADES[g] for g in rec["grades"]})
    check("Recipe uses at most two adjacent grades", len(gps) <= 2 and gps[-1] - gps[0] <= 1, recipe_text(rec))
    rec2 = grade_recipe([4, 3, 3, 3, 3, 2, 1.5, 1.5], 8.72)
    check("Recipe for 8.72 is a realistic A+/A mix", set(rec2["counts"]) <= {"A+", "A"} and rec2["sgpa"] >= 8.72, recipe_text(rec2))
    rec = grade_recipe([3, 3, 3], 0)
    check("Recipe with required <= 0 possible", rec["possible"])

    # What-if
    w = what_if(d, 2, 3, "O")
    check("What-if raises CGPA", w["new_cgpa"] > w["old_cgpa"])
    check("What-if leaves original unchanged", d["semesters"][2]["subjects"][3]["grade"] == "A")
    w2 = what_if(d, 0, 0, "F")
    check("What-if lowers CGPA", w2["new_cgpa"] < w2["old_cgpa"])

    # Badges
    b = {x[0]: x[2] for x in badges(d)}
    check("Badges computed", len(b) == 7 and b["No Backlogs"])

    with tempfile.TemporaryDirectory() as td:
        p = Path(td) / "data" / "grades.json"
        # JSON save/load
        saved = load_data(p)
        check("First run creates sample JSON", p.exists() and len(saved["semesters"]) == 3)
        saved["semesters"][0]["subjects"][0]["grade"] = "O"
        saved["target"] = 9.1
        save_data(saved, p)
        again = load_data(p)
        check("JSON save/load roundtrip", again["semesters"][0]["subjects"][0]["grade"] == "O" and again["target"] == 9.1)
        check("No temp file left", not p.with_suffix(".tmp").exists())
        bad = Path(td) / "bad.json"
        bad.write_text('{"semesters": [{"subjects": [{"credits": 3, "grade": "Q"}]}]}')
        try:
            load_data(bad)
            check("Corrupt grade rejected on load", False)
        except ValueError:
            check("Corrupt grade rejected on load", True)

        # SVG export
        svg = Path(td) / "report.svg"
        export_svg(d, svg)
        txt = svg.read_text(encoding="utf-8")
        check("SVG export writes file", svg.exists() and txt.lstrip().startswith("<svg"))
        check("SVG uses dark theme background", "#161620" in txt)
        plain = txt.replace("&#160;", " ")
        check("SVG contains GradePulse banner content", "Target CGPA Goal Planner" in plain and "Achievement Badges" in plain)

        # CLI rendering paths
        con = Console(file=open(os.devnull, "w"), width=WIDTH, force_terminal=True)
        try:
            dashboard(con, d)
            dashboard(con, copy.deepcopy(EMPTY))
            con.print(what_if_panel(w))
            narrow = Console(file=open(os.devnull, "w"), width=80, height=40, force_terminal=True)
            dashboard(narrow, d)
            goal_panel(d, 9.9)
            check("Dashboard renders (sample + empty)", True)
        except Exception as e:  # pragma: no cover
            check("Dashboard renders (sample + empty)", False, repr(e))

    out = Console()
    tb = Table(title="GradePulse self-test", box=box.ROUNDED, header_style=f"bold {VIOLET}")
    tb.add_column("#", justify="right", style=DIM)
    tb.add_column("Check")
    tb.add_column("Result", justify="center")
    tb.add_column("Info", style=MUTED)
    for i, (name, ok, info) in enumerate(results, 1):
        tb.add_row(str(i), name, Text("PASS", style=f"bold {EMERALD}") if ok else Text("FAIL", style=f"bold {RED}"), info)
    out.print(tb)
    passed = sum(1 for r in results if r[1])
    ok = passed == len(results)
    out.print(Text(f"{passed}/{len(results)} checks passed", style=f"bold {EMERALD if ok else RED}"))
    return 0 if ok else 1


# ------------------------------------------------------------------ main ----
def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(
        prog="gradepulse",
        description="GradePulse - SGPA/CGPA Calculator & Goal Planner (Indian 10-point CBCS scale).")
    ap.add_argument("--demo", action="store_true", help="render the full dashboard using sample data (non-interactive)")
    ap.add_argument("--goal", type=float, metavar="CGPA", help="quick goal planner check against saved data")
    ap.add_argument("--export-svg", metavar="FILE", help="export the dashboard as a styled dark SVG report card")
    ap.add_argument("--selftest", action="store_true", help="run automated tests")
    ap.add_argument("--width", type=int, default=WIDTH, help=f"console width for rendering (default {WIDTH})")
    ap.add_argument("--version", action="version", version=f"GradePulse {VERSION}")
    args = ap.parse_args(argv)

    if args.selftest:
        return selftest()
    if args.goal is not None and not 0 < args.goal <= 10:
        ap.error("--goal must be between 0 and 10")

    if args.demo or args.export_svg or args.goal is not None:
        data = copy.deepcopy(SAMPLE) if args.demo or (args.export_svg and not DATA_FILE.exists()) else load_data()
        if args.export_svg:
            if args.demo:
                data = copy.deepcopy(SAMPLE)
            p = export_svg(data, Path(args.export_svg), width=args.width, target=args.goal)
            Console().print(Text(f"SVG report card saved to {p}", style=f"bold {EMERALD}"))
            return 0
        con = Console(width=args.width, height=60, force_terminal=True, color_system="truecolor")
        if args.demo:
            dashboard(con, data, args.goal)
        else:
            con.print(banner(data, compact=con.width < 92))
            con.print(kpi_cards(data))
            con.print(goal_panel(data, args.goal))
            con.print(badges_panel(data))
        return 0
    return interactive()


if __name__ == "__main__":
    sys.exit(main())
