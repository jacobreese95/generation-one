// Interactive, keyboard, landmark and progressive-enhancement checks (fix/interactive-a11y-hardening).
// Keeps 1 worker and stubs third-party requests so tests never depend on external network state.
const { test, expect } = require("@playwright/test");

async function blockThirdParty(context) {
  await context.route(
    (url) => !url.hostname.startsWith("127.0.0.1") && !url.hostname.startsWith("localhost"),
    (route) => route.fulfill({ status: 200, contentType: "text/html", body: "" }),
  );
}

test.describe("Landmarks, headings, skip link and link hygiene", () => {
  for (const url of ["/", "/404.html"]) {
    test(`skip link focuses #main on ${url}`, async ({ browser, baseURL }) => {
      const context = await browser.newContext({ baseURL, viewport: { width: 1280, height: 900 } });
      await blockThirdParty(context);
      const page = await context.newPage();
      await page.goto(url, { waitUntil: "load" });

      await page.keyboard.press("Tab");
      const skip = page.locator("a.skip-link");
      await expect(skip).toBeFocused();
      await expect(skip).toBeVisible();

      await page.keyboard.press("Enter");
      await expect(page.locator("#main")).toBeFocused();
      await context.close();
    });

    test(`landmarks, single h1, heading order and external rel hygiene on ${url}`, async ({ browser, baseURL }) => {
      const context = await browser.newContext({ baseURL, viewport: { width: 1280, height: 900 } });
      await blockThirdParty(context);
      const page = await context.newPage();
      await page.goto(url, { waitUntil: "load" });

      const audit = await page.evaluate(() => {
        const mains = document.querySelectorAll("main").length;
        const navs = [...document.querySelectorAll("nav")].map((n) => ({
          label: n.getAttribute("aria-label") || n.getAttribute("aria-labelledby") || "",
        }));
        const headings = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map((h) => Number(h.tagName[1]));
        const h1Count = headings.filter((n) => n === 1).length;
        const skipped = [];
        for (let i = 1; i < headings.length; i++) {
          if (headings[i] > headings[i - 1] + 1) skipped.push(`h${headings[i - 1]}->h${headings[i]}`);
        }
        const blankLinks = [...document.querySelectorAll('a[target="_blank"]')].map((a) => ({
          href: a.getAttribute("href"),
          rel: (a.getAttribute("rel") || "").toLowerCase().split(/\s+/),
        }));
        const badRel = blankLinks.filter((l) => !l.rel.includes("noopener") || !l.rel.includes("noreferrer"));
        return { mains, navs, h1Count, skipped, badRel };
      });

      expect(audit.mains).toBe(1);
      expect(audit.h1Count).toBe(1);
      expect(audit.skipped).toEqual([]);
      for (const n of audit.navs) expect(n.label, "every <nav> needs an accessible label").not.toBe("");
      expect(audit.badRel).toEqual([]);
      await context.close();
    });
  }
});

test.describe("Mobile navigation menu (390px)", () => {
  test("toggle, focus trap, Escape return-focus, link click and outside click", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 } });
    await blockThirdParty(context);
    const page = await context.newPage();
    await page.goto("/", { waitUntil: "load" });

    const nav = page.locator("nav.site-nav");
    const toggle = nav.locator("button.nav-toggle");
    const links = nav.locator(".nav-links a[href]");

    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(nav).not.toHaveClass(/nav-open/);

    // Open: aria-expanded=true, body locked, focus moves to first menu link
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(nav).toHaveClass(/nav-open/);
    await expect(page.locator("body")).toHaveClass(/nav-locked/);
    await expect(links.nth(0)).toBeFocused();

    // Forward Tab cycles through links -> toggle -> first link
    await page.keyboard.press("Tab");
    await expect(links.nth(1)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(links.nth(2)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(toggle).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(links.nth(0)).toBeFocused();

    // Shift+Tab wraps backwards to toggle
    await page.keyboard.press("Shift+Tab");
    await expect(toggle).toBeFocused();

    // Escape closes and returns focus to the toggle button
    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(nav).not.toHaveClass(/nav-open/);
    await expect(page.locator("body")).not.toHaveClass(/nav-locked/);
    await expect(toggle).toBeFocused();

    // Choosing a menu link closes the menu
    await toggle.click();
    await expect(nav).toHaveClass(/nav-open/);
    await links.nth(0).click();
    await expect(nav).not.toHaveClass(/nav-open/);
    await expect(toggle).toHaveAttribute("aria-expanded", "false");

    // Clicking outside the header closes the menu
    await toggle.click();
    await expect(nav).toHaveClass(/nav-open/);
    // Tap in the lower viewport, well below the fixed header and dropdown menu
    await page.mouse.click(195, 700);
    await expect(nav).not.toHaveClass(/nav-open/);

    await context.close();
  });
});

test.describe("Video facade and Save to Calendar", () => {
  test("video facade loads youtube-nocookie iframe on click and respects reduced motion on Watch button", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
    await blockThirdParty(context);
    const page = await context.newPage();
    await page.goto("/", { waitUntil: "load" });

    // No iframe before interaction
    await expect(page.locator(".video-frame iframe")).toHaveCount(0);
    await expect(page.locator(".video-facade")).toBeVisible();

    // Spy on scrollIntoView options to verify reduced motion uses behavior: "auto"
    await page.evaluate(() => {
      const frame = document.querySelector(".video-frame");
      const orig = frame.scrollIntoView.bind(frame);
      window.__scrollBehavior = null;
      frame.scrollIntoView = (opts) => {
        window.__scrollBehavior = opts && opts.behavior;
        return orig(opts);
      };
    });

    await page.locator('a[href="#video"]').click();
    const iframe = page.locator(".video-frame iframe");
    await expect(iframe).toHaveCount(1);
    await expect(iframe).toHaveAttribute("src", /^https:\/\/www\.youtube-nocookie\.com\/embed\/P7Zjhh2nW6w\?autoplay=1&rel=0$/);
    await expect(iframe).toHaveAttribute("title", /Generation One 2026/);
    expect(await page.evaluate(() => window.__scrollBehavior)).toBe("auto");

    await context.close();
  });

  test("Save to Calendar: .ics without JS, Google Calendar on desktop, .ics on iOS", async ({ browser, baseURL }) => {
    // 1. No-JS fallback points to the real .ics file (not #)
    const noJsCtx = await browser.newContext({ baseURL, javaScriptEnabled: false });
    const noJsPage = await noJsCtx.newPage();
    await noJsPage.goto("/", { waitUntil: "load" });
    const noJsHref = await noJsPage.locator("#add-to-cal").getAttribute("href");
    expect(noJsHref).toBe("generation-one-2026.ics");
    const icsResp = await noJsPage.request.get("/generation-one-2026.ics");
    expect(icsResp.status()).toBe(200);
    expect(await icsResp.text()).toContain("BEGIN:VCALENDAR");
    await noJsCtx.close();

    // 2. Desktop with JS: Google Calendar link with noopener noreferrer
    const deskCtx = await browser.newContext({ baseURL, viewport: { width: 1280, height: 900 } });
    await blockThirdParty(deskCtx);
    const deskPage = await deskCtx.newPage();
    await deskPage.goto("/", { waitUntil: "load" });
    const cal = deskPage.locator("#add-to-cal");
    await expect(cal).toHaveAttribute("href", /^https:\/\/calendar\.google\.com\/calendar\/render\?/);
    await expect(cal).toHaveAttribute("target", "_blank");
    await expect(cal).toHaveAttribute("rel", "noopener noreferrer");
    await deskCtx.close();

    // 3. iOS with JS: .ics download
    const iosCtx = await browser.newContext({
      baseURL,
      viewport: { width: 390, height: 844 },
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    });
    await blockThirdParty(iosCtx);
    const iosPage = await iosCtx.newPage();
    await iosPage.goto("/", { waitUntil: "load" });
    await expect(iosPage.locator("#add-to-cal")).toHaveAttribute("href", "generation-one-2026.ics");
    await iosCtx.close();
  });
});
