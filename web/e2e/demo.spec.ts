import { expect, test, type Download } from "@playwright/test";
import { readFileSync } from "node:fs";

// The browser demo at /demo/: the app's own Python compositor (Pyodide + Pillow)
// runs in the page. Chromium's fake camera (see playwright.config.ts) stands in
// for a webcam. Loading Python takes a few seconds, so these tests wait for it.
test.describe("browser demo", () => {
  test.use({ permissions: ["camera"] });
  test.setTimeout(90_000);

  const ready = async (page: import("@playwright/test").Page) => {
    await page.goto("demo/");
    await expect(page.locator("body[data-ready=true]")).toBeAttached({ timeout: 60_000 });
  };
  const bytes = async (d: Download) => readFileSync((await d.path())!);

  test("says nothing is uploaded, and sends nothing but its own files @mobile", async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    const posts: string[] = [];
    const elsewhere: string[] = [];
    page.on("request", (r) => {
      if (r.method() !== "GET") posts.push(`${r.method()} ${r.url()}`);
      if (!r.url().startsWith(origin) && !r.url().startsWith("blob:") && !r.url().startsWith("data:")) elsewhere.push(r.url());
    });
    await ready(page);
    await expect(page.getByTestId("demo-private")).toContainText("Nothing is uploaded");
    await page.getByTestId("demo-sample").click();
    await page.getByTestId("demo-sticker-d").check();
    await page.getByTestId("demo-capture").click();
    await expect(page.getByTestId("demo-result")).toHaveCount(1);
    expect(posts).toEqual([]);
    expect(elsewhere).toEqual([]);
  });

  test("sample photo with two stickers saves a 640x480 PNG", async ({ page }) => {
    await ready(page);
    await page.getByTestId("demo-sample").click();
    await page.getByTestId("demo-sticker-d").check();
    await page.getByTestId("demo-sticker-e").check();
    await expect(page.locator("#over-d")).toBeVisible();
    await page.getByTestId("demo-capture").click();
    const wait = page.waitForEvent("download");
    await page.getByTestId("demo-save-png").first().click();
    const png = await bytes(await wait);
    expect(png.subarray(1, 4).toString()).toBe("PNG");
    expect(png.readUInt32BE(16)).toBe(640);
    expect(png.readUInt32BE(20)).toBe(480);
  });

  test("the camera makes a three-frame GIF", async ({ page }) => {
    await ready(page);
    await expect(page.getByTestId("demo-gif")).toBeDisabled(); // camera only, as in the app
    await page.getByTestId("demo-camera").click();
    await expect(page.getByTestId("demo-status")).toContainText("Camera on");
    await page.getByTestId("demo-sticker-b").check();
    await page.getByTestId("demo-gif").click();
    const wait = page.waitForEvent("download");
    await page.getByTestId("demo-save-gif").click({ timeout: 30_000 });
    const gif = await bytes(await wait);
    expect(gif.subarray(0, 6).toString()).toBe("GIF89a");
    expect(gif.readUInt16LE(6)).toBe(640);
    // three image descriptors (0x2c after a graphic control block)
    expect(gif.toString("latin1").match(/\x00\x21\xf9\x04/g)?.length).toBe(3);
  });

  test("the page serves the deployed version", async ({ request }) => {
    const v = await (await request.get("demo/version.json")).json();
    expect(v.sha).toMatch(/^[0-9a-f]{7,40}$|^unknown$/);
    if (process.env.EXPECT_SHA) expect(v.sha).toBe(process.env.EXPECT_SHA);
  });
});
