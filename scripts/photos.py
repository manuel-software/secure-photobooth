"""Real photos for the docs, the sample photo and the fake camera.

    python3 scripts/photos.py add PHOTO [PHOTO ...]
        Copies each photo into e2e/fixtures/photos/ as a clean 640x480 JPEG:
        turned upright, cropped to 4:3, and rebuilt from its pixels, so no
        EXIF, GPS position, camera model or other metadata comes along. The
        first one also becomes public/base.png, the "Use sample photo" picture.

    python3 scripts/photos.py camera OUT.y4m
        Turns those photos into a short video for Chrome's fake camera
        (--use-file-for-fake-video-capture), about a second per photo with a
        slow zoom, so `make media` films the live camera with real faces and a
        GIF of three snaps gets three different shots.

https://pillow.readthedocs.io/en/stable/reference/ImageOps.html#PIL.ImageOps.exif_transpose
"""

import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
PHOTOS = ROOT / "e2e" / "fixtures" / "photos"
W, H = 640, 480
FPS = 10


def clean(src: Path) -> Image.Image:
    with Image.open(src) as im:
        upright = ImageOps.exif_transpose(im).convert("RGB")
        fitted = ImageOps.fit(upright, (W, H), Image.Resampling.LANCZOS)
    # A fresh image holds pixels only: no info dict, no EXIF, no ICC, no XMP.
    out = Image.new("RGB", (W, H))
    out.paste(fitted)
    return out


def add(sources: list[str]) -> None:
    PHOTOS.mkdir(parents=True, exist_ok=True)
    start = len(list(PHOTOS.glob("*.jpg")))
    for i, src in enumerate(sources):
        im = clean(Path(src))
        dest = PHOTOS / f"{start + i + 1:02d}.jpg"
        im.save(dest, "JPEG", quality=88)
        print(dest)
        if start + i == 0:
            im.save(ROOT / "public" / "base.png", "PNG")
            print(ROOT / "public" / "base.png")


def camera(out: str) -> None:
    photos = sorted(PHOTOS.glob("*.jpg"))
    if not photos:
        sys.exit("no photos in e2e/fixtures/photos: run `photos.py add` first")
    with open(out, "wb") as f:
        f.write(f"YUV4MPEG2 W{W} H{H} F{FPS}:1 Ip A1:1 C420jpeg\n".encode())
        for p in photos:
            base = Image.open(p).convert("RGB")
            for n in range(FPS + 2):
                # Slow zoom: crop a little more each frame and scale back up.
                z = 1 + 0.004 * n
                cw, ch = W / z, H / z
                box = ((W - cw) / 2, (H - ch) / 2, (W + cw) / 2, (H + ch) / 2)
                frame = base.resize((W, H), Image.Resampling.BILINEAR, box=box)
                y, cb, cr = frame.convert("YCbCr").split()
                f.write(b"FRAME\n")
                f.write(y.tobytes())
                f.write(cb.resize((W // 2, H // 2)).tobytes())
                f.write(cr.resize((W // 2, H // 2)).tobytes())
    print(out, len(photos), "photos")


if __name__ == "__main__":
    if len(sys.argv) >= 3 and sys.argv[1] == "add":
        add(sys.argv[2:])
    elif len(sys.argv) == 3 and sys.argv[1] == "camera":
        camera(sys.argv[2])
    else:
        sys.exit(__doc__)
