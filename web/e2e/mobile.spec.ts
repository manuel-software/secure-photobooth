import { expect, test } from "@playwright/test";

// Pages hold long lines of code: code blocks scroll on their own,
// the page itself never scrolls sideways on a phone.
for (const path of ["", "accounts/", "code/02-server/"])
  test(`/${path} does not scroll sideways on a phone @mobile`, async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "phones only");
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
