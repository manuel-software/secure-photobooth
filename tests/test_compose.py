import os
import unittest

from app.compose import composite, open_base, save_gif

PNG = b"\x89PNG\r\n\x1a\nbase"
FRAME_A = b"\x89PNG\r\n\x1a\nframe-a"
FRAME_B = b"\x89PNG\r\n\x1a\nframe-b"


class ComposeTest(unittest.TestCase):
    def test_a_real_photo_and_a_sticker_are_a_new_png(self) -> None:
        root = os.path.join(os.path.dirname(__file__), "..", "public")

        with open(os.path.join(root, "base.png"), "rb") as handle:
            photo = handle.read()

        with open(os.path.join(root, "frames", "a.png"), "rb") as handle:
            border = handle.read()

        plain = composite(photo, [])
        saved = composite(photo, [border])

        self.assertEqual(open_base(saved).format, "PNG")
        self.assertNotEqual(saved, photo)
        self.assertNotEqual(saved, plain)

    def test_fake_bytes_only_check_that_the_counts_differ(self) -> None:
        zero = composite(PNG, [])
        one = composite(PNG, [FRAME_A])
        two = composite(PNG, [FRAME_A, FRAME_B])

        self.assertTrue(zero.startswith(b"\x89PNG"))
        self.assertNotEqual(zero, PNG)
        self.assertNotEqual(one, zero)
        self.assertNotEqual(two, one)

    def test_non_image_raises_and_stores_nothing(self) -> None:
        with self.assertRaises(ValueError):
            open_base(b"not-an-image")

    def test_three_snaps_are_one_gif(self) -> None:
        root = os.path.join(os.path.dirname(__file__), "..", "public")

        with open(os.path.join(root, "base.png"), "rb") as handle:
            photo = handle.read()

        payload = save_gif([photo, photo, photo])

        self.assertTrue(payload.startswith(b"GIF8"))

    def test_a_gif_keeps_the_shades_of_a_photo(self) -> None:
        import io

        from PIL import Image

        # Smooth ramps, like a wall in soft light. Three different ones, because
        # Pillow folds identical frames into one.
        snaps: list[bytes] = []

        for shift in (0, 40, 80):
            row = bytes(min(255, x * 255 // 639 + shift) for x in range(640))
            ramp = Image.frombytes("L", (640, 480), row * 480).convert("RGB")
            buffer = io.BytesIO()
            ramp.save(buffer, format="PNG")
            snaps.append(buffer.getvalue())

        gif = Image.open(io.BytesIO(save_gif(snaps)))

        self.assertEqual(getattr(gif, "n_frames", 1), 3)
        self.assertEqual(gif.info["duration"], 400)
        # Dithered, the ramp keeps well over the 16 bands a flat palette leaves.
        self.assertGreater(len(gif.convert("L").getcolors(256) or []), 100)

    def test_a_bad_snap_is_refused(self) -> None:
        with self.assertRaises(ValueError):
            save_gif([b"not-an-image", b"not-an-image", b"not-an-image"])
