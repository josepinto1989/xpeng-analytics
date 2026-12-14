// Run against an isolated beta build. Optional overrides accept synthetic data only.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { launchBrowser, isolatedPage, url } from "./rc2-browser.mjs";
import { fixture } from "./synthetic-vehicle-fixture.mjs";
import { translator } from "../src/i18n.js";

const output = resolve(process.env.XPENG_SIGN_OUTPUT || "../tmp/rc2-indicators");
const auditFile = process.env.XPENG_SIGN_SYNTHETIC;
const inputs = auditFile || [[59, 80], [42, 80], [12, 30], [3, 50], [0, 45]].map(([ago, speed]) => ({
  name: `synthetic-${ago}.zip`, mimeType: "application/zip",
  buffer: fixture(speed, 42, Date.UTC(2026, 11, 12 - ago, 8) / 1000, { chargeSeconds: 650 }),
}));
const records = [];
// Compare against the whole-percent reference in the original visual audit.
const nearest = text => Math.round(Number(text.match(/([\d.,]+)%/)[1].replace(",", ".")));
await mkdir(output, { recursive: true });

async function run(browser, locale, theme) {
  const page = await isolatedPage(browser, { viewport: { width: 1440, height: 900 }, locale: "pt-PT",
    colorScheme: theme, timezoneId: "Europe/Lisbon", reducedMotion: "reduce" });
  page.setDefaultTimeout(14000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const t = translator(locale);
  const btn = name => page.getByRole("button", { name, exact: true });
  const advanced = locale === "en" ? "Advanced" : "Avançado";
  const simple = locale === "en" ? "Simple" : "Simples";
  const click = async name => { await btn(name).click(); await page.mouse.move(1,1); };
  const capture = async id => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(330);
    await page.screenshot({ path: resolve(output, id + ".png"), animations: "disabled" });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id);
  };
  const prefs = async system => {
    await click(t("settings"));
    await page.locator('.product-settings select:has(option[value="imperial"])').selectOption(system);
    await click(t("close"));
  };
  await page.goto(url);
  await click("Skip");
  if (await page.locator("html").getAttribute("data-theme") !== theme) await click(`Enable ${theme} theme`);
  if (locale !== "en") await page.getByRole("combobox", { name: "Language" }).selectOption(locale);
  await page.locator("#xpeng-files").setInputFiles(inputs);
  await page.locator(".simple-observation").waitFor();
  assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
  const name = locale + "-" + theme;
  for (const system of ["metric", "imperial"]) {
    if (system === "imperial") await prefs(system);
    const imperial = system === "imperial";
    const unit = imperial ? "mi/kWh" : "kWh/100 km";
    const quantity = t(imperial ? "drivingEfficiency" : "averageConsumption");
    for (const period of [30, 7]) {
      await click(t(period === 30 ? "thirtyDays" : "sevenDays"));
      const id = name + "-" + system + "-" + period;
      const title = await page.locator(".simple-observation h2").innerText();
      const trend = page.locator(".simple-observation .simple-trend");
      const sign = await trend.locator("strong").innerText();
      const distance = await page.locator(".simple-summary-metrics .simple-trend strong").innerText();
      const improves = period === 7;
      const up = improves === imperial;
      const key = imperial ? (up ? "efficiencyIncreased" : "efficiencyDecreased")
        : (up ? "cockpitEfficiencyChanged" : "consumptionDecreased");
      const impact = improves ? "positive" : "negative";
      const phrase = t(improves ? "changeFavourable" : "changeUnfavourable");
      assert.ok(title.startsWith(t(key)), title);
      assert.ok(sign.startsWith(up ? "↑" : "↓"), sign);
      assert.equal(title.slice(t(key).length).trim(), sign.replace(/^[↑↓] [+−]?/, ""));
      assert.equal(await trend.locator("strong").getAttribute("data-impact"), impact);
      assert.ok((await trend.innerText()).includes(quantity));
      assert.ok((await trend.innerText()).includes(phrase));
      assert.ok((await page.locator(".simple-summary-metrics").innerText()).includes(unit));
      if (auditFile) {
        assert.ok(distance.startsWith(period === 30 ? "↑ +" : "↓ −"), distance);
        assert.equal(nearest(distance), period === 30 ? 23 : 47);
      }
      await capture(id + "-simple");
      await click(advanced);
      const cards = page.locator(".cockpit-kpis article");
      const kpi = cards.nth(1);
      const detail = await kpi.locator("em").innerText();
      assert.equal(await kpi.locator("strong small").innerText(), unit);
      assert.equal(await kpi.locator("span").innerText(), quantity);
      assert.ok(detail.includes(sign) && detail.includes(phrase), detail);
      assert.equal(await kpi.locator("em").getAttribute("class"), "is-" + impact);
      assert.equal(await cards.first().locator("em").getAttribute("class"), "is-neutral");
      assert.ok((await cards.first().locator("em").innerText()).startsWith(distance));
      assert.equal(await page.locator(".vehicle-pulse button:last-child b").innerText(), title);
      assert.ok((await page.locator(".cockpit-main-grid .recharts-legend-wrapper").innerText()).includes(unit));
      const cost = await cards.nth(2).locator("em").innerText();
      if (auditFile) {
        assert.ok(cost.startsWith(period === 30 ? "↑ +" : "↓ −"), cost);
        assert.equal(nearest(cost), period === 30 ? 87 : 38);
      }
      else assert.equal(cost, t("cockpitNoComparison"));
      await capture(id + "-advanced");
      if (period === 30) {
        const nav = page.locator(".dashboard-sidebar nav");
        const group = nav.getByRole("button", { name: t("navGroup_review"), exact: true });
        if (await group.getAttribute("aria-expanded") !== "true") await group.click();
        await click(t("nav_compare"));
        const row = page.locator(".comparison-table > div").nth(4);
        const rowText = await row.innerText();
        assert.ok(rowText.includes(quantity) && rowText.includes(unit) && rowText.includes(sign), rowText + " / " + sign);
        await capture(id + "-compare");
        await click(t("nav_overview"));
      }
      records.push({ id, title, distance, detail, cost, unit });
      await click(simple);
    }
  }
  await prefs("metric");
  await click(t("thirtyDays"));
  assert.equal(await page.locator(".simple-observation h2").innerText(), records.at(-4).title);
  await click(locale === "en" ? "All" : "Tudo");
  assert.equal(await page.locator(".simple-observation .simple-trend, .simple-summary-metrics .simple-trend").count(), 0);
  await click(advanced);
  assert.deepEqual(await page.locator(".cockpit-kpis em").allInnerTexts(), Array(3).fill(t("cockpitNoComparison")));
  await capture(name + "-no-reference");
  assert.deepEqual(errors, []);
  await page.context().close();
  console.log(name, "passed");
}

const browser = await launchBrowser();
try {
  for (const locale of ["en", "pt-PT"]) for (const theme of ["light", "dark"]) await run(browser, locale, theme);
  assert.equal(records.length, 16);
  await writeFile(resolve(output, "indicators.json"), JSON.stringify({ browser: browser.version(), records }, null, 2));
} finally { await browser.close(); }

