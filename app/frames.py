"""The stickers the editor offers. Each one is public/frames/<key>.png, a 640x480
transparent PNG laid over the photo. The server only reads files named here, so
a form can't ask for any other path."""

import os

FRAMES: tuple[tuple[str, str], ...] = (
    ("d", "Neon"),
    ("e", "Confetti"),
    ("a", "Border"),
    ("b", "Star sticker"),
    ("c", "Film strip"),
    ("f", "Polaroid"),
)

FRAME_KEYS = frozenset(key for key, _ in FRAMES)


def frame_bytes(names: list[str]) -> list[bytes]:
    """The PNG bytes of each named sticker, in order. Unknown names are skipped."""
    folder = os.path.join(os.path.dirname(__file__), "..", "public", "frames")
    chosen: list[bytes] = []

    for name in names:
        if name not in FRAME_KEYS:
            continue

        # "rb" reads bytes. "r" would decode text and break the PNG.
        # https://docs.python.org/3/library/functions.html#open
        with open(os.path.join(folder, name + ".png"), "rb") as handle:
            chosen.append(handle.read())

    return chosen
