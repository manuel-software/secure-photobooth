// Records the docs media: phone clips of signup, the editor and the gallery,
// plus desktop screenshots. Not part of `make e2e`; run it with `make media`.
const fs = require('fs');
const { execFileSync } = require('child_process');
const path = require('path');
const { test, expect } = require('@playwright/test');

const { AccountsPage } = require('./pages/accounts.page');
const { testId } = require('./selectors');

const OUT = path.join(__dirname, '..', 'docs', 'assets', 'media');
const RAW = path.join(__dirname, 'test-results', 'media');
const PHONE = { width: 390, height: 844 };
// Landscape, the shape of the reel on manuel.software.
const WIDE = { width: 1280, height: 792 };

test.describe.configure({ mode: 'serial' });

/** Each clip gets its own context, so each gets its own video file. */
async function clip(browser, name, viewport, body) {
  const context = await browser.newContext({
    baseURL: 'http://127.0.0.1:8765',
    permissions: ['camera'],
    viewport,
    deviceScaleFactor: 2,
    recordVideo: { dir: path.join(RAW, name), size: viewport },
  });
  const page = await context.newPage();
  const opened = Date.now();
  // body may return the moment the interesting part starts; `make media`
  // trims the clip to it (for example, after signing in).
  const start = await body(page);
  if (start) fs.writeFileSync(path.join(OUT, name + '.start'), ((start - opened) / 1000).toFixed(2));
  await page.waitForTimeout(800);
  const video = page.video();
  await context.close();
  fs.copyFileSync(await video.path(), path.join(OUT, name + '.webm'));
}

const pause = (page, ms = 600) => page.waitForTimeout(ms);

async function signIn(page) {
  const accounts = new AccountsPage(page);
  await accounts.openLogin();
  await accounts.login('sam', 'Password1');
  await accounts.expectLoggedIn('sam');
}

test.beforeAll(() => fs.mkdirSync(OUT, { recursive: true }));

test('signup, mail confirmation and login', async ({ browser, request }) => {
  await request.post('/e2e/reset');
  await clip(browser, 'signup', PHONE, async (page) => {
    const accounts = new AccountsPage(page);
    await accounts.openSignup();
    await pause(page);
    await page.getByLabel('Username').pressSequentially('sam', { delay: 60 });
    await page.getByLabel('Email').pressSequentially('sam@example.com', { delay: 40 });
    await page.getByLabel('Password').pressSequentially('Password1', { delay: 60 });
    await pause(page);
    await page.getByRole('button', { name: /sign up/i }).click();
    await pause(page, 1200);
    await accounts.openLinkFromMail(request, 'sam@example.com', '/confirm/');
    await pause(page, 1000);
    await accounts.login('sam', 'Password1');
    await accounts.expectLoggedIn('sam');
    await pause(page, 1000);
  });
});

test('the editor composes stickers on the server', async ({ browser }) => {
  await clip(browser, 'editor', PHONE, async (page) => {
    await signIn(page);
    await page.goto('/editor');
    await pause(page, 900);
    await page.locator(testId('editor-use-sample')).click();
    await pause(page);
    await page.locator(testId('editor-frame-a')).click();
    await pause(page, 400);
    await page.locator(testId('editor-frame-b')).click();
    await pause(page, 900);
    await page.locator(testId('editor-save')).click();
    await expect(page.locator(testId('editor-thumb'))).toHaveCount(1);
    await page.locator(testId('editor-thumb')).first().scrollIntoViewIfNeeded();
    await pause(page, 1500);
  });
});

test('the gallery: like and comment', async ({ browser }) => {
  await clip(browser, 'gallery', PHONE, async (page) => {
    await signIn(page);
    await page.goto('/');
    await pause(page, 900);
    await page.locator(testId('gallery-like')).first().click();
    await pause(page, 700);
    await page.locator(testId('gallery-comment-body')).first().scrollIntoViewIfNeeded();
    await page.locator(testId('gallery-comment-body')).first().pressSequentially('Nice star!', { delay: 70 });
    await page.locator(testId('gallery-comment-submit')).first().click();
    await expect(page.locator(testId('gallery-comment')).filter({ hasText: 'Nice star!' })).toHaveCount(1);
    await pause(page, 1500);
  });
});

// Pictures taken with the app, so the editor's "Your pictures" and the gallery
// are full when the clip starts.
const BOOTH = path.join(__dirname, '..', 'docs', 'assets', 'booth');
const SEED = ['border.gif', 'polaroid.png', 'confetti.gif', 'neon.png'].map((f) => path.join(BOOTH, f));

test('the live camera: stickers and a GIF of three snaps', async ({ browser }) => {
  execFileSync('python3', [path.join(__dirname, '..', 'scripts', 'seed_gallery.py'), 'sam', ...SEED], { stdio: 'inherit' });
  await clip(browser, 'booth', WIDE, async (page) => {
    await signIn(page);
    await page.goto('/editor');
    await expect(page.locator('#camera')).toBeVisible();
    const start = Date.now();
    await pause(page, 900);
    await page.locator(testId('editor-frame-d')).click();
    await pause(page, 1100);
    await page.locator(testId('editor-frame-d')).click();
    await page.locator(testId('editor-frame-e')).click();
    await pause(page, 1100);
    await page.locator(testId('gif-save')).click();
    await expect(page.locator(testId('editor-notice'))).toBeVisible({ timeout: 10000 });
    // The gallery shows the new GIF first, playing.
    await page.goto('/');
    await pause(page, 2800);
    return start;
  });
});

test('desktop screenshots', async ({ browser }) => {
  const context = await browser.newContext({ baseURL: 'http://127.0.0.1:8765', viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await signIn(page);
  await page.goto('/');
  await page.screenshot({ path: path.join(OUT, 'gallery.png') });
  await page.goto('/editor');
  await page.locator(testId('editor-use-sample')).click();
  await page.locator(testId('editor-frame-b')).click();
  await pause(page, 500);
  await page.screenshot({ path: path.join(OUT, 'editor.png') });
  await context.close();
});
