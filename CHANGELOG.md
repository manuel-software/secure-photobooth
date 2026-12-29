# Changelog

## [1.2.5] - 2026-12-29

- The browser demo's camera comes from the published `@manuel-software/capture` 0.1.0 on npm instead of a vendored copy (`web/src/vendor/` is gone); the app itself is unchanged

## [1.2.4] - 2026-12-29

- `make up` works on a fresh clone again: uv.lock still named the project by its old working name, so `uv sync --frozen` in the image build stopped
- CI builds the app image, lint runs `uv lock --check` and refuses the old name, and `make test` / `make build` run with `--locked`

## [1.2.3] - 2026-12-28

- The app's pages use the shared design tokens: `public/tokens.css` is a copy of `@manuel-software/tokens` 0.2.0, linked before `app.css`, and `app.css` reads its colours, corners and font from the variables (status notices use the info and destructive tints)
- Each variable line in `app.css` follows the same declaration with the plain value, so Chrome 46 keeps the look; `make tokens` (`scripts/sync_tokens.py`) copies a new tokens release and rewrites those values, and a unit test checks they match
- The docs demo depends on `@manuel-software/tokens` ^0.2.0

## [1.2.2] - 2026-12-28

- Docs clips re-recorded with real photos: the fake camera and the sample photo come from pictures taken with the booth, and a new wide clip shows the live camera, stickers, a GIF and a full gallery
- `scripts/seed_gallery.py` fills a member's gallery for `make media`
- The fake-camera file is no longer committed (it is built by `make media`)

## [1.2.1] - 2026-12-28

- Editor stickers line up in two even columns, on phones too (the second column used to start wherever the first name ended)
- Film strip sticker: the frame marks sit beside the sprocket holes instead of on them
- GIFs keep the shades of the photo (a palette per snap, dithered) and show each snap for 0.4 s
- Docs: real pictures and GIFs from the booth on the tour and the home page; the browser demo's stickers line up the same way

## [1.2.0] - 2026-12-28

- Browser demo at /demo/: camera, sample photo or a picture from the device, the app's stickers, and a picture or three-snap GIF to save. The app's own compose.py and frames.py run in the page through Pyodide and Pillow; nothing is uploaded
- The docs home links to the demo

## [1.1.1] - 2026-12-23

- Docs site and link preview images read colours, fonts and radius from `@manuel-software/tokens` instead of copied values

## [1.1.1] - 2026-12-28

- Signup states the username and password rules under each field before you submit. After a failed try, the wrong field is marked and a line says which fields to fix and that the password has to be typed again

## [1.1.0] - 2026-12-23

- Six stickers instead of two (neon, confetti, film strip, instant photo), drawn by `scripts/draw_frames.py` and listed once in `app/frames.py`
- `scripts/photos.py`: real photos become the sample photo and a fake webcam feed for `make media`, with all metadata dropped
- `make media` records a landscape clip of the live camera, stickers and a GIF
- Wide screens keep the photo, stickers and buttons in view together

## [1.0.1] - 2026-12-23

- CI: the live Playwright job tests the https address and checks its certificate, instead of the deploy's page_url, which is http:// until GitHub issues a certificate

## [1.0.0] - 2026-12-22

- First public release as secure-photobooth: settings are `BOOTH_*`, the session cookie is `booth`, and the docs site lives at secure-photobooth.manuel.software

## [0.1.1] - 2026-12-22

- The sample photo is an invented person on a video call, drawn by `scripts/make-sample.py`, and the star sticker carries no text

## [0.1.0] - 2026-12-19

- Add the docs site: the docs pages become Fumadocs pages (`docs/*.mdx`), built by `make docs`, checked by Playwright in `web/` (pages, links, link previews, phone layout) and deployed by the Pages workflow
- Run the app's Playwright job on ubuntu-24.04: `ubuntu-latest` moved to 26.04, where Playwright has no Chromium

## [0.0.14] - 2026-10-29

- Update the README regarding module notes, the PHP mapping, and the end-to-end tests

## [0.0.13] - 2026-10-29

- Save GIF snaps the live camera only, and a sample or an upload is refused

## [0.0.12] - 2026-10-29

- A GIF save shows one notice, a scrolled gallery past its last page still gets cards, and `make e2e` runs next to `make up`

## [0.0.11] - 2026-10-28

- Each non-obvious branch in the server and page scripts has a one-line comment

## [0.0.10] - 2026-10-24

- Likes, comments, and deletes stay on the page, the gallery scrolls, pictures can be shared, and three snaps save one GIF
- A comment removes the empty line, share links open a new window, and GIF snaps are 1s apart

## [0.0.9] - 2026-10-24

- Every page has a header, a main, and a footer, comments stay text, and `make up` starts the app and Mailpit

## [0.0.8] - 2026-10-24

- The gallery shows five pictures a page, and a member can like once and comment, with mail when the author wants it
- A gallery page past the last one redirects to the last page

## [0.0.7] - 2026-10-24

- A member can save a server PNG with zero or more frames, upload a base image, and delete their own picture

## [0.0.6] - 2026-10-24

- A member can sign up, confirm, log in, reset a password, edit the profile, and log out
- A reset password is accepted only on the mailed link, and logout ends the session
- Signup and reset redirect after success, and login says why it failed
- A failed login redirects, so refresh does not send the password again
- An empty reset does not claim a mail was sent
- `make up` starts the app and Mailpit
- Build type-checks with basedpyright

## [0.0.5] - 2026-10-23

- Added the failing unit suite and the Playwright page objects
- Pinned the named runtime to Python 3.15.0

## [0.0.4] - 2026-10-23

- Added the product spec, the design index, and the test strategy
- Changed the e2e job to Node 24 and linked each tool's documentation

## [0.0.3] - 2026-10-23

- Wired lint, unit test, build, and e2e to ruff, unittest, compileall, and Playwright

## [0.0.2] - 2026-10-23

- Added the check, build, and deploy pipeline
- Added the accepted architecture decisions

## [0.0.1] - 2026-10-23

- Added the repo skeleton and the check commands
