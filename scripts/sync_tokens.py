"""Copy the design tokens into public/tokens.css and refresh app.css fallbacks.

The pages link /tokens.css before /app.css, and app.css reads colours, radii
and the font from its variables. Chrome 46 has no CSS variables, so each
var() declaration in app.css follows the same declaration with the plain
value; this script rewrites those plain values from the tokens, so the two
lines never drift apart.

Source: @manuel-software/tokens, installed by `cd web && npm ci` (web/package.json).
Run it after a tokens upgrade: `make tokens`, or
`python3 scripts/sync_tokens.py [path/to/tokens.css]`. `--check` changes
nothing and fails when public/ is out of date.
https://www.npmjs.com/package/@manuel-software/tokens
"""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "web" / "node_modules" / "@manuel-software" / "tokens" / "dist" / "tokens.css"
TOKENS = ROOT / "public" / "tokens.css"
APP = ROOT / "public" / "app.css"

PAIR = re.compile(r"^([ \t]*)([a-z-]+): ([^;\n]+);\n\1\2: ([^;\n]*var\(--[^;\n]+);$", re.MULTILINE)
VAR = re.compile(r"var\((--[a-z0-9-]+)\)")


def variables(tokens_css: str) -> dict[str, str]:
    """The light values: the first :root block of tokens.css."""
    found = re.search(r":root\s*\{([^}]*)\}", tokens_css)
    body = found.group(1) if found else ""
    return {name: value.strip() for name, value in re.findall(r"(--[a-z0-9-]+):\s*([^;]+);", body)}


def resolve(value: str, names: dict[str, str]) -> str:
    def one(found: re.Match[str]) -> str:
        name = found.group(1)
        if name not in names:
            raise SystemExit(f"app.css uses {name}, which tokens.css does not define")
        return resolve(names[name], names)

    return VAR.sub(one, value)


def fallbacks(app_css: str, tokens_css: str) -> str:
    """app.css with every plain value before a var() line set from the tokens."""
    names = variables(tokens_css)

    def fix(found: re.Match[str]) -> str:
        indent, prop, _, with_vars = found.groups()
        plain = resolve(with_vars, names)
        return f"{indent}{prop}: {plain};\n{indent}{prop}: {with_vars};"

    return PAIR.sub(fix, app_css)


def main() -> None:
    args = [a for a in sys.argv[1:] if a != "--check"]
    check = "--check" in sys.argv[1:]
    tokens_css = (Path(args[0]) if args else SOURCE if SOURCE.exists() else TOKENS).read_text()
    app_css = APP.read_text()
    new_app = fallbacks(app_css, tokens_css)
    stale = [p.name for p, old, new in ((TOKENS, TOKENS.read_text() if TOKENS.exists() else "", tokens_css), (APP, app_css, new_app)) if old != new]
    if check:
        if stale:
            raise SystemExit("out of date: " + ", ".join(stale) + " (run make tokens)")
        return
    TOKENS.write_text(tokens_css)
    APP.write_text(new_app)
    print("updated: " + (", ".join(stale) or "nothing"))


if __name__ == "__main__":
    main()
