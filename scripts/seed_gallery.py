"""Put finished pictures in a member's gallery, for `make media` only.

    python3 scripts/seed_gallery.py USERNAME PICTURE [PICTURE ...]

Writes straight to the e2e database (the same DATABASE_PATH as e2e/serve.py),
oldest first, so the gallery and "Your pictures" are not empty when the clip
starts. The files go in as they are: PNG or GIF bytes, as the server stores them.
"""

import os
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
os.environ.setdefault("DATABASE_PATH", str(ROOT / "data" / "e2e.sqlite3"))
sys.path.insert(0, str(ROOT))

from app.store import connect, find_user, insert_picture


def main(username: str, pictures: list[str]) -> None:
    conn = connect()
    user = find_user(conn, username)
    if user is None:
        sys.exit(f"no member named {username}")
    now = time.time() - len(pictures)
    for i, picture in enumerate(pictures):
        insert_picture(conn, user["id"], Path(picture).read_bytes(), now + i)
    conn.commit()
    print(len(pictures), "pictures for", username)


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2:])
