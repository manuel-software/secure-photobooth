import os
import re
import unittest

from app.server import STATIC

PUBLIC = os.path.join(os.path.dirname(__file__), "..", "public")


def read(name: str) -> str:
    with open(os.path.join(PUBLIC, name), encoding="utf-8") as handle:
        return handle.read()


def light_tokens() -> dict[str, str]:
    found = re.search(r":root\s*\{([^}]*)\}", read("tokens.css"))
    assert found is not None
    pairs: list[tuple[str, str]] = re.findall(r"(--[a-z0-9-]+):\s*([^;]+);", found.group(1))
    return {name: value.strip() for name, value in pairs}


class TokensTest(unittest.TestCase):
    def test_tokens_css_is_served_before_app_css(self) -> None:
        self.assertIn("/tokens.css", STATIC)
        shell = read("shell.html")
        self.assertLess(shell.index('href="/tokens.css"'), shell.index('href="/app.css"'))

    def test_app_css_only_uses_defined_tokens(self) -> None:
        names = light_tokens()
        used: set[str] = set(re.findall(r"var\((--[a-z0-9-]+)\)", read("app.css")))
        self.assertTrue(used)
        self.assertEqual(used - set(names), set())

    def test_every_var_line_follows_its_plain_value(self) -> None:
        # Chrome 46 has no CSS variables: it keeps the plain line before each var() line.
        names = light_tokens()
        lines = read("app.css").split("\n")
        for i, line in enumerate(lines):
            if "var(--" not in line:
                continue
            prop, value = line.strip().rstrip(";").split(": ", 1)
            plain = re.sub(r"var\((--[a-z0-9-]+)\)", lambda m: names[m.group(1)], value)
            self.assertEqual(lines[i - 1].strip(), f"{prop}: {plain};", f"app.css line {i + 1}")


if __name__ == "__main__":
    unittest.main()
