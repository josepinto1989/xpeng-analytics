// Build the site first. Local, disposable contexts, no network or private files.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { isolatedPage, url } from "./rc2-browser.mjs";
import { ownerFixture } from "./owner-fixture.mjs";
import { translator } from "../src/i18n.js";

const pw = createRequire(import.meta.url)(process.env.XPENG_PLAYWRIGHT || "playwright");
const engine = process.env.ENGINE || "chromium";
const browser = await pw[engine].launch({ executablePath: engine === "chromium" ? process.env.XPENG_CHROME_PATH : undefined });
const out = resolve(process.env.EVIDENCE || "../tmp/owner");
const baseline = process.env.BASELINE === "1";
const { history } = await ownerFixture();
const buffer = Buffer.from(await history.arrayBuffer());
await mkdir(out, { recursive: true });
const faults = [];
async function open(locale, theme, units, file, remember = false, context) {
  const page = context ? await context.newPage() : await isolatedPage(browser, { viewport: { width: 1440, height: 980 } });
  page.setDefaultTimeout(10000);
  page.on("pageerror", e => faults.push(String(e)));
  if (!context) await page.addInitScript((options) => {
    for (const [key, value] of Object.entries(options)) localStorage.setItem("xpeng-analytics-" + key, value);
    if (options.remember) localStorage.setItem("xpeng-analytics.remember-history", "1");
  }, { "tutorial-v1": "complete", "view-mode": "advanced", units, locale, theme, remember });
  await page.goto(url);
  if (file) {
    await page.waitForFunction(() => document.querySelector("#xpeng-files")?.disabled === false);
    await page.locator("#xpeng-files").setInputFiles({ name: "test.xpeng", mimeType: "application/octet-stream", buffer: file });
  }
  await page.locator(".dashboard-shell").waitFor();
  await idle(page);
  return page;
}
async function idle(page) { await page.locator(".dashboard-progress").waitFor({ state: "hidden" }); }
async function nav(page, group, label) {
  const menu = page.locator(".dashboard-sidebar nav");
  const button = menu.locator(`[data-tutorial="${group}"] .nav-group-toggle`);
  if (await button.getAttribute("aria-expanded") === "false") await button.click();
  await menu.locator(".nav-group-items").getByRole("button", { name: label, exact: true }).click();
}
try {
  console.log(engine, browser.version(), baseline ? "RC2" : "local");
  for (const [locale, theme, units] of [["pt-PT", "light", "metric"], ["en", "dark", "imperial"]]) {
    const page = await open(locale, theme, units, buffer);
    const t = translator(locale);
    await nav(page, "driving", t("nav_driving"));
    await page.getByRole("tab", { name: t("consumptionCurveTitle") }).click();
    await page.locator("summary").filter({ hasText: t("curveRouting") }).click();
    const profile = page.locator(".routing-profile");
    const values = await profile.locator("input").evaluateAll(inputs => inputs.map(i => i.value));
    console.log(locale, values);
    if (baseline) assert.deepEqual(values, ["", "", ""]);
    else {
      assert.match(values[0], /^18[,.]2/);
      assert.deepEqual(values.slice(1), ["65,0.147684,115,0.181812", "65,14.7684:115,18.1812"]);
      assert.equal(await profile.locator("label [data-confidence=low]").count(), 3);
    }
    for (const width of [1440, 360]) {
      await page.setViewportSize({ width, height: 980 });
      await profile.scrollIntoViewIfNeeded();
      if (!baseline) assert.ok(await profile.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
      await profile.screenshot({ animations: "disabled", path: resolve(out, `route-${baseline ? "before" : "after"}-${locale}-${width}.png`) });
    }
    await page.context().close();
  }
  assert.deepEqual(faults, []);
} finally { await browser.close(); }
