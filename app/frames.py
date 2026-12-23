"""The stickers the editor offers. Each one is public/frames/<key>.png, a 640x480
transparent PNG laid over the photo. The server only reads files named here, so
a form can't ask for any other path."""

FRAMES: tuple[tuple[str, str], ...] = (
    ("d", "Neon"),
    ("e", "Confetti"),
    ("a", "Border"),
    ("b", "Star sticker"),
    ("c", "Film strip"),
    ("f", "Polaroid"),
)

FRAME_KEYS = frozenset(key for key, _ in FRAMES)
