// generation-one: key elements and in-page navigation.
const { test, expect } = require("@playwright/test");
require("./smoke-pages");

test.describe("Generation One key elements", () => {
  test("landing page shows nav, hero, sections, countdown and footer", async ({ page }) => {
    await page.goto("/index.html");
    await expect(page).toHaveTitle(/Generation One 2026/);
    await expect(page.locator("nav.site-nav")).toBeVisible();
    await expect(page.locator("h1.headline")).toBeVisible();
    for (const id of ["expect", "stories", "schedule", "register"]) {
      await expect(page.locator(`#${id}`), `#${id} section`).toBeAttached();
    }
    await expect(page.locator("#countdown")).toBeAttached();
    await expect(page.locator("footer.site-footer")).toBeVisible();
    await expect(page.locator("nav.ministry-bar")).toBeVisible();
  });

  for (const id of ["expect", "stories", "schedule"]) {
    test(`nav link #${id} jumps to its section`, async ({ page }) => {
      await page.goto("/index.html");
      const link = page.locator(`nav.site-nav a[href="#${id}"]`).first();
      if (!(await link.isVisible())) {
        const toggle = page.locator("nav.site-nav button").first();
        if (await toggle.count()) await toggle.click();
      }
      await link.click();
      await expect(page).toHaveURL(new RegExp(`#${id}$`));
      await expect(page.locator(`#${id}`)).toBeInViewport();
    });
  }

  test("countdown shows numbers (js/main.js ran)", async ({ page }) => {
    await page.goto("/index.html");
    await expect(page.locator("#cd-days")).not.toHaveText("--");
  });
});
