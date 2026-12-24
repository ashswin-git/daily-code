#!/usr/bin/env python3
"""Generate WordSpark launcher icons, adaptive icons, splash screens and web icons.

Requires Python 3 + Pillow.  Usage (from the project folder):
    python3 tools/make_assets.py
"""
import math
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "android-res")
SS = 4  # supersampling factor

INDIGO = (11, 13, 31)
VIOLET = (124, 58, 237)
DEEP_VIOLET = (67, 32, 160)
GOLD = (245, 158, 11)
LIGHT_GOLD = (253, 211, 110)


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def gradient(size, stops, angle_deg=135):
    """Diagonal multi-stop gradient."""
    w, h = size
    small = Image.new("RGB", (160, 160))
    px = small.load()
    ang = math.radians(angle_deg)
    dx, dy = math.cos(ang), math.sin(ang)
    vals = []
    for y in range(160):
        for x in range(160):
            vals.append((x / 159) * dx + (y / 159) * dy)
    lo, hi = min(vals), max(vals)
    k = 0
    for y in range(160):
        for x in range(160):
            t = (vals[k] - lo) / (hi - lo)
            k += 1
            seg = t * (len(stops) - 1)
            i = min(int(seg), len(stops) - 2)
            px[x, y] = lerp(stops[i], stops[i + 1], seg - i)
    return small.resize((w, h), Image.BICUBIC).convert("RGBA")


def sparkle(draw, cx, cy, r, fill, waist=0.28):
    pts = []
    for i in range(8):
        a = -math.pi / 2 + i * math.pi / 4
        rr = r if i % 2 == 0 else r * waist
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    draw.polygon(pts, fill=fill)


def glyph(size, scale=1.0):
    """Open book with a golden spark rising from its pages, on transparent bg."""
    S = size * SS
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    c = S / 2

    def P(x, y):
        # coordinates in a 0..100 box scaled around centre
        return (c + (x - 50) * S / 100 * scale, c + (y - 50) * S / 100 * scale)

    def poly(points, fill):
        d.polygon([P(x, y) for x, y in points], fill=fill)

    white = (255, 255, 255, 255)
    shade = (226, 222, 255, 255)
    line = (124, 58, 237, 170)

    # soft glow behind the book
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([P(18, 40), P(82, 92)], fill=(255, 255, 255, 70))
    glow = glow.filter(ImageFilter.GaussianBlur(S * 0.03))
    img.alpha_composite(glow)

    # back cover (slightly larger, gold tint)
    poly([(14, 50), (50, 60), (86, 50), (86, 80), (50, 90), (14, 80)], (251, 191, 36, 255))
    # left page
    poly([(17, 47), (48.5, 56), (48.5, 84), (17, 75)], white)
    # right page
    poly([(83, 47), (51.5, 56), (51.5, 84), (83, 75)], shade)
    # spine shadow
    poly([(48.5, 56), (51.5, 56), (51.5, 86), (50, 86.6), (48.5, 86)], (167, 139, 250, 255))

    # text lines on pages
    lw = max(2, int(S * 0.011 * scale))
    for i, yy in enumerate((58, 64, 70)):
        x_end = 42 - i * 1.5
        d.line([P(23, yy - 1.6), P(x_end, yy + 3.4)], fill=line, width=lw)
        d.line([P(58 + i * 1.5, yy + 3.4), P(77, yy - 1.6)], fill=line, width=lw)

    # golden spark above the book
    sx, sy = P(50, 27)
    sparkle(d, sx, sy, S * 0.19 * scale, (253, 224, 71, 255))
    sparkle(d, sx, sy, S * 0.10 * scale, (255, 251, 235, 255))
    # small side sparkles
    x2, y2 = P(72, 20)
    sparkle(d, x2, y2, S * 0.06 * scale, (255, 255, 255, 235))
    x3, y3 = P(29, 24)
    sparkle(d, x3, y3, S * 0.045 * scale, (255, 255, 255, 210))
    return img.resize((size, size), Image.LANCZOS)


def rounded_mask(size, radius_ratio, circle=False):
    S = size * SS
    m = Image.new("L", (S, S), 0)
    d = ImageDraw.Draw(m)
    if circle:
        d.ellipse([0, 0, S - 1, S - 1], fill=255)
    else:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * radius_ratio), fill=255)
    return m.resize((size, size), Image.LANCZOS)


def icon(size, circle=False, glyph_scale=0.92):
    bg = gradient((size, size), [DEEP_VIOLET, VIOLET, (168, 85, 247), (217, 119, 6), GOLD], 135)
    # highlight glow top-left
    g = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(g)
    gd.ellipse([-size * 0.3, -size * 0.35, size * 0.7, size * 0.55], fill=(255, 255, 255, 40))
    bg.alpha_composite(g.filter(ImageFilter.GaussianBlur(size * 0.08)))
    bg.alpha_composite(glyph(size, glyph_scale))
    bg.putalpha(rounded_mask(size, 0.22, circle))
    return bg


def foreground(size):
    # adaptive icon foreground: 108dp canvas, safe zone is the middle 66dp
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    img.alpha_composite(glyph(size, 0.62))
    return img


def font(paths, size):
    for p in paths:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                pass
    return ImageFont.load_default()


SERIF = ["/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"]
SANS = ["/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]


def splash(w, h):
    img = gradient((w, h), [(11, 13, 31), (30, 20, 70), (11, 13, 31)], 120)
    # glows
    g = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    gd = ImageDraw.Draw(g)
    gd.ellipse([w * 0.05, h * 0.08, w * 0.75, h * 0.55], fill=(124, 58, 237, 110))
    gd.ellipse([w * 0.35, h * 0.45, w * 1.05, h * 0.95], fill=(245, 158, 11, 60))
    img.alpha_composite(g.filter(ImageFilter.GaussianBlur(min(w, h) * 0.12)))
    base = min(w, h)
    isz = int(base * 0.34)
    ic = icon(isz)
    ix, iy = (w - isz) // 2, int(h * 0.5 - isz * 0.78)
    # drop shadow
    sh = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    sh.paste((0, 0, 0, 120), (ix, iy + int(isz * 0.06)), ic.split()[3])
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(isz * 0.08)))
    img.alpha_composite(ic, (ix, iy))
    d = ImageDraw.Draw(img)
    f1 = font(SERIF, int(base * 0.085))
    f2 = font(SANS, int(base * 0.034))
    t1 = "WordSpark"
    b = d.textbbox((0, 0), t1, font=f1)
    y1 = iy + isz + int(base * 0.06)
    d.text(((w - (b[2] - b[0])) / 2 - b[0], y1), t1, font=f1, fill=(255, 255, 255, 255))
    t2 = "One word a day. A sharper you."
    b2 = d.textbbox((0, 0), t2, font=f2)
    d.text(((w - (b2[2] - b2[0])) / 2 - b2[0], y1 + int(base * 0.12)), t2, font=f2, fill=(253, 211, 110, 255))
    return img.convert("RGB")


def save(img, *parts):
    p = os.path.join(*parts)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    img.save(p, optimize=True)


DENS = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
for name, k in DENS.items():
    folder = os.path.join(RES, f"mipmap-{name}")
    save(icon(int(48 * k)), folder, "ic_launcher.png")
    save(icon(int(48 * k), circle=True), folder, "ic_launcher_round.png")
    save(foreground(int(108 * k)), folder, "ic_launcher_foreground.png")

xml_adaptive = """<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_bg" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
"""
for f in ("ic_launcher.xml", "ic_launcher_round.xml"):
    p = os.path.join(RES, "mipmap-anydpi-v26", f)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "w").write(xml_adaptive)

bg_xml = """<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <gradient android:angle="315" android:startColor="#4320A0" android:centerColor="#7C3AED" android:endColor="#F59E0B" android:type="linear" />
</shape>
"""
p = os.path.join(RES, "drawable", "ic_launcher_bg.xml")
os.makedirs(os.path.dirname(p), exist_ok=True)
open(p, "w").write(bg_xml)

save(splash(1080, 1920), RES, "splash-port.png")
save(splash(1920, 1080), RES, "splash-land.png")
save(icon(1024), ROOT, "resources", "icon.png")
save(icon(192), ROOT, "www", "icons", "icon-192.png")
save(icon(512), ROOT, "www", "icons", "icon-512.png")
print("assets generated")
