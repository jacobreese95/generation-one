// Visual regression baseline (test/visual-baseline).
// Home and 404 at 1280 and 390, in normal colours and in forced-colors (Windows High Contrast) mode.
// Baselines: tests/visual.spec.js-snapshots/. Update with: npx playwright test visual --update-snapshots --workers=1
const { test, expect } = require("@playwright/test");

// Fixed clock before the event, so the countdown shows fixed numbers on any run date.
const FIXED_TIME = new Date("2026-09-01T12:00:00-05:00");

const PAGES = [
  ["home", "/"],
  ["404", "/404.html"],
];
const WIDTHS = [
  ["1280", { width: 1280, height: 900 }],
  ["390", { width: 390, height: 844 }],
];
const MODES = [
  ["normal", {}],
  ["forced-colors", { forcedColors: "active" }],
];

// Third-party requests (Meta Pixel) are answered locally so rendering never depends on the network.
async function blockThirdParty(context) {
  await context.route(
    (url) => !url.hostname.startsWith("127.0.0.1") && !url.hostname.startsWith("localhost"),
    (route) => route.fulfill({ status: 200, contentType: "application/javascript", body: "" }),
  );
}

for (const [pageName, url] of PAGES) {
  for (const [widthName, viewport] of WIDTHS) {
    for (const [modeName, mode] of MODES) {
      test(`${pageName} ${widthName} ${modeName}`, async ({ browser, baseURL }) => {
        const context = await browser.newContext({
          baseURL,
          viewport,
          deviceScaleFactor: 1,
          reducedMotion: "reduce",
          serviceWorkers: "block",
          ...mode,
        });
        await blockThirdParty(context);
        const page = await context.newPage();
        await page.clock.setFixedTime(FIXED_TIME);
        await page.goto(url, { waitUntil: "load" });
        // Scroll through the page so lazy images load and scroll reveals finish, then return to the top.
        await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += 400) {
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 40));
          }
          window.scrollTo(0, 0);
        });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForLoadState("networkidle");
        await page.evaluate(() => Promise.all([...document.images].map((img) => (img.complete ? null : img.decode().catch(() => null)))));
        await page.waitForTimeout(300);

        // Full-page capture stitches viewport shots, and in Chromium that drops forced-colors rendering
        // (checked: full-page forced-colors shots came out in normal colours). So each page is captured
        // as viewport-sized shots: the top, and for the long home page also the bottom (footer, ministry bar).
        const shot = {
          fullPage: false,
          animations: "disabled",
          caret: "hide",
          mask: [page.locator("iframe")],
          maxDiffPixelRatio: 0.001,
        };
        await expect(page).toHaveScreenshot(`${pageName}-${widthName}-${modeName}-top.png`, shot);
        const scrollable = await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight + 50);
        if (scrollable) {
          await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
          await page.waitForTimeout(300);
          await expect(page).toHaveScreenshot(`${pageName}-${widthName}-${modeName}-bottom.png`, shot);
        }
        await context.close();
      });
    }
  }
}
