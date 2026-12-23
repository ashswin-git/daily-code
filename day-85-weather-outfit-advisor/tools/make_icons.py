#!/usr/bin/env python3
"""Generate the Weather & Outfit Advisor icons (sky-to-sunset rounded tile + sun & cloud)."""
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[1] / "icons"
S = 1024  # supersampled master


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def make_master():
    stops = [(0.0, (56, 132, 255)), (0.42, (124, 120, 255)), (0.72, (236, 112, 190)), (1.0, (255, 150, 80))]
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    grad = Image.new("RGBA", (S, S))
    px = grad.load()
    for y in range(S):
        for x in range(S):
            t = (x * 0.35 + y * 0.65) / S
            for i in range(len(stops) - 1):
                t0, c0 = stops[i]
                t1, c1 = stops[i + 1]
                if t0 <= t <= t1:
                    c = lerp(c0, c1, (t - t0) / (t1 - t0))
                    break
            else:
                c = stops[-1][1]
            px[x, y] = c + (255,)
    mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle((24, 24, S - 24, S - 24), radius=230, fill=255)
    img.paste(grad, (0, 0), mask)

    # soft glow behind sun
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse((250, 170, 690, 610), fill=(255, 236, 150, 150))
    glow = glow.filter(ImageFilter.GaussianBlur(60))
    img.alpha_composite(Image.composite(glow, Image.new("RGBA", (S, S)), mask))

    d = ImageDraw.Draw(img)
    cx, cy = 470, 390
    # sun rays
    for k in range(8):
        a = math.radians(k * 45 + 22.5)
        r0, r1 = 205, 285
        x0, y0 = cx + r0 * math.cos(a), cy + r0 * math.sin(a)
        x1, y1 = cx + r1 * math.cos(a), cy + r1 * math.sin(a)
        d.line((x0, y0, x1, y1), fill=(255, 226, 110, 255), width=46)
        d.ellipse((x1 - 23, y1 - 23, x1 + 23, y1 + 23), fill=(255, 226, 110, 255))
        d.ellipse((x0 - 23, y0 - 23, x0 + 23, y0 + 23), fill=(255, 226, 110, 255))
    # sun disc
    d.ellipse((cx - 160, cy - 160, cx + 160, cy + 160), fill=(255, 214, 64, 255))
    d.ellipse((cx - 128, cy - 128, cx + 128, cy + 128), fill=(255, 232, 110, 255))

    # cloud shadow
    sh = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    def cloud(dr, dx, dy, col):
        dr.ellipse((300 + dx, 520 + dy, 560 + dx, 780 + dy), fill=col)
        dr.ellipse((470 + dx, 430 + dy, 790 + dx, 750 + dy), fill=col)
        dr.ellipse((660 + dx, 540 + dy, 880 + dx, 770 + dy), fill=col)
        dr.rounded_rectangle((320 + dx, 640 + dy, 860 + dx, 790 + dy), radius=75, fill=col)
    cloud(sd, 0, 26, (60, 30, 120, 90))
    sh = sh.filter(ImageFilter.GaussianBlur(18))
    img.alpha_composite(sh)
    d = ImageDraw.Draw(img)
    cloud(d, 0, 0, (255, 255, 255, 255))
    # cloud underside tint
    tint = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    td = ImageDraw.Draw(tint)
    cloud(td, 0, 0, (214, 226, 255, 255))
    cm = Image.new("L", (S, S), 0)
    ImageDraw.Draw(cm).rectangle((0, 720, S, S), fill=255)
    tint.putalpha(Image.composite(tint.split()[3], Image.new("L", (S, S), 0), cm))
    img.alpha_composite(tint)

    # inner highlight border
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((24, 24, S - 24, S - 24), radius=230, outline=(255, 255, 255, 70), width=10)
    return img


def main():
    OUT.mkdir(exist_ok=True)
    master = make_master()
    for size in (16, 32, 48, 128):
        master.resize((size, size), Image.LANCZOS).save(OUT / f"icon{size}.png", optimize=True)
        print("wrote", OUT / f"icon{size}.png")


if __name__ == "__main__":
    main()
