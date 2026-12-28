// `make media` records the docs screenshots and clips from the real app.
// It reuses the e2e server (serve.py) and writes into docs/assets/media/.
// When e2e/fixtures/photos/ has photos, `make media` turns them into
// e2e/.camera/camera.y4m and the fake camera plays them (scripts/photos.py).
const fs = require('fs');
const path = require('path');
const base = require('./playwright.config');

const camera = path.join(__dirname, '.camera', 'camera.y4m');
const args = [...base.use.launchOptions.args];
if (fs.existsSync(camera)) args.push(`--use-file-for-fake-video-capture=${camera}`);

module.exports = {
  ...base,
  testMatch: 'media.capture.js',
  timeout: 120000,
  use: { ...base.use, launchOptions: { ...base.use.launchOptions, args } },
};
