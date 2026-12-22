// `make media` records the docs screenshots and clips from the real app.
// It reuses the e2e server (serve.py) and writes into docs/assets/media/.
const base = require('./playwright.config');

module.exports = {
  ...base,
  testMatch: 'media.capture.js',
  timeout: 120000,
};
