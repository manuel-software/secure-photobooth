import os
import unittest

from PIL import Image

from app.frames import FRAMES
from app.server import STATIC, _frame_bytes

FOLDER = os.path.join(os.path.dirname(__file__), "..", "public", "frames")


class FramesTest(unittest.TestCase):
    def test_every_sticker_is_a_640x480_transparent_png_and_served(self) -> None:
        for key, _ in FRAMES:
            with Image.open(os.path.join(FOLDER, key + ".png")) as im:
                self.assertEqual((im.size, im.mode), ((640, 480), "RGBA"), key)
            self.assertIn(f"/frames/{key}.png", STATIC)

    def test_only_listed_stickers_are_read(self) -> None:
        self.assertEqual(len(_frame_bytes(["a", "f", "../base", "z", "a/../b"])), 2)


if __name__ == "__main__":
    unittest.main()
