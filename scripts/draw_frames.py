"""Draw the sticker overlays c..f into public/frames/ (640x480, transparent).

Original artwork made with Pillow, so the repo owns it outright. Run it again
after a change: `python3 scripts/draw_frames.py`.
https://pillow.readthedocs.io/en/stable/reference/ImageDraw.html
"""

import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 640, 480
OUT = Path(__file__).resolve().parent.parent / "public" / "frames"


def font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for name in ("DejaVuSans-Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "Arial Bold.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def film() -> Image.Image:
    """Black film edges with sprocket holes and an orange frame number."""
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    band = 44
    for x0 in (0, W - band):
        d.rectangle([x0, 0, x0 + band - 1, H], fill=(14, 14, 16, 240))
        for y in range(10, H, 34):
            d.rounded_rectangle([x0 + 12, y, x0 + band - 12, y + 18], radius=4, fill=(0, 0, 0, 0))
    # The edge marks sit on the picture, beside the bands, so no sprocket hole hides them.
    f = font(14)
    d.text((band + 8, 8), "\u25b6 12", font=f, fill=(255, 150, 40, 255))
    d.text((W - band - 8, H - 24), "24A", font=f, fill=(255, 150, 40, 255), anchor="ra")
    return im


def neon() -> Image.Image:
    """A pink and cyan glowing double outline, with a little lightning bolt."""
    lines = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lines)
    d.rounded_rectangle([18, 18, W - 19, H - 19], radius=26, outline=(255, 64, 160, 255), width=6)
    d.rounded_rectangle([34, 34, W - 35, H - 35], radius=18, outline=(64, 220, 255, 255), width=4)
    bolt = [(W - 92, 44), (W - 120, 98), (W - 100, 98), (W - 122, 150), (W - 74, 86), (W - 96, 86)]
    d.polygon(bolt, fill=(255, 230, 60, 255))
    glow = lines.filter(ImageFilter.GaussianBlur(9))
    out = Image.alpha_composite(glow, glow)
    return Image.alpha_composite(out, lines)


def confetti() -> Image.Image:
    """Confetti along the top and the sides, clear in the middle where the face is."""
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    rng = random.Random(7)
    colors = [(255, 82, 82), (255, 196, 0), (64, 200, 120), (60, 140, 255), (200, 90, 255), (255, 120, 200)]
    placed = 0
    while placed < 150:
        x, y = rng.uniform(0, W), rng.uniform(0, H)
        # Keep an oval in the middle clear.
        if ((x - W / 2) / (W * 0.34)) ** 2 + ((y - H * 0.55) / (H * 0.42)) ** 2 < 1:
            continue
        c = rng.choice(colors) + (255,)
        s = rng.uniform(5, 11)
        a = rng.uniform(0, math.pi)
        if rng.random() < 0.35:
            d.ellipse([x - s / 2, y - s / 2, x + s / 2, y + s / 2], fill=c)
        else:
            dx, dy = math.cos(a) * s, math.sin(a) * s
            px, py = -math.sin(a) * s * 0.35, math.cos(a) * s * 0.35
            d.polygon([(x - dx - px, y - dy - py), (x + dx - px, y + dy - py), (x + dx + px, y + dy + py), (x - dx + px, y - dy + py)], fill=c)
        placed += 1
    return im


def polaroid() -> Image.Image:
    """An instant-photo border: thin sides, a wide bottom with a handwritten-ish caption."""
    im = Image.new("RGBA", (W, H), (250, 248, 242, 255))
    d = ImageDraw.Draw(im)
    d.rectangle([22, 22, W - 23, H - 92], fill=(0, 0, 0, 0))
    d.text((40, H - 70), "good times \u2665", font=font(30), fill=(40, 40, 60, 255))
    return im


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for key, draw in (("c", film), ("d", neon), ("e", confetti), ("f", polaroid)):
        draw().save(OUT / f"{key}.png")
        print(OUT / f"{key}.png")


if __name__ == "__main__":
    main()
