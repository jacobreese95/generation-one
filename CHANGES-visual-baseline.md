# test/visual-baseline

Base: main 05b3d7a (PR #30, forced-colors support).

- Adds `tests/visual.spec.js`: Playwright `toHaveScreenshot` baselines for home and 404, at 1280 and 390, in normal and forced-colors mode, top and bottom of each page (16 PNGs).
- Baselines were generated on this Linux box with Playwright 1.66.1 Chromium and checked against CI on ubuntu-latest.
- `playwright.config.js`: Chromium launch arg `--disable-lcd-text`, so text is drawn with grayscale antialiasing locally and in CI.
- `playwright.config.js`: `workers: 1` locally and in CI (was 2 in CI).
- `.gitignore`: ignores `test-results/` and `playwright-report/`.
- How to update: see TESTING.md, "Visual regression baseline".
- No site files changed.
