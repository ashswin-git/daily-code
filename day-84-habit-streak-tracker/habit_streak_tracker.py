#!/usr/bin/env python3
"""Habit Streak Tracker - Day 84 of the daily-code series.

A premium dark desktop app (CustomTkinter) for building habits: GitHub-style
contribution grid, animated streak fire, confetti, achievements and local JSON save.

Usage:
  python habit_streak_tracker.py              # launch the app
  python habit_streak_tracker.py --selftest   # headless logic tests
  python habit_streak_tracker.py --demo       # always open with fresh sample data (not saved)
"""
from __future__ import annotations

import argparse
import json
import math
import os
import random
import sys
import tempfile
import uuid
from datetime import date, datetime, timedelta
from pathlib import Path

APP_NAME = "Habit Streak Tracker"
APP_VERSION = "1.0.0"

# ---------------------------------------------------------------- palette
BG = "#0a0b14"
SIDEBAR = "#0e1020"
CARD = "#14172a"
CARD_2 = "#191d33"
BORDER = "#242945"
TEXT = "#f2f3fa"
MUTED = "#8b90ad"
DIM = "#5b6080"
ACCENT_A = "#ff7a18"   # orange
ACCENT_B = "#ff2d7a"   # pink
ACCENT_C = "#8b5cf6"   # violet
GREEN = "#34d399"
GRID_EMPTY = "#1c2038"

HABIT_COLORS = ["#ff7a18", "#ff2d7a", "#8b5cf6", "#22d3ee", "#34d399", "#facc15", "#60a5fa", "#f472b6"]
HABIT_ICONS = ["🔥", "🚀", "📚", "🏋️", "🧘", "💧", "🏃", "🎸", "✍️", "🥗", "😴", "🧠", "🎯", "🌱"]

SHORT = {"first": "First Spark", "streak3": "Warming Up", "streak7": "On Fire", "streak14": "Blazing",
         "streak30": "Unstoppable", "total50": "Half Century", "perfect": "Perfect Day", "collector": "Collector"}
SHORT_DESC = {"first": "First check-in", "streak3": "3-day streak", "streak7": "7-day streak",
              "streak14": "14-day streak", "streak30": "30-day streak", "total50": "50 check-ins",
              "perfect": "All habits in a day", "collector": "Track 5+ habits"}

ACHIEVEMENTS = [
    ("first", "First Spark", "Complete a habit for the first time", "✨", lambda s: s["total"] >= 1),
    ("streak3", "Warming Up", "Reach a 3-day streak", "🕯️", lambda s: s["best"] >= 3),
    ("streak7", "On Fire", "Reach a 7-day streak", "🔥", lambda s: s["best"] >= 7),
    ("streak14", "Blazing", "Reach a 14-day streak", "🌋", lambda s: s["best"] >= 14),
    ("streak30", "Unstoppable", "Reach a 30-day streak", "👑", lambda s: s["best"] >= 30),
    ("total50", "Half Century", "Log 50 completions in total", "💯", lambda s: s["total"] >= 50),
    ("perfect", "Perfect Day", "Complete every habit in one day", "🌟", lambda s: s["perfect_days"] >= 1),
    ("collector", "Habit Collector", "Track 5 or more habits", "🗂️", lambda s: s["habits"] >= 5),
]


# ---------------------------------------------------------------- storage
def default_data_path() -> Path:
    env = os.environ.get("HABIT_STREAK_DATA")
    if env:
        return Path(env)
    if sys.platform == "win32":
        base = Path(os.environ.get("APPDATA") or Path.home())
    elif sys.platform == "darwin":
        base = Path.home() / "Library" / "Application Support"
    else:
        base = Path(os.environ.get("XDG_DATA_HOME") or Path.home() / ".local" / "share")
    return base / "HabitStreakTracker" / "habits.json"


def iso(d: date) -> str:
    return d.isoformat()


def parse(s: str) -> date:
    return date.fromisoformat(s)


# ---------------------------------------------------------------- logic
def current_streak(done: set[str], today: date) -> int:
    """Consecutive completed days ending today, or ending yesterday if today is still open."""
    d = today if iso(today) in done else today - timedelta(days=1)
    n = 0
    while iso(d) in done:
        n += 1
        d -= timedelta(days=1)
    return n


def best_streak(done: set[str]) -> int:
    if not done:
        return 0
    days = sorted(parse(x) for x in done)
    best = run = 1
    for a, b in zip(days, days[1:]):
        run = run + 1 if (b - a).days == 1 else 1
        best = max(best, run)
    return best


def completion_rate(done: set[str], created: date, today: date, window: int = 30) -> float:
    start = max(created, today - timedelta(days=window - 1))
    span = (today - start).days + 1
    if span <= 0:
        return 0.0
    hit = sum(1 for i in range(span) if iso(start + timedelta(days=i)) in done)
    return hit / span


def streak_level(streak_at_day: int) -> int:
    """Heat level 1..4 for a completed day based on how long the streak was then."""
    if streak_at_day >= 14:
        return 4
    if streak_at_day >= 7:
        return 3
    if streak_at_day >= 3:
        return 2
    return 1


def running_streaks(done: set[str]) -> dict[str, int]:
    out: dict[str, int] = {}
    run = 0
    prev: date | None = None
    for s in sorted(done):
        d = parse(s)
        run = run + 1 if prev is not None and (d - prev).days == 1 else 1
        out[s] = run
        prev = d
    return out


def sample_data(today: date, seed: int = 84) -> dict:
    rng = random.Random(seed)
    specs = [
        ("Ship code daily", "🚀", "#ff7a18", 0.8, 200, 19),
        ("Read 20 pages", "📚", "#8b5cf6", 0.7, 196, 6),
        ("Workout", "🏋️", "#ff2d7a", 0.58, 190, 3),
        ("Meditate", "🧘", "#22d3ee", 0.62, 185, 9),
        ("Drink 3L water", "💧", "#34d399", 0.78, 188, 0),
    ]
    habits = []
    for name, icon, color, p, age, force_streak in specs:
        created = today - timedelta(days=age)
        done = []
        for i in range(age, -1, -1):
            d = today - timedelta(days=i)
            # weekends slightly lazier, recent days stronger
            prob = p - (0.12 if d.weekday() >= 5 else 0) + (0.1 if i < 21 else 0)
            if rng.random() < prob:
                done.append(iso(d))
        s = set(done)
        # guarantee a nice current streak for the hero habit
        for i in range(force_streak):
            s.add(iso(today - timedelta(days=i + (1 if force_streak and name == "Drink 3L water" else 0))))
        if name == "Ship code daily":
            s.add(iso(today))  # already done today
        if name == "Drink 3L water":
            for i in range(1, 12):
                s.add(iso(today - timedelta(days=i)))
            s.discard(iso(today))
        habits.append({
            "id": uuid.uuid5(uuid.NAMESPACE_DNS, name).hex[:10],
            "name": name, "icon": icon, "color": color,
            "created": iso(created), "done": sorted(s),
        })
    return {"version": 1, "habits": habits, "selected": habits[0]["id"], "sample": True,
            "unlocked": {}}


def validate(data: dict) -> dict:
    if not isinstance(data, dict) or not isinstance(data.get("habits"), list):
        raise ValueError("bad data")
    for h in data["habits"]:
        h.setdefault("id", uuid.uuid4().hex[:10])
        h.setdefault("icon", "🔥")
        h.setdefault("color", HABIT_COLORS[0])
        h.setdefault("created", iso(date.today()))
        h["done"] = sorted(set(h.get("done", [])))
    data.setdefault("unlocked", {})
    return data


def load_data(path: Path, today: date) -> tuple[dict, bool]:
    """Return (data, is_first_open). Creates sample data on first open."""
    if path.exists():
        try:
            return validate(json.loads(path.read_text(encoding="utf-8"))), False
        except Exception:
            backup = path.with_suffix(".corrupt.json")
            try:
                path.replace(backup)
            except OSError:
                pass
    data = sample_data(today)
    save_data(path, data)
    return data, True


def save_data(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=str(path.parent), suffix=".tmp")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    os.replace(tmp, path)


def global_stats(data: dict, today: date) -> dict:
    habits = data["habits"]
    total = sum(len(h["done"]) for h in habits)
    best = max((best_streak(set(h["done"])) for h in habits), default=0)
    perfect = 0
    if habits:
        counts: dict[str, int] = {}
        for h in habits:
            for d in h["done"]:
                counts[d] = counts.get(d, 0) + 1
        perfect = sum(1 for c in counts.values() if c >= len(habits))
    return {"total": total, "best": best, "perfect_days": perfect, "habits": len(habits)}


def newly_unlocked(data: dict, today: date) -> list[tuple]:
    stats = global_stats(data, today)
    fresh = []
    for key, title, desc, icon, cond in ACHIEVEMENTS:
        if key not in data["unlocked"] and cond(stats):
            data["unlocked"][key] = iso(today)
            fresh.append((key, title, desc, icon))
    return fresh


def motivation(streak: int, done_today: bool) -> str:
    if streak == 0:
        return "Every streak starts with day one. Check in today!"
    if not done_today:
        return f"{streak}-day streak on the line - check in to keep the fire alive!"
    if streak < 3:
        return "Nice start! Come back tomorrow to grow the flame."
    if streak < 7:
        return "You're warming up - 7 days unlocks the On Fire badge."
    if streak < 14:
        return "On fire! Keep the momentum going."
    if streak < 30:
        return "Blazing hot streak. You're building a real habit."
    return "Legendary consistency. Nothing can stop you now."


# ---------------------------------------------------------------- selftest
def selftest() -> int:
    checks = 0

    def ok(cond, msg):
        nonlocal checks
        checks += 1
        if not cond:
            print(f"FAIL: {msg}")
            sys.exit(1)

    t = date(2026, 12, 22)
    d = lambda n: iso(t - timedelta(days=n))
    ok(current_streak(set(), t) == 0, "empty streak")
    ok(current_streak({d(0), d(1), d(2)}, t) == 3, "streak incl today")
    ok(current_streak({d(1), d(2), d(3)}, t) == 3, "streak alive if today open")
    ok(current_streak({d(2), d(3)}, t) == 0, "broken streak")
    ok(current_streak({d(0), d(2), d(3)}, t) == 1, "gap resets")
    ok(best_streak({d(0), d(1), d(5), d(6), d(7), d(8)}) == 4, "best streak")
    ok(best_streak(set()) == 0, "best empty")
    ok(abs(completion_rate({d(0), d(1)}, t - timedelta(days=3), t) - 0.5) < 1e-9, "rate")
    rs = running_streaks({d(3), d(2), d(1), d(8)})
    ok(rs[d(1)] == 3 and rs[d(8)] == 1, "running streaks")
    ok([streak_level(x) for x in (1, 3, 7, 14)] == [1, 2, 3, 4], "levels")

    sd = sample_data(t)
    ok(len(sd["habits"]) == 5, "sample habits")
    hero = sd["habits"][0]
    ok(current_streak(set(hero["done"]), t) >= 19, "hero sample streak")
    ok(all(parse(x) <= t for h in sd["habits"] for x in h["done"]), "no future dates")

    with tempfile.TemporaryDirectory() as tmp:
        p = Path(tmp) / "sub" / "habits.json"
        data, first = load_data(p, t)
        ok(first and p.exists(), "first open creates sample data")
        h = data["habits"][0]
        before = current_streak(set(h["done"]), t)
        h["done"] = sorted(set(h["done"]) - {iso(t)})
        ok(current_streak(set(h["done"]), t) == before - 1, "uncheck today")
        h["done"].append(iso(t))
        data["habits"].append({"id": "x", "name": "Test", "icon": "🎯", "color": "#fff",
                               "created": iso(t), "done": [iso(t)]})
        save_data(p, data)
        again, first2 = load_data(p, t)
        ok(not first2 and len(again["habits"]) == 6, "save + reload")
        ok(iso(t) in again["habits"][0]["done"], "persisted check-in")
        fresh = newly_unlocked(again, t)
        ok(any(f[0] == "streak14" for f in fresh), "unlock streak14")
        ok(newly_unlocked(again, t) == [], "no duplicate unlocks")
        p.write_text("{not json", encoding="utf-8")
        rec, first3 = load_data(p, t)
        ok(first3 and len(rec["habits"]) == 5, "corrupt file recovery")

    print(f"SELFTEST OK - {checks} checks passed")
    return 0


# ================================================================ GUI
def run_gui(args) -> int:
    import tkinter as tk
    import customtkinter as ctk
    from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont, ImageTk

    today = date.fromisoformat(args.today) if args.today else date.today()
    data_path = Path(args.data) if args.data else default_data_path()
    if args.demo:
        data, first_open = sample_data(today), False
    else:
        data, first_open = load_data(data_path, today)

    def persist():
        if not args.demo:
            try:
                save_data(data_path, data)
            except OSError:
                pass

    # ------------------------------------------------ fonts / emoji
    UI = "Segoe UI" if sys.platform == "win32" else "Inter"
    EMOJI_FONT = None
    for cand in [r"C:\Windows\Fonts\seguiemj.ttf",
                 "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf",
                 "/System/Library/Fonts/Apple Color Emoji.ttc"]:
        if os.path.exists(cand):
            EMOJI_FONT = cand
            break
    _emoji_cache: dict = {}
    FONT_BOLD = next((p for p in [r"C:\Windows\Fonts\segoeuib.ttf", "/usr/share/fonts/truetype/sand-box/google/Inter/Inter-Bold.ttf"] if os.path.exists(p)), None)
    if FONT_BOLD is None:
        import glob as _g
        cands = _g.glob("/usr/share/fonts/**/Inter*Bold*.ttf", recursive=True) + _g.glob("/usr/share/fonts/**/DejaVuSans-Bold.ttf", recursive=True)
        FONT_BOLD = cands[0] if cands else None

    def emoji_pil(ch: str, size: int):
        if not EMOJI_FONT:
            return None
        try:
            f = ImageFont.truetype(EMOJI_FONT, 109 if "Noto" in EMOJI_FONT else max(size * 2, 32))
            big = Image.new("RGBA", (160, 160), (0, 0, 0, 0))
            ImageDraw.Draw(big).text((10, 10), ch, font=f, embedded_color=True)
            box = big.getbbox()
            if not box:
                return None
            im = big.crop(box)
            im.thumbnail((size, size), Image.LANCZOS)
            return im
        except Exception:
            return None

    def emoji_img(ch: str, size: int):
        key = (ch, size)
        if key in _emoji_cache:
            return _emoji_cache[key]
        img = None
        if EMOJI_FONT:
            try:
                f = ImageFont.truetype(EMOJI_FONT, 109 if "Noto" in EMOJI_FONT else max(size * 2, 32))
                big = Image.new("RGBA", (160, 160), (0, 0, 0, 0))
                ImageDraw.Draw(big).text((10, 10), ch, font=f, embedded_color=True)
                box = big.getbbox()
                if box:
                    img = big.crop(box)
                    img.thumbnail((size, size), Image.LANCZOS)
                    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
                    canvas.paste(img, ((size - img.width) // 2, (size - img.height) // 2), img)
                    img = canvas
            except Exception:
                img = None
        if img is None:  # fallback: gradient disc
            img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
            ImageDraw.Draw(img).ellipse((1, 1, size - 2, size - 2), fill=ACCENT_A)
        cimg = ctk.CTkImage(light_image=img, dark_image=img, size=(size, size))
        _emoji_cache[key] = cimg
        return cimg

    def hex2rgb(h):
        h = h.lstrip("#")
        return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

    def rgb2hex(c):
        return "#%02x%02x%02x" % tuple(int(max(0, min(255, v))) for v in c)

    def mix(c1, c2, t):
        a, b = hex2rgb(c1), hex2rgb(c2)
        return rgb2hex([a[i] + (b[i] - a[i]) * t for i in range(3)])

    def gradient_img(w, h, c1, c2, radius=12, c3=None, alpha=255):
        w, h = max(1, int(w)), max(1, int(h))
        g = Image.new("RGBA", (w, h))
        px = g.load()
        for x in range(w):
            t = x / max(1, w - 1)
            col = mix(c1, c2, t * 2) if (c3 and t < 0.5) else (mix(c2, c3, (t - 0.5) * 2) if c3 else mix(c1, c2, t))
            rgb = hex2rgb(col)
            for y in range(h):
                px[x, y] = rgb + (alpha,)
        mask = Image.new("L", (w * 2, h * 2), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, w * 2 - 1, h * 2 - 1), radius=radius * 2, fill=255)
        g.putalpha(Image.eval(mask.resize((w, h), Image.LANCZOS), lambda v: v * alpha // 255))
        return g

    # flame frames (drawn with PIL, flicker via pre-rendered variants)
    def draw_flame(size: int, phase: float, power: float) -> Image.Image:
        S = 4
        W = H = size * S
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        if power <= 0:
            d = ImageDraw.Draw(img)
            d.polygon([(W * .5, H * .08), (W * .84, H * .55), (W * .8, H * .78), (W * .5, H * .96),
                       (W * .2, H * .78), (W * .16, H * .55)], fill=(60, 66, 96, 255))
            d.polygon([(W * .5, H * .2), (W * .74, H * .57), (W * .7, H * .76), (W * .5, H * .88),
                       (W * .3, H * .76), (W * .26, H * .57)], fill=hex2rgb(CARD) + (255,))
            return img.resize((size, size), Image.LANCZOS)
        glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        gd = ImageDraw.Draw(glow)
        gd.ellipse((W * .12, H * .25, W * .88, H * 1.0), fill=(255, 110, 30, int(70 + 70 * power)))
        glow = glow.filter(ImageFilter.GaussianBlur(W * .08))
        img.alpha_composite(glow)

        def flame_poly(scale, sway, color, dy=0.0):
            pts = []
            n = 40
            top = 0.06 + (1 - scale) * 0.35
            for i in range(n + 1):  # right side down
                t = i / n
                y = top + (0.95 - top) * t
                width = math.sin(min(1, t * 1.15) * math.pi * 0.62) ** 0.9
                x = 0.5 + 0.36 * scale * width + sway * (1 - t) ** 2
                pts.append((x * W, (y + dy) * H))
            for i in range(n, -1, -1):  # left side up
                t = i / n
                y = top + (0.95 - top) * t
                width = math.sin(min(1, t * 1.15) * math.pi * 0.62) ** 0.9
                x = 0.5 - 0.36 * scale * width * (1 + 0.08 * math.sin(t * 9)) + sway * (1 - t) ** 2
                pts.append((x * W, (y + dy) * H))
            layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            ImageDraw.Draw(layer).polygon(pts, fill=color)
            return layer

        sway = 0.05 * math.sin(phase)
        flick = 1 + 0.05 * math.sin(phase * 1.7 + 1)
        img.alpha_composite(flame_poly(1.0 * flick, sway, (255, 94, 20, 255)))
        img.alpha_composite(flame_poly(0.74 * flick, sway * 0.6, (255, 150, 30, 255), 0.06))
        img.alpha_composite(flame_poly(0.48 * flick, -sway * 0.4, (255, 214, 80, 255), 0.16))
        img.alpha_composite(flame_poly(0.24 * flick, 0, (255, 246, 200, 255), 0.3))
        # round the flat base: keep only pixels inside a rounded-bottom silhouette
        base = Image.new("L", (W, H), 255)
        bd = ImageDraw.Draw(base)
        bd.rectangle((0, H * 0.86, W, H), fill=0)
        bd.ellipse((W * 0.14, H * 0.66, W * 0.86, H * 0.955), fill=255)
        a = img.getchannel("A")
        img.putalpha(ImageChops.multiply(a, base))
        return img.resize((size, size), Image.LANCZOS)

    FLAME_FRAMES = 12

    # ------------------------------------------------ window
    ctk.set_appearance_mode("dark")
    root = ctk.CTk(fg_color=BG)
    root.title(f"{APP_NAME} - Day 84")
    W, Hh = 1240, 820
    root.geometry(f"{W}x{Hh}+40+20")
    root.minsize(1100, 800)
    try:
        icon = ImageTk.PhotoImage(draw_flame(64, 0, 1))
        root.iconphoto(True, icon)
    except Exception:
        pass

    F = lambda size, weight="normal": ctk.CTkFont(family=UI, size=size, weight=weight)

    state = {"selected": data.get("selected") or (data["habits"][0]["id"] if data["habits"] else None),
             "anim": not args.no_anim, "flame_i": 0, "confetti": [], "toasts": []}

    def habit_by_id(hid):
        for h in data["habits"]:
            if h["id"] == hid:
                return h
        return data["habits"][0] if data["habits"] else None

    # ================================================ layout
    root.grid_columnconfigure(1, weight=1)
    root.grid_rowconfigure(0, weight=1)

    sidebar = ctk.CTkFrame(root, width=270, fg_color=SIDEBAR, corner_radius=0)
    sidebar.grid(row=0, column=0, sticky="nsw")
    sidebar.grid_propagate(False)

    main = ctk.CTkFrame(root, fg_color=BG, corner_radius=0)
    main.grid(row=0, column=1, sticky="nsew")

    # top gradient accent line
    accent_line = tk.Label(root, bd=0, highlightthickness=0)
    accent_img = ImageTk.PhotoImage(gradient_img(W, 3, ACCENT_A, ACCENT_B, 0, ACCENT_C))
    accent_line.configure(image=accent_img)
    accent_line.place(x=0, y=0, relwidth=1, height=3)

    # ---------- sidebar
    brand = ctk.CTkFrame(sidebar, fg_color="transparent")
    brand.pack(fill="x", padx=22, pady=(26, 6))
    logo_img = ctk.CTkImage(draw_flame(44, 0, 1), size=(44, 44))
    ctk.CTkLabel(brand, text="", image=logo_img).pack(side="left")
    bt = ctk.CTkFrame(brand, fg_color="transparent")
    bt.pack(side="left", padx=(10, 0))
    ctk.CTkLabel(bt, text="Habit Streak", font=F(19, "bold"), text_color=TEXT).pack(anchor="w")
    ctk.CTkLabel(bt, text="TRACKER  ·  DAY 84", font=F(10, "bold"), text_color=ACCENT_A).pack(anchor="w")

    ctk.CTkLabel(sidebar, text="MY HABITS", font=F(11, "bold"), text_color=DIM).pack(anchor="w", padx=26, pady=(22, 6))
    habit_list = ctk.CTkFrame(sidebar, fg_color="transparent", width=240)
    habit_list.pack(fill="both", expand=True, padx=10)

    add_btn_img = ctk.CTkImage(gradient_img(226, 44, ACCENT_A, ACCENT_B, 12, ACCENT_C), size=(226, 44))
    add_btn = ctk.CTkButton(sidebar, text="＋  New habit", image=add_btn_img, compound="center",
                            fg_color="transparent", hover=False, font=F(14, "bold"), text_color="#ffffff",
                            width=226, height=44, corner_radius=12, command=lambda: open_habit_dialog())
    add_btn.pack(pady=(8, 10))

    side_footer = ctk.CTkFrame(sidebar, fg_color=CARD, corner_radius=14, border_width=1, border_color=BORDER)
    side_footer.pack(fill="x", padx=18, pady=(0, 18))
    footer_lbl = ctk.CTkLabel(side_footer, text="", font=F(12), text_color=MUTED, justify="left")
    footer_lbl.pack(anchor="w", padx=14, pady=10)

    # ---------- main header
    header = ctk.CTkFrame(main, fg_color="transparent")
    header.pack(fill="x", padx=28, pady=(24, 10))
    head_icon = ctk.CTkLabel(header, text="")
    head_icon.pack(side="left", padx=(0, 12))
    htext = ctk.CTkFrame(header, fg_color="transparent")
    htext.pack(side="left")
    head_title = ctk.CTkLabel(htext, text="", font=F(26, "bold"), text_color=TEXT)
    head_title.pack(anchor="w")
    head_sub = ctk.CTkLabel(htext, text="", font=F(13), text_color=MUTED)
    head_sub.pack(anchor="w")

    head_actions = ctk.CTkFrame(header, fg_color="transparent")
    head_actions.pack(side="right")
    ctk.CTkButton(head_actions, text="Edit", width=74, height=36, corner_radius=10, fg_color=CARD_2,
                  hover_color=BORDER, border_width=1, border_color=BORDER, font=F(13),
                  command=lambda: open_habit_dialog(habit_by_id(state["selected"]))).pack(side="left", padx=4)
    ctk.CTkButton(head_actions, text="Delete", width=64, height=36, corner_radius=10, fg_color=CARD_2,
                  hover_color="#3a1d2a", border_width=1, border_color=BORDER, font=F(14),
                  command=lambda: delete_habit()).pack(side="left", padx=4)

    # ---------- hero row: fire card + stats + check-in
    hero = ctk.CTkFrame(main, fg_color="transparent")
    hero.pack(fill="x", padx=28, pady=(4, 12))

    fire_card = ctk.CTkFrame(hero, fg_color=CARD, corner_radius=18, border_width=1, border_color=BORDER, height=176)
    fire_card.pack(side="left", fill="both", expand=True, padx=(0, 12))
    fire_card.pack_propagate(False)
    fire_canvas = tk.Canvas(fire_card, width=150, height=156, bg=CARD, highlightthickness=0)
    fire_canvas.pack(side="left", padx=(16, 4), pady=10)
    fire_info = ctk.CTkFrame(fire_card, fg_color="transparent")
    fire_info.pack(side="left", fill="both", expand=True, pady=22)
    ctk.CTkLabel(fire_info, text="CURRENT STREAK", font=F(11, "bold"), text_color=DIM).pack(anchor="w")
    streak_row = ctk.CTkFrame(fire_info, fg_color="transparent")
    streak_row.pack(anchor="w")
    streak_num = ctk.CTkLabel(streak_row, text="0", font=F(58, "bold"), text_color=TEXT)
    streak_num.pack(side="left")
    streak_unit = ctk.CTkLabel(streak_row, text="days", font=F(18, "bold"), text_color=ACCENT_A)
    streak_unit.pack(side="left", padx=(8, 0), pady=(26, 0))
    streak_msg = ctk.CTkLabel(fire_info, text="", font=F(13), text_color=MUTED, wraplength=300, justify="left")
    streak_msg.pack(anchor="w", pady=(2, 0))

    right_col = ctk.CTkFrame(hero, fg_color="transparent", width=330)
    right_col.pack(side="left", fill="y")
    right_col.pack_propagate(False)

    check_btn = tk.Canvas(right_col, width=330, height=64, bg=BG, highlightthickness=0, cursor="hand2")
    check_btn.pack(fill="x")
    check_btn.bind("<Button-1>", lambda e: toggle_today())
    check_btn.bind("<Enter>", lambda e: state.__setitem__("btn_hover", True) or paint_check())
    check_btn.bind("<Leave>", lambda e: state.__setitem__("btn_hover", False) or paint_check())
    check_imgs = {}

    stats_row = ctk.CTkFrame(right_col, fg_color="transparent")
    stats_row.pack(fill="both", expand=True, pady=(12, 0))
    stat_labels = {}
    for i, (key, label, col) in enumerate([("best", "BEST STREAK", ACCENT_B), ("rate", "30-DAY RATE", ACCENT_C),
                                           ("total", "TOTAL DONE", "#22d3ee")]):
        c = ctk.CTkFrame(stats_row, fg_color=CARD, corner_radius=14, border_width=1, border_color=BORDER)
        c.grid(row=0, column=i, sticky="nsew", padx=(0 if i == 0 else 6, 0 if i == 2 else 6))
        stats_row.grid_columnconfigure(i, weight=1)
        stats_row.grid_rowconfigure(0, weight=1)
        v = ctk.CTkLabel(c, text="-", font=F(24, "bold"), text_color=col)
        v.pack(pady=(16, 0))
        ctk.CTkLabel(c, text=label, font=F(9, "bold"), text_color=DIM).pack(pady=(0, 12))
        stat_labels[key] = v

    # ---------- contribution grid card
    grid_card = ctk.CTkFrame(main, fg_color=CARD, corner_radius=18, border_width=1, border_color=BORDER)
    grid_card.pack(fill="x", padx=28, pady=(0, 12))
    ghead = ctk.CTkFrame(grid_card, fg_color="transparent")
    ghead.pack(fill="x", padx=20, pady=(14, 0))
    ctk.CTkLabel(ghead, text="Contribution grid", font=F(16, "bold"), text_color=TEXT).pack(side="left")
    grid_sub = ctk.CTkLabel(ghead, text="", font=F(12), text_color=MUTED)
    grid_sub.pack(side="left", padx=12)
    legend = ctk.CTkFrame(ghead, fg_color="transparent")
    legend.pack(side="right")
    ctk.CTkLabel(legend, text="Less", font=F(11), text_color=DIM).pack(side="left", padx=(0, 6))
    legend_colors: list[str] = []
    legend_swatches = []
    for _ in range(5):
        sw = tk.Frame(legend, width=13, height=13)
        sw.pack(side="left", padx=2)
        legend_swatches.append(sw)
    ctk.CTkLabel(legend, text="More", font=F(11), text_color=DIM).pack(side="left", padx=(6, 0))

    WEEKS = 27
    CELL, GAP = 22, 5
    LEFT_PAD, TOP_PAD = 44, 26
    grid_w = LEFT_PAD + WEEKS * (CELL + GAP) + 10
    grid_h = TOP_PAD + 7 * (CELL + GAP) + 6
    grid_canvas = tk.Canvas(grid_card, width=grid_w, height=grid_h, bg=CARD, highlightthickness=0)
    grid_canvas.pack(anchor="w", padx=20, pady=(6, 4))
    grid_hint = ctk.CTkLabel(grid_card, text="Tip: click any past day in the grid to toggle it  ·  hover for details",
                             font=F(11), text_color=DIM)
    grid_hint.pack(anchor="w", padx=20, pady=(0, 12))

    # ---------- bottom: week strip + achievements
    bottom = ctk.CTkFrame(main, fg_color="transparent")
    bottom.pack(fill="x", padx=28, pady=(0, 20))
    week_card = ctk.CTkFrame(bottom, fg_color=CARD, corner_radius=18, border_width=1, border_color=BORDER, width=330, height=150)
    week_card.pack(side="left", fill="both", padx=(0, 12))
    week_card.pack_propagate(False)
    ctk.CTkLabel(week_card, text="Last 7 days", font=F(16, "bold"), text_color=TEXT).pack(anchor="w", padx=20, pady=(16, 8))
    week_canvas = tk.Canvas(week_card, width=300, height=96, bg=CARD, highlightthickness=0)
    week_canvas.pack(padx=14, pady=(2, 6))

    ach_card = ctk.CTkFrame(bottom, fg_color=CARD, corner_radius=18, border_width=1, border_color=BORDER, height=150)
    ach_card.pack(side="left", fill="both", expand=True)
    ahead = ctk.CTkFrame(ach_card, fg_color="transparent")
    ahead.pack(fill="x", padx=20, pady=(14, 4))
    ctk.CTkLabel(ahead, text="Achievements", font=F(16, "bold"), text_color=TEXT).pack(side="left")
    ach_count = ctk.CTkLabel(ahead, text="", font=F(12), text_color=MUTED)
    ach_count.pack(side="right")
    ach_row = ctk.CTkFrame(ach_card, fg_color="transparent")
    ach_row.pack(fill="both", expand=True, padx=12, pady=(0, 12))

    # overlay canvas for confetti / toasts (covers main area)
    overlay = tk.Canvas(root, bg=BG, highlightthickness=0)

    # ================================================ rendering helpers
    def habit_palette(h):
        base = h["color"]
        return [GRID_EMPTY, mix(base, GRID_EMPTY, 0.62), mix(base, GRID_EMPTY, 0.38),
                mix(base, "#ffffff", 0.05), mix(base, "#ffffff", 0.3)]

    def round_rect(cv, x1, y1, x2, y2, r, **kw):
        pts = [x1 + r, y1, x2 - r, y1, x2, y1, x2, y1 + r, x2, y2 - r, x2, y2, x2 - r, y2,
               x1 + r, y2, x1, y2, x1, y2 - r, x1, y1 + r, x1, y1]
        return cv.create_polygon(pts, smooth=True, **kw)

    # ---------- sidebar list
    def render_sidebar():
        for w in habit_list.winfo_children():
            w.destroy()
        for h in data["habits"]:
            sel = h["id"] == state["selected"]
            done = set(h["done"])
            st = current_streak(done, today)
            row = ctk.CTkFrame(habit_list, fg_color=CARD_2 if sel else "transparent", corner_radius=12,
                               border_width=1 if sel else 0, border_color=h["color"] if sel else BORDER, height=54)
            row.pack(fill="x", pady=3, padx=4)
            row.pack_propagate(False)
            ic = ctk.CTkLabel(row, text="", image=emoji_img(h["icon"], 24), width=30)
            ic.pack(side="left", padx=(10, 6))
            txt = ctk.CTkFrame(row, fg_color="transparent")
            txt.pack(side="left", fill="both", expand=True)
            nm = ctk.CTkLabel(txt, text=h["name"], font=F(13, "bold" if sel else "normal"),
                              text_color=TEXT if sel else "#c9cce0", anchor="w")
            nm.pack(anchor="w", pady=(8, 0))
            sub = ctk.CTkLabel(txt, text=("✓ done today" if iso(today) in done else "not yet today"),
                               font=F(10), text_color=GREEN if iso(today) in done else DIM, anchor="w")
            sub.pack(anchor="w")
            stl = ctk.CTkLabel(row, text=f"{st} 🔥" if st < 1 else f"{st}", font=F(14, "bold"),
                               text_color=h["color"] if st else DIM)
            stl.pack(side="right", padx=(0, 4))
            fl = ctk.CTkLabel(row, text="", image=emoji_img("🔥" if st else "💤", 16))
            fl.pack(side="right", padx=(6, 0))
            for w in (row, ic, txt, nm, sub, stl, fl):
                w.bind("<Button-1>", lambda e, hid=h["id"]: select_habit(hid))
                w.configure(cursor="hand2")
        gs = global_stats(data, today)
        done_today = sum(1 for h in data["habits"] if iso(today) in h["done"])
        footer_lbl.configure(text=f"Today  {done_today}/{len(data['habits'])} habits done\n"
                                  f"All time  {gs['total']} check-ins · best {gs['best']} days\n"
                                  f"Saved locally · {today.strftime('%a, %d %b %Y')}")

    # ---------- grid
    grid_cells: dict[int, tuple] = {}

    def grid_dates():
        # columns are weeks starting Monday; last column contains today
        end = today + timedelta(days=6 - today.weekday())
        start = end - timedelta(days=WEEKS * 7 - 1)
        return start

    def render_grid(reveal: float = 1.0):
        grid_canvas.delete("all")
        grid_cells.clear()
        h = habit_by_id(state["selected"])
        if not h:
            return
        pal = habit_palette(h)
        for sw, col in zip(legend_swatches, pal):
            sw.configure(bg=col)
        done = set(h["done"])
        runs = running_streaks(done)
        created = parse(h["created"])
        start = grid_dates()
        for r, lab in enumerate(["Mon", "", "Wed", "", "Fri", "", "Sun"]):
            if lab:
                grid_canvas.create_text(LEFT_PAD - 10, TOP_PAD + r * (CELL + GAP) + CELL / 2, text=lab,
                                        fill=DIM, anchor="e", font=(UI, 9))
        last_month = None
        shown = 0
        total_done = 0
        for c in range(WEEKS):
            col_date = start + timedelta(days=c * 7)
            if col_date.month != last_month and col_date.day <= 7 or (c == 0 and col_date.month != last_month):
                grid_canvas.create_text(LEFT_PAD + c * (CELL + GAP), 10, text=col_date.strftime("%b"),
                                        fill=MUTED, anchor="w", font=(UI, 9, "bold"))
            last_month = col_date.month
            for r in range(7):
                d = start + timedelta(days=c * 7 + r)
                x = LEFT_PAD + c * (CELL + GAP)
                y = TOP_PAD + r * (CELL + GAP)
                if d > today:
                    continue
                k = iso(d)
                if k in done:
                    lvl = streak_level(runs.get(k, 1))
                    total_done += 1
                else:
                    lvl = 0
                progress = c / max(1, WEEKS - 1)
                visible = reveal >= 1.0 or progress <= reveal
                color = pal[lvl] if visible else mix(CARD, GRID_EMPTY, 0.4)
                if d < created and k not in done:
                    color = mix(GRID_EMPTY, CARD, 0.35) if visible else color
                item = round_rect(grid_canvas, x, y, x + CELL, y + CELL, 5, fill=color, outline="")
                if d == today:
                    grid_canvas.create_rectangle(x - 2, y - 2, x + CELL + 2, y + CELL + 2, outline=TEXT, width=1.5)
                grid_cells[item] = (d, k in done, runs.get(k, 0))
                shown += 1
        grid_sub.configure(text=f"{total_done} check-ins in the last {WEEKS} weeks")

    tip = {"win": None}

    def grid_motion(e):
        items = grid_canvas.find_overlapping(e.x, e.y, e.x, e.y)
        info = None
        for it in items:
            if it in grid_cells:
                info = grid_cells[it]
        if tip["win"] is not None:
            tip["win"].destroy()
            tip["win"] = None
        if not info:
            return
        d, ok, run = info
        txt = f"{d.strftime('%a, %d %b %Y')}  ·  " + (f"Done (streak {run})" if ok else "Missed")
        tw = tk.Toplevel(root)
        tw.wm_overrideredirect(True)
        tw.configure(bg=BORDER)
        tk.Label(tw, text=txt, bg=CARD_2, fg=TEXT, font=(UI, 10), padx=8, pady=4).pack(padx=1, pady=1)
        tw.wm_geometry(f"+{e.x_root + 14}+{e.y_root + 16}")
        tip["win"] = tw

    def grid_leave(e):
        if tip["win"] is not None:
            tip["win"].destroy()
            tip["win"] = None

    def grid_click(e):
        for it in grid_canvas.find_overlapping(e.x, e.y, e.x, e.y):
            if it in grid_cells:
                d = grid_cells[it][0]
                toggle_day(d)
                return

    grid_canvas.bind("<Motion>", grid_motion)
    grid_canvas.bind("<Leave>", grid_leave)
    grid_canvas.bind("<Button-1>", grid_click)

    # ---------- week strip
    def render_week():
        week_canvas.delete("all")
        h = habit_by_id(state["selected"])
        if not h:
            return
        done = set(h["done"])
        pal = habit_palette(h)
        for i in range(7):
            d = today - timedelta(days=6 - i)
            cx = 24 + i * 42
            ok = iso(d) in done
            if ok:
                week_canvas.create_oval(cx - 16, 6, cx + 16, 38, fill=pal[4] if d == today else h["color"], outline="")
                week_canvas.create_text(cx, 22, text="✓", fill="#ffffff", font=(UI, 14, "bold"))
            else:
                week_canvas.create_oval(cx - 16, 6, cx + 16, 38, fill=GRID_EMPTY, outline=BORDER)
                week_canvas.create_text(cx, 22, text="·", fill=DIM, font=(UI, 14, "bold"))
            if d == today:
                week_canvas.create_oval(cx - 20, 2, cx + 20, 42, outline=TEXT, width=1.5)
            week_canvas.create_text(cx, 54, text="Today" if d == today else d.strftime("%a"),
                                    fill=TEXT if d == today else MUTED, font=(UI, 9, "bold" if d == today else "normal"))
            week_canvas.create_text(cx, 70, text=str(d.day), fill=DIM, font=(UI, 8))

    # ---------- achievements
    def render_achievements():
        for w in ach_row.winfo_children():
            w.destroy()
        unlocked = data.get("unlocked", {})
        ach_count.configure(text=f"{len([a for a in ACHIEVEMENTS if a[0] in unlocked])}/{len(ACHIEVEMENTS)} unlocked")
        for i, (key, title, desc, icon, _c) in enumerate(ACHIEVEMENTS):
            got = key in unlocked
            cell = ctk.CTkFrame(ach_row, fg_color=CARD_2 if got else mix(CARD, BG, 0.4), corner_radius=12,
                                border_width=1, border_color=ACCENT_A if got else BORDER)
            cell.grid(row=0, column=i, sticky="nsew", padx=4, pady=2)
            ach_row.grid_columnconfigure(i, weight=1)
            ach_row.grid_rowconfigure(0, weight=1)
            ctk.CTkLabel(cell, text="", image=emoji_img(icon if got else "🔒", 32)).pack(pady=(2, 3))
            ctk.CTkLabel(cell, text=SHORT.get(key, title), font=F(11, "bold"), text_color=TEXT if got else DIM).pack()
            ctk.CTkLabel(cell, text="UNLOCKED" if got else "LOCKED", font=F(8, "bold"),
                         text_color=ACCENT_A if got else DIM).pack(pady=(1, 0))

    # ---------- fire animation
    flame_photos: dict = {}

    def flame_power(st):
        if st <= 0:
            return 0.0
        return min(1.0, 0.45 + st / 30)

    def animate_fire():
        h = habit_by_id(state["selected"])
        st = current_streak(set(h["done"]), today) if h else 0
        p = flame_power(st)
        size = int(100 + 38 * p)
        i = state["flame_i"] % FLAME_FRAMES
        key = (size, i, round(p, 2), h["id"] if h else "")
        if key not in flame_photos:
            if len(flame_photos) > 200:
                flame_photos.clear()
            flame_photos[key] = ImageTk.PhotoImage(draw_flame(size, i / FLAME_FRAMES * math.tau, p))
        fire_canvas.delete("all")
        fire_canvas.create_image(75, 80, image=flame_photos[key])
        if st:
            # sparks
            rnd = random.Random(i)
            for _ in range(int(2 + 4 * p)):
                sx = 75 + rnd.uniform(-22, 22)
                sy = 26 + rnd.uniform(-12, 20) - (state["flame_i"] * 3 % 20)
                rr = rnd.uniform(1, 2.4)
                fire_canvas.create_oval(sx - rr, sy - rr, sx + rr, sy + rr, fill=rnd.choice(["#ffd166", "#ff9f43", "#ff6b35"]), outline="")
        state["flame_i"] += 1
        root.after(90 if state["anim"] else 1000, animate_fire)

    # ---------- header / hero
    def render_hero(count_up=False):
        h = habit_by_id(state["selected"])
        if not h:
            head_title.configure(text="No habits yet")
            head_sub.configure(text="Create your first habit to start a streak")
            return
        done = set(h["done"])
        st = current_streak(done, today)
        head_icon.configure(image=emoji_img(h["icon"], 44))
        head_title.configure(text=h["name"])
        head_sub.configure(text=f"Tracking since {parse(h['created']).strftime('%d %b %Y')}  ·  "
                                f"{len(done)} total check-ins")
        streak_unit.configure(text="day" if st == 1 else "days", text_color=h["color"])
        streak_msg.configure(text=motivation(st, iso(today) in done))
        if count_up and state["anim"]:
            animate_count(streak_num, st)
        else:
            streak_num.configure(text=str(st))
        stat_labels["best"].configure(text=str(best_streak(done)))
        stat_labels["rate"].configure(text=f"{round(completion_rate(done, parse(h['created']), today) * 100)}%")
        stat_labels["total"].configure(text=str(len(done)))
        done_today = iso(today) in done
        if ("done" if done_today else "todo") not in check_imgs:
            if done_today:
                pass
        state["btn_done"] = done_today
        state["btn_color"] = h["color"]
        paint_check()

    def paint_check():
        h = habit_by_id(state["selected"])
        if not h:
            return
        w = max(check_btn.winfo_width(), 330)
        hgt = 64
        done_today = iso(today) in h["done"]
        hover = state.get("btn_hover", False)
        img = Image.new("RGBA", (w, hgt), hex2rgb(BG) + (255,))
        if done_today:
            g = gradient_img(w, hgt, "#12352b", "#0f3d31", 16)
            img.alpha_composite(g)
            ImageDraw.Draw(img).rounded_rectangle((1, 1, w - 2, hgt - 2), radius=16, outline=(31, 140, 105, 255), width=2)
        else:
            c1 = mix(h["color"], "#ffffff", 0.12) if hover else h["color"]
            img.alpha_composite(gradient_img(w, hgt, c1, ACCENT_B, 16))
        state["btn_photo"] = ImageTk.PhotoImage(img)
        check_btn.delete("all")
        check_btn.create_image(0, 0, image=state["btn_photo"], anchor="nw")
        if done_today:
            label, col = "✓   Completed today  ·  click to undo", GREEN
        else:
            label, col = "Check in today", "#ffffff"
        fnt = ImageFont.truetype(FONT_BOLD, 19)
        tw = ImageDraw.Draw(img).textlength(label, font=fnt)
        if not done_today:
            fi = emoji_pil("🔥", 26)
            total = tw + 34
            x0 = (w - total) / 2
            if fi is not None:
                state["btn_fire"] = ImageTk.PhotoImage(fi)
                check_btn.create_image(x0, hgt / 2, image=state["btn_fire"], anchor="w")
            check_btn.create_text(x0 + 34, hgt / 2, text=label, fill=col, font=(UI, 15, "bold"), anchor="w")
        else:
            check_btn.create_text(w / 2, hgt / 2, text=label, fill=col, font=(UI, 13, "bold"))

    def animate_count(lbl, target, step=0):
        steps = 14
        val = round(target * (step / steps) ** 0.6) if target else 0
        lbl.configure(text=str(val))
        if step < steps:
            root.after(28, lambda: animate_count(lbl, target, step + 1))
        else:
            lbl.configure(text=str(target))

    def refresh_all(count_up=False, reveal=False):
        render_sidebar()
        render_hero(count_up)
        render_week()
        render_achievements()
        if reveal and state["anim"]:
            reveal_grid(0)
        else:
            render_grid()

    def reveal_grid(step):
        steps = 18
        render_grid(step / steps)
        if step < steps:
            root.after(30, lambda: reveal_grid(step + 1))

    # ---------- actions
    def select_habit(hid):
        state["selected"] = hid
        data["selected"] = hid
        persist()
        refresh_all(count_up=True, reveal=True)

    def toggle_day(d: date):
        h = habit_by_id(state["selected"])
        if not h or d > today:
            return
        k = iso(d)
        done = set(h["done"])
        if k in done:
            done.discard(k)
            added = False
        else:
            done.add(k)
            added = True
            if d < parse(h["created"]):
                h["created"] = k
        h["done"] = sorted(done)
        persist()
        if added and d == today:
            celebrate()
        check_achievements()
        persist()
        refresh_all()

    def toggle_today():
        toggle_day(today)

    def check_achievements():
        fresh = newly_unlocked(data, today)
        for f in fresh:
            show_toast(f"Achievement unlocked: {f[1]}", f[3])
        if fresh:
            burst_confetti(160)
        return fresh

    def delete_habit():
        h = habit_by_id(state["selected"])
        if not h:
            return
        dlg = ctk.CTkToplevel(root, fg_color=CARD)
        dlg.title("Delete habit")
        dlg.geometry("380x180")
        dlg.transient(root)
        dlg.grab_set()
        ctk.CTkLabel(dlg, text=f"Delete \"{h['name']}\"?", font=F(17, "bold"), text_color=TEXT).pack(pady=(26, 4))
        ctk.CTkLabel(dlg, text="All of its streak history will be removed.", font=F(12), text_color=MUTED).pack()
        row = ctk.CTkFrame(dlg, fg_color="transparent")
        row.pack(pady=18)

        def do():
            data["habits"] = [x for x in data["habits"] if x["id"] != h["id"]]
            state["selected"] = data["habits"][0]["id"] if data["habits"] else None
            data["selected"] = state["selected"]
            persist()
            dlg.destroy()
            refresh_all()
        ctk.CTkButton(row, text="Cancel", width=110, fg_color=CARD_2, hover_color=BORDER, command=dlg.destroy).pack(side="left", padx=6)
        ctk.CTkButton(row, text="Delete", width=110, fg_color="#c2284f", hover_color="#e0335f", command=do).pack(side="left", padx=6)

    def open_habit_dialog(existing=None):
        dlg = ctk.CTkToplevel(root, fg_color=CARD)
        dlg.title("Edit habit" if existing else "New habit")
        dlg.geometry("440x420")
        dlg.transient(root)
        dlg.after(50, dlg.grab_set)
        ctk.CTkLabel(dlg, text="Edit habit" if existing else "Create a new habit", font=F(20, "bold"),
                     text_color=TEXT).pack(anchor="w", padx=26, pady=(22, 10))
        ctk.CTkLabel(dlg, text="NAME", font=F(10, "bold"), text_color=DIM).pack(anchor="w", padx=26)
        name_var = tk.StringVar(value=existing["name"] if existing else "")
        entry = ctk.CTkEntry(dlg, textvariable=name_var, width=388, height=40, corner_radius=10, fg_color=CARD_2,
                             border_color=BORDER, font=F(14), placeholder_text="e.g. Practice DSA for 1 hour")
        entry.pack(padx=26, pady=(4, 12))
        entry.focus_set()
        choice = {"icon": existing["icon"] if existing else HABIT_ICONS[0],
                  "color": existing["color"] if existing else HABIT_COLORS[len(data["habits"]) % len(HABIT_COLORS)]}
        ctk.CTkLabel(dlg, text="ICON", font=F(10, "bold"), text_color=DIM).pack(anchor="w", padx=26)
        irow = ctk.CTkFrame(dlg, fg_color="transparent")
        irow.pack(anchor="w", padx=22, pady=(4, 10))
        icon_btns = {}

        def pick_icon(ic):
            choice["icon"] = ic
            for k, b in icon_btns.items():
                b.configure(border_color=ACCENT_A if k == ic else BORDER, fg_color=CARD_2 if k == ic else "transparent")
        for n, ic in enumerate(HABIT_ICONS):
            b = ctk.CTkButton(irow, text="", image=emoji_img(ic, 22), width=50, height=38, corner_radius=9,
                              border_width=1, border_color=BORDER, fg_color="transparent", hover_color=CARD_2,
                              command=lambda ic=ic: pick_icon(ic))
            b.grid(row=n // 7, column=n % 7, padx=3, pady=3)
            icon_btns[ic] = b
        pick_icon(choice["icon"])
        ctk.CTkLabel(dlg, text="COLOR", font=F(10, "bold"), text_color=DIM).pack(anchor="w", padx=26)
        crow = ctk.CTkFrame(dlg, fg_color="transparent")
        crow.pack(anchor="w", padx=22, pady=(4, 10))
        col_btns = {}

        def pick_color(c):
            choice["color"] = c
            for k, b in col_btns.items():
                b.configure(border_color="#ffffff" if k == c else k)
        for c in HABIT_COLORS:
            b = ctk.CTkButton(crow, text="", width=34, height=34, corner_radius=17, fg_color=c, hover_color=c,
                              border_width=2, border_color=c, command=lambda c=c: pick_color(c))
            b.pack(side="left", padx=5)
            col_btns[c] = b
        pick_color(choice["color"])
        err = ctk.CTkLabel(dlg, text="", font=F(11), text_color="#ff5c7a")
        err.pack()

        def save():
            nm = name_var.get().strip()
            if not nm:
                err.configure(text="Please enter a habit name.")
                return
            if existing:
                existing.update(name=nm, icon=choice["icon"], color=choice["color"])
            else:
                nh = {"id": uuid.uuid4().hex[:10], "name": nm, "icon": choice["icon"], "color": choice["color"],
                      "created": iso(today), "done": []}
                data["habits"].append(nh)
                state["selected"] = nh["id"]
                data["selected"] = nh["id"]
            persist()
            dlg.destroy()
            check_achievements()
            persist()
            refresh_all(reveal=True)
        brow = ctk.CTkFrame(dlg, fg_color="transparent")
        brow.pack(pady=(4, 16))
        ctk.CTkButton(brow, text="Cancel", width=120, height=38, fg_color=CARD_2, hover_color=BORDER,
                      command=dlg.destroy).pack(side="left", padx=6)
        ctk.CTkButton(brow, text="Save habit", width=150, height=38, fg_color=ACCENT_B, hover_color="#ff4d8f",
                      font=F(13, "bold"), command=save).pack(side="left", padx=6)
        dlg.bind("<Return>", lambda e: save())

    # ---------- confetti + toasts (drawn on overlay canvas placed over window)
    confetti_colors = ["#ff7a18", "#ff2d7a", "#8b5cf6", "#22d3ee", "#34d399", "#facc15", "#ffffff"]

    def burst_confetti(n=120):
        if not state["anim"] and not args.confetti_still:
            return
        w = root.winfo_width()
        ox = root.winfo_width() * 0.62
        for _ in range(n):
            ang = random.uniform(-math.pi * 0.95, -math.pi * 0.05)
            sp = random.uniform(6, 17)
            state["confetti"].append({
                "x": ox + random.uniform(-120, 120), "y": root.winfo_height() * 0.35,
                "vx": math.cos(ang) * sp, "vy": math.sin(ang) * sp,
                "c": random.choice(confetti_colors), "s": random.uniform(5, 10),
                "r": random.uniform(0, math.tau), "vr": random.uniform(-0.3, 0.3), "life": random.randint(70, 110),
                "shape": random.choice(["r", "r", "c"])})
        if not state["confetti_running"]:
            state["confetti_running"] = True
            show_layer()
            tick_confetti()

    state["confetti_running"] = False

    def tick_confetti():
        if use_transparent:
            overlay.delete("all")
        alive = []
        for p in state["confetti"]:
            p["x"] += p["vx"]
            p["y"] += p["vy"]
            p["vy"] += 0.32
            p["vx"] *= 0.985
            p["r"] += p["vr"]
            p["life"] -= 1
            if p["life"] <= 0 or p["y"] > root.winfo_height() + 20:
                continue
            alive.append(p)
            if not use_transparent:
                continue
            s = p["s"]
            if p["shape"] == "c":
                overlay.create_oval(p["x"] - s / 2, p["y"] - s / 2, p["x"] + s / 2, p["y"] + s / 2, fill=p["c"], outline="")
            else:
                cs, sn = math.cos(p["r"]) * s, math.sin(p["r"]) * s
                overlay.create_polygon(p["x"] - cs, p["y"] - sn, p["x"] + sn * .5, p["y"] - cs * .5,
                                       p["x"] + cs, p["y"] + sn, p["x"] - sn * .5, p["y"] + cs * .5,
                                       fill=p["c"], outline="")
        state["confetti"] = alive
        draw_toasts()
        paint_layer()
        if alive or state["toasts"]:
            root.after(16, tick_confetti)
        else:
            state["confetti_running"] = False
            hide_layer()

    def draw_toasts():
        y = 70
        keep = []
        for t in state["toasts"]:
            t["life"] -= 1
            if t["life"] <= 0:
                continue
            keep.append(t)
            if not use_transparent:
                continue
            w = root.winfo_width()
            tw = 360
            x2 = w - 24
            x1 = x2 - tw
            round_rect(overlay, x1, y, x2, y + 58, 14, fill=CARD_2, outline=ACCENT_A, width=1.5)
            overlay.create_text(x1 + 22, y + 29, text="🏆", fill=ACCENT_A, font=(UI, 18), anchor="w")
            overlay.create_text(x1 + 54, y + 21, text="ACHIEVEMENT UNLOCKED", fill=ACCENT_A, font=(UI, 9, "bold"), anchor="w")
            overlay.create_text(x1 + 54, y + 39, text=t["text"].split(": ", 1)[-1], fill=TEXT, font=(UI, 13, "bold"), anchor="w")
            y += 68
        state["toasts"] = keep

    def show_toast(text, icon="🏆"):
        state["toasts"].append({"text": text, "icon": icon, "life": 220})
        if not state["confetti_running"]:
            state["confetti_running"] = True
            show_layer()
            tick_confetti()

    def celebrate():
        burst_confetti(140)

    # Cross-platform confetti layer. Windows supports transparent Toplevels (-transparentcolor).
    # Elsewhere (Linux/macOS) we snapshot the window with Pillow's ImageGrab, draw confetti on
    # top of the snapshot and show it on an overlay label, so the UI never gets covered.
    fx = None
    fx_canvas = None
    fx_label = tk.Label(root, bd=0, highlightthickness=0, bg=BG)
    if sys.platform == "win32":
        try:
            fx = tk.Toplevel(root)
            fx.withdraw()
            fx.overrideredirect(True)
            fx.attributes("-transparentcolor", "#010203")
            fx.attributes("-topmost", True)
            fx_canvas = tk.Canvas(fx, bg="#010203", highlightthickness=0)
            fx_canvas.pack(fill="both", expand=True)
        except tk.TclError:
            fx = None
    use_transparent = fx is not None
    if use_transparent:
        overlay = fx_canvas
    state["snap"] = None
    state["snap_photo"] = None

    def sync_fx():
        if use_transparent:
            try:
                if state["confetti_running"]:
                    fx.deiconify()
                fx.geometry(f"{root.winfo_width()}x{root.winfo_height()}+{root.winfo_rootx()}+{root.winfo_rooty()}")
            except tk.TclError:
                pass

    def show_layer():
        if use_transparent:
            sync_fx()
            fx.deiconify()
            fx.lift()
        else:
            try:
                from PIL import ImageGrab
                root.update_idletasks()
                x, y = root.winfo_rootx(), root.winfo_rooty()
                state["snap"] = ImageGrab.grab(bbox=(x, y, x + root.winfo_width(), y + root.winfo_height())).convert("RGBA")
            except Exception:
                state["snap"] = Image.new("RGBA", (root.winfo_width(), root.winfo_height()), hex2rgb(BG) + (255,))
            fx_label.place(x=0, y=0, relwidth=1, relheight=1)
            fx_label.lift()

    def hide_layer():
        if use_transparent:
            fx.withdraw()
        else:
            fx_label.place_forget()

    def paint_layer():
        """Render confetti + toasts for the snapshot mode onto the overlay label."""
        if use_transparent or state["snap"] is None:
            return
        img = state["snap"].copy()
        layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        for p in state["confetti"]:
            s_ = p["s"]
            if p["shape"] == "c":
                d.ellipse((p["x"] - s_ / 2, p["y"] - s_ / 2, p["x"] + s_ / 2, p["y"] + s_ / 2), fill=p["c"])
            else:
                cs, sn = math.cos(p["r"]) * s_, math.sin(p["r"]) * s_
                d.polygon([(p["x"] - cs, p["y"] - sn), (p["x"] + sn * .5, p["y"] - cs * .5),
                           (p["x"] + cs, p["y"] + sn), (p["x"] - sn * .5, p["y"] + cs * .5)], fill=p["c"])
        y = 70
        for t in state["toasts"]:
            w = img.size[0]
            x2 = w - 24
            x1 = x2 - 360
            d.rounded_rectangle((x1, y, x2, y + 58), radius=14, fill=hex2rgb(CARD_2) + (255,),
                                outline=hex2rgb(ACCENT_A) + (255,), width=2)
            ic = emoji_pil("🏆", 28)
            if ic is not None:
                layer.alpha_composite(ic, (int(x1 + 14), int(y + 15)))
            try:
                fb = ImageFont.truetype(FONT_BOLD, 11) if FONT_BOLD else ImageFont.load_default()
                ft = ImageFont.truetype(FONT_BOLD, 16) if FONT_BOLD else ImageFont.load_default()
            except Exception:
                fb = ft = ImageFont.load_default()
            d.text((x1 + 54, y + 17), "ACHIEVEMENT UNLOCKED", fill=ACCENT_A, font=fb, anchor="lm")
            d.text((x1 + 54, y + 39), t["text"].split(": ", 1)[-1], fill=TEXT, font=ft, anchor="lm")
            y += 68
        img.alpha_composite(layer)
        state["snap_photo"] = ImageTk.PhotoImage(img)
        fx_label.configure(image=state["snap_photo"])

    root.bind("<Configure>", lambda e: sync_fx())

    root.bind("<space>", lambda e: toggle_today())

    # first render
    newly_unlocked(data, today)  # seed unlocked silently on open
    persist()
    refresh_all(count_up=True, reveal=True)
    animate_fire()

    if args.celebrate:
        root.after(900, lambda: (burst_confetti(150), show_toast("Achievement unlocked: On Fire")))

    if args.screenshot_after:
        def finish():
            root.update()
            if args.quit_after:
                root.destroy()
        root.after(args.screenshot_after, finish)

    root.mainloop()
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=f"{APP_NAME} - premium habit tracker with streaks")
    ap.add_argument("--selftest", action="store_true", help="run headless logic tests and exit")
    ap.add_argument("--demo", action="store_true", help="open with fresh sample data without saving")
    ap.add_argument("--data", help="path to the JSON data file")
    ap.add_argument("--today", help="override today's date (YYYY-MM-DD), for demos")
    ap.add_argument("--no-anim", action="store_true", help="disable animations")
    ap.add_argument("--celebrate", action="store_true", help="play confetti shortly after launch (screenshots)")
    ap.add_argument("--confetti-still", action="store_true", help=argparse.SUPPRESS)
    ap.add_argument("--screenshot-after", type=int, default=0, help=argparse.SUPPRESS)
    ap.add_argument("--quit-after", action="store_true", help=argparse.SUPPRESS)
    ap.add_argument("--version", action="version", version=f"{APP_NAME} {APP_VERSION}")
    args = ap.parse_args()
    if args.selftest:
        return selftest()
    return run_gui(args)


if __name__ == "__main__":
    sys.exit(main())
