// Build the site first. Local, disposable contexts, no network or private files.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { isolatedPage, url } from "./rc2-browser.mjs";
import { ownerFixture } from "./owner-fixture.mjs";
import { importHistory } from "../src/engine/native-engine.js";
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
async function panel(page) {
  await nav(page, "vehicle", "My XPENG");
  await page.getByRole("tab", { name: "XOS update impact" }).click();
  return page.getByRole("tabpanel", { name: "XOS update impact" });
}
async function checkUpdates() {
  let page = await open("en", "light", "metric", buffer, true);
  let xos = await panel(page);
  const versions = () => xos.getByLabel("Selected update").locator("option").allTextContents();
  const cells = () => xos.locator("table tbody tr").evaluateAll(rows => rows.map(row => Array.from(row.cells, cell => cell.textContent)));
  const edit = async (version, date, editing = false) => {
    if (editing) await xos.getByRole("button", { name: "Edit update" }).click();
    await xos.getByLabel("XOS version").fill(version);
    await xos.getByLabel("Update date").fill(date);
    const start = performance.now();
    await xos.getByRole("button", { name: editing ? "Save update" : "Record update" }).click();
    await xos.locator("option:checked").filter({hasText: version + " · " + date}).waitFor({state:"attached"});
    await idle(page);
    console.log(version, date, Math.round(performance.now()-start), "ms", (await cells()).slice(0, 3));
  };
  await edit("A", "2026-12-11");
  assert.deepEqual((await cells())[1].slice(1), ["5.5 km", "3.3 km"]);
  assert.deepEqual((await cells())[2].slice(1), ["18.2 kWh/100 km", "14.8 kWh/100 km"]);
  assert.deepEqual((await cells())[4].slice(1), ["1", "1"]);
  await xos.screenshot({path:resolve(out, baseline ? "rc2-xos.png" : "xos-add.png")});
  if (baseline) {
    await edit("B", "2026-12-09");
    assert.equal((await cells())[0][2], "2");
    await edit("C", "2026-12-09");
    assert.equal((await versions()).length, 3);
    return;
  }
  await edit("A", "2026-12-09", true);
  assert.deepEqual((await cells())[0].slice(1), ["0", "2"]);
  assert.equal((await cells())[2][2], "16.9 kWh/100 km");
  await xos.screenshot({path:resolve(out, "xos-edit.png")});
  const same = await cells();
  await edit("B", "2026-12-09", true);
  assert.deepEqual(await cells(), same);
  await xos.getByRole("button", {name:"Remove update"}).click();
  await xos.locator("table").waitFor({state:"detached"});
  await idle(page);
  await edit("New", "2026-12-11");
  await edit("Old", "2026-12-09");
  assert.deepEqual((await cells())[0].slice(1), ["0", "1"]);
  assert.equal((await cells())[1][2], "5.5 km");
  const expected = ["New · 2026-12-11", "Old · 2026-12-09"];
  assert.deepEqual(await versions(), expected);
  await xos.screenshot({path:resolve(out, "xos-neighbours.png")});
  await xos.getByLabel("XOS version").fill("Duplicate");
  await xos.getByLabel("Update date").fill("2026-12-09");
  await xos.getByRole("button", { name: "Record update" }).click();
  await xos.getByRole("alert").waitFor();
  assert.deepEqual(await versions(), expected);
  await xos.getByLabel("Selected update").selectOption({label:expected[0]});
  const result = await cells();
  await page.getByRole("button", { name: "Add more data", exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", {name:"Export current history",exact:true}).click();
  const bytes = await readFile(await (await download).path());
  const restored = await importHistory(new Blob([bytes]));
  assert.equal(restored.sourceHistoryVersion, 8);
  assert.deepEqual(restored.ownership.softwareUpdates.map(row => row.version).sort(), ["New","Old"]);
  const context = page.context();
  await page.close();
  page = await open("en","light","metric",null,true,context);
  xos = await panel(page);
  assert.deepEqual(await versions(), expected);
  assert.deepEqual(await cells(), result);
  await context.close();
  page = await open("en","light","metric",bytes);
  xos = await panel(page);
  assert.deepEqual(await versions(), expected);
  assert.deepEqual(await cells(), result);
  assert.notEqual(await page.evaluate(() => localStorage.getItem("xpeng-analytics.remember-history")), "1");
  await xos.screenshot({path:resolve(out, "xos-restore.png")});
  await page.context().close();
  console.log("XOS add/edit/delete, adjacent periods, reopen, isolated v8 import and 12 metrics passed.");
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
  await checkUpdates();
  assert.deepEqual(faults, []);
} finally { await browser.close(); }
