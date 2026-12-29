# Targets: all, clean, fclean, re, and .PHONY, plus the check and docs targets.
# clean stops this project. fclean also deletes its database volume.
# It does not prune every container on the machine.

DOCKER ?= docker

.PHONY: all up down logs db clean fclean re release-version tokens lint test build e2e e2e-stop docs docs-serve docs-e2e media deploy-production

# https://docs.docker.com/compose/intro/compose-application-model/
# --build rebuilds the image. Without it, compose keeps the previous image
# and the browser keeps showing the old pages.
# -d gives the terminal back. Follow output with `make logs`.
all: up

up:
	$(DOCKER) compose up --build -d

down:
	$(DOCKER) compose down

logs:
	$(DOCKER) compose logs -f --tail=200

# docker compose exec runs Python inside the app container.
# The file is /data/booth.sqlite3 on the named volume. Rebuilding the image
# does not delete that volume, which is why users survive `make up`.
# `make fclean` deletes the volume. The printed value is the hash, not the password.
# https://docs.docker.com/reference/cli/docker/compose/exec/
db:
	@$(DOCKER) compose exec app python -c 'import os,sqlite3; c=sqlite3.connect(os.environ["DATABASE_PATH"]); c.row_factory=sqlite3.Row; \
[print(r["username"], "|", r["password"]) for r in c.execute("select username, password from users")]'

clean: down

fclean:
	$(DOCKER) compose down -v --rmi local

re: down up

# https://keepachangelog.com/en/1.1.0/
release-version:
	sh scripts/check-release.sh

# public/tokens.css is a copy of @manuel-software/tokens (web/package.json),
# and app.css repeats each token value before its var() line for Chrome 46.
# Run after a tokens upgrade, then commit public/.
tokens:
	cd web && npm ci
	python3 scripts/sync_tokens.py

# https://docs.astral.sh/ruff/
# The second line fails on CSS that Firefox 41 and Chrome 46 do not support.
# https://caniuse.com/css-grid https://caniuse.com/flexbox-gap https://caniuse.com/mdn-css_properties_aspect-ratio
lint:
	uvx ruff check .
	# uv.lock must match pyproject.toml, or the image build (uv sync --frozen) stops.
	uv lock --check
	# The project's old working name must not come back in a public repo.
	@! git grep -n -i 'cam[a]gru' || { echo "old project name found" >&2; exit 1; }
	@! grep -nE '^[[:space:]]*(display:[[:space:]]*grid|(row-|column-)?gap:|aspect-ratio:|inset:)' public/*.css || { echo "CSS newer than Firefox 41 / Chrome 46" >&2; exit 1; }

# https://docs.astral.sh/uv/
# https://docs.python.org/3.15/library/unittest.html
test:
	PYTHONPATH=. uv run --locked --python 3.15.0 python -m unittest discover -s tests

# https://docs.python.org/3.15/library/compileall.html
# https://docs.basedpyright.com/latest/
build:
	uv run --locked --python 3.15.0 python -m compileall -q .
	uv run --locked --python 3.15.0 --with basedpyright basedpyright

# https://playwright.dev/docs/intro
e2e:
	cd e2e && npm ci && npx playwright install --with-deps chromium && npm run e2e

# Records the docs clips and screenshots (docs/assets/media/) from the real app,
# with the same server and browser as `make e2e`. Needs ffmpeg for the MP4s.
# With photos in e2e/fixtures/photos/ (`python3 scripts/photos.py add PHOTO...`)
# the fake camera plays them; a clip that saved a .start file is trimmed to it.
media:
	mkdir -p e2e/.camera
	if ls e2e/fixtures/photos/*.jpg >/dev/null 2>&1; then python3 scripts/photos.py camera e2e/.camera/camera.y4m; fi
	cd e2e && npm ci && npx playwright test -c media.config.js
	cd docs/assets/media && for f in signup editor gallery booth; do \
		[ -f $$f.webm ] || continue; ss=$$(cat $$f.start 2>/dev/null || echo 0); \
		ffmpeg -loglevel error -y -ss $$ss -i $$f.webm -c:v libx264 -pix_fmt yuv420p -crf 28 -movflags +faststart -an $$f.mp4 && rm $$f.webm && \
		ffmpeg -loglevel error -y -sseof -0.5 -i $$f.mp4 -frames:v 1 -q:v 4 $$f.jpg; done

# The docs site (Fumadocs, docs/*.mdx) in site/, and its Playwright suite.
docs:
	cd web && npm ci && npm run build
	cd website && npm ci && npm run build
	rm -rf site && cp -r website/out site

docs-serve:
	cd website && npm ci && npm run dev

docs-e2e: docs
	cd web && npm ci && npx playwright test

e2e-stop:
	-pkill -f e2e/serve.py || true

deploy-production:
	@echo "production deploy is not configured" >&2
	@exit 1
