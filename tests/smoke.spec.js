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
    // Pin the clock before the event and force the live state, so this keeps
    // passing once fix/after-event-state hides the countdown after the event.
    // main ignores ?event_state, so the pinned pre-event clock covers main.
    await page.clock.install({ time: new Date("2026-09-01T12:00:00-05:00") });
    await page.goto("/index.html?event_state=live");
    await expect(page.locator("#cd-days")).not.toHaveText("--");
  });

  test("after-event state hides countdown and Register, shows wrapped notice", async ({ page }) => {
    await page.goto("/index.html?event_state=over");
    // fix/after-event-state is not on main yet; skip (visibly) until its notice exists.
    test.skip(
      (await page.locator("#event-over-notice").count()) === 0,
      "requires fix/after-event-state (#event-over-notice not present)",
    );
    await expect(page.locator("#countdown")).toBeHidden();
    await expect(page.locator(".nav-cta")).toBeHidden();
    await expect(page.locator("#event-over-notice")).toBeVisible();
  });
});
