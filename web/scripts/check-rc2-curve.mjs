// Run after a beta build. Optional XPENG_CURVE_SYNTHETIC accepts the audit's synthetic
// nine-band history instead of the nine generated ZIPs. Never pass a personal history.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fixture } from "./synthetic-vehicle-fixture.mjs";
import { isolatedPage, launchBrowser, url } from "./rc2-browser.mjs";
import { translator } from "../src/i18n.js";

const output = resolve(process.env.XPENG_CURVE_OUTPUT || "../tmp/rc2-curve");
await mkdir(output, { recursive: true });
const windows = [[320, 760], [360, 800], [375, 812], [390, 844], [414, 896], [768, 1024],
  [1024, 768], [1440, 900], [1920, 1080]];
const results = [], errors = [];
const generated = (count, minimum = 35) => Array.from({ length: count }, (_, i) => ({
  name: `speed-${i}.zip`, mimeType: "application/zip",
  buffer: fixture(minimum + i * 10, 40, Date.UTC(2026, 11, 12 - i, 9) / 1000, {
    steady: true, chargeSeconds: 300, chargeTemp: 20 + i,
  }),
}));
const audit = process.env.XPENG_CURVE_SYNTHETIC;
const browser = await launchBrowser();
const save = () => writeFile(resolve(output, "curve.json"), JSON.stringify({
  browser: browser.version(), synthetic: audit ? "audit" : "generated", results, errors,
}, null, 2));

async function open(page, files, locale, system, theme) {
  await page.addInitScript((options) => {
    for (const [key, value] of Object.entries(options)) localStorage.setItem("xpeng-analytics-" + key, value);
  }, { "tutorial-v1": "complete", "view-mode": "advanced", units: system, locale, theme });
  await page.goto(url);
  await page.waitForFunction(() => document.querySelector("#xpeng-files")?.disabled === false);
  await page.locator("#xpeng-files").setInputFiles(files);
  const t = translator(locale);
  const nav = page.locator(".dashboard-sidebar nav").getByRole("button", {
    name: locale === "pt-PT" ? "Condução" : "Driving", exact: true,
  });
  await nav.first().waitFor();
  await page.getByRole("button", { name: locale === "pt-PT" ? "30 dias" : "30 days", exact: true }).click();
  if (await nav.first().getAttribute("aria-expanded") === "false") await nav.first().click();
  await nav.last().click();
  await page.getByRole("tab", { name: t("consumptionCurveTitle") }).click();
  const panel = page.locator(".personal-consumption-curve");
  await panel.locator(".recharts-bar-rectangle").first().waitFor();
  assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
  return panel;
}

async function downloads(page, panel, n, unit, speed) {
  let json;
  for (const format of ["CSV", "JSON", "SVG", "PNG"]) {
    const event = page.waitForEvent("download");
    await panel.getByRole("button", { name: format, exact: true }).click();
    const file = await event;
    assert.equal(file.suggestedFilename(), `xpeng-consumption-curve.${format.toLowerCase()}`);
    const bytes = await readFile(await file.path());
    if (format === "CSV") {
      const lines = bytes.toString().trim().split(/\r?\n/);
      assert.match(lines[0], /consumptionKwh100/);
      assert.equal(lines.length, n + 1);
    }
    if (format === "JSON") {
      json = JSON.parse(bytes);
      assert.equal(json.kind, "consumption-curve");
      assert.equal(json.rows.length, n);
    }
    if (format === "SVG") {
      const svg = bytes.toString();
      assert.ok(svg.includes(unit) && svg.includes(speed));
      assert.equal(svg.match(/<circle /g)?.length, n);
    }
    if (format === "PNG") assert.equal(bytes.subarray(1, 4).toString(), "PNG");
  }
  return json;
}

async function centre(chart) {
  await chart.evaluate((node) => window.scrollBy(0, node.getBoundingClientRect().top - 284));
  await chart.page().waitForTimeout(280);
}

// The old defect clipped the final bars inside an overflow:hidden panel even
// when the document itself had no overflow. A viewport-only check misses it.
async function geometry(panel, n, unit, speed) {
  const view = await panel.evaluate((node) => {
    const frame = node.closest(".dash-panel");
    const svg = node.querySelector("svg.recharts-surface");
    const box = svg.getBoundingClientRect();
    const bounds = frame.getBoundingClientRect();
    const bars = [...svg.querySelectorAll(".recharts-bar-rectangle")].map((e) => e.getBoundingClientRect());
    const labels = [...svg.querySelectorAll("text")].map((e) => {
      const r = e.getBoundingClientRect();
      return { label: e.textContent, left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    });
    return {
      width: innerWidth, documentOverflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
      panelOverflow: frame.scrollWidth - frame.clientWidth, panelOffset: frame.scrollLeft, chartWidth: box.width,
      chartContained: box.left >= bounds.left && box.right <= bounds.right,
      count: bars.length, visible: bars.filter((b) => b.width > 0 && b.height > 0 &&
        b.left >= box.left - 1 && b.right <= box.right + 1 && b.top >= box.top - 1 && b.bottom <= box.bottom + 1).length,
      axisClipped: labels.filter((r) => r.left < box.left - 1 || r.right > box.right + 1 ||
        r.top < box.top - 1 || r.bottom > box.bottom + 1).map((r) => r.label),
      labels: labels.map((r) => r.label),
      overlaps: labels.flatMap((r, i) => labels.slice(i + 1).filter((s) =>
        r.left < s.right - 1 && r.right > s.left + 1 && r.top < s.bottom - 1 && r.bottom > s.top + 1)
        .map((s) => [r.label, s.label])),
    };
  });
  const detail = JSON.stringify(view);
  assert.equal(view.documentOverflow, 0, detail);
  assert.equal(view.panelOverflow, 0, detail);
  assert.equal(view.panelOffset, 0, detail);
  assert.ok(view.chartContained, detail);
  assert.equal(view.count, n, detail);
  assert.equal(view.visible, n, detail);
  assert.ok(view.labels.includes(unit) && view.labels.some((s) => s.includes(speed)), detail);
  assert.deepEqual(view.axisClipped, [], detail);
  assert.deepEqual(view.overlaps, [], detail);
  return view;
}

async function readBar(panel, index, range, unit, touch) {
  const bar = panel.locator(".recharts-bar-rectangle").nth(index);
  if (touch) {
    const box = await bar.boundingBox();
    await panel.page().touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  } else await bar.hover();
  const tooltip = panel.locator(".recharts-tooltip-wrapper");
  await tooltip.filter({ hasText: range }).waitFor();
  await panel.page().waitForTimeout(460); // finish Recharts tooltip translation
  const colors = await tooltip.evaluate((element) => {
    const item = element.querySelector(".recharts-tooltip-item");
    const box = element.querySelector(".recharts-default-tooltip");
    return [getComputedStyle(item).color, getComputedStyle(box).backgroundColor];
  });
  assert.notEqual(colors[0], colors[1]);
  const text = await tooltip.innerText();
  assert.equal(text.split(unit).length, 2, text);
  const r = await tooltip.boundingBox();
  const p = await panel.locator("xpath=ancestor::section[contains(@class, 'dash-panel')]").first().boundingBox();
  assert.ok(r.x >= p.x && r.x + r.width <= p.x + p.width, JSON.stringify({ text, r, p }));
  return { text, colors };
}


async function scenario(locale, system, theme, touch, n = 9) {
  const page = await isolatedPage(browser, { viewport: { width: 1440, height: 900 }, locale,
    isMobile: touch, hasTouch: touch, colorScheme: theme, reducedMotion: "reduce" });
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(15000);
  const t = translator(locale);
  const unit = system === "metric" ? "kWh/100 km" : "mi/kWh";
  const speed = system === "metric" ? "km/h" : "mph";
  const tag = `${locale}-${system}-${n}`;
  const screenshot = (name) => page.screenshot({ path: resolve(output, `${tag}-${name}.png`) });
  try {
    const input = n === 9 ? audit || generated(9) : generated(n, 25);
    const panel = await open(page, input, locale, system, theme);
    await panel.locator(".recharts-bar-rectangle").nth(n - 1).waitFor({ timeout: 50000 });
    const chart = panel.locator("svg.recharts-surface");
    const toggle = panel.getByText(t("evBenchmark"), { exact: true });
    const picker = panel.locator('input[accept*="json"]');
    const benchmark = panel.locator("details").filter({ has: page.locator('input[accept*="json"]') });
    const stats = panel.locator("details").first();
    const reference = await downloads(page, panel, n, unit, speed);
    const samples = reference.rows.reduce((sum, row) => sum + row.segments, 0);
    const ranges = await stats.locator("tbody th").allTextContents();
    assert.equal(ranges.length, n);
    const upload = (data) => picker.setInputFiles({
      name: `synthetic-long-reference-${"A".repeat(90)}.json`,
      mimeType: "application/json", buffer: Buffer.from(JSON.stringify(data)),
    });
    const activate = () => touch ? toggle.tap() : toggle.click();
    for (const [width, height] of n === 9 ? windows : windows.slice(0, 1)) {
      await page.setViewportSize({ width, height });
      if (!touch) await page.mouse.move(1, 1);
      await centre(chart);
      const closed = await geometry(panel, n, unit, speed);
      if (width === 360) await screenshot("360-closed");
      await activate();
      await centre(chart);
      const opened = await geometry(panel, n, unit, speed);
      if ([320, 360, 390, 1440].includes(width)) await screenshot(width + "-open");
      await upload(reference);
      await benchmark.locator("tbody tr").last().waitFor();
      const zeros = await benchmark.locator("tbody td:nth-child(4)").allTextContents();
      assert.equal(zeros.length, n);
      assert.ok(zeros.every((cell) => cell === "0 %"), JSON.stringify(zeros));
      await centre(chart);
      const imported = await geometry(panel, n, unit, speed);
      assert.equal(imported.chartWidth, closed.chartWidth);
      assert.equal(opened.chartWidth, closed.chartWidth);
      if (!touch && width === 360) {
        const tooltip = panel.locator(".recharts-tooltip-wrapper");
        await chart.focus();
        await page.keyboard.press("ArrowRight");
        await tooltip.filter({ hasText: ranges[1] + " " + speed }).waitFor();
        await page.keyboard.press("ArrowLeft");
        await tooltip.filter({ hasText: ranges[0] + " " + speed }).waitFor();
        await page.keyboard.press("Escape");
        await tooltip.waitFor({ state: "hidden" });
      }
      const tips = [];
      const targets = n === 1 ? [0] : width === 360 && touch && system === "imperial" ? ranges.map((_, i) => i) :
        width === 320 ? [0, Math.floor(n / 2), n - 1] : [n - 1];
      for (const i of targets) tips.push(await readBar(panel, i, ranges[i] + " " + speed, unit, touch));
      if ([320, 360, 390].includes(width)) await screenshot(width + "-last");
      if (width === 320) {
        await benchmark.scrollIntoViewIfNeeded();
        await screenshot("320-file");
      }
      await activate();
      await page.waitForTimeout(100);
      const after = await geometry(panel, n, unit, speed);
      assert.equal(after.chartWidth, closed.chartWidth);
      results.push({ locale, system, theme, touch, n, width, height, samples, tips,
        states: [closed, opened, imported, after].map(({ chartWidth, visible, documentOverflow, panelOverflow }) =>
          ({ chartWidth, visible, documentOverflow, panelOverflow })), axis: opened.labels });
      await save();
    }
    await page.setViewportSize({ width: 320, height: 760 });
    // Refresh the tooltip after shrinking from a wide monitor. Recharts retains
    // the old translate offset on its invisible tooltip until pointer movement.
    await centre(chart);
    if (n === 9) await readBar(panel, 0, ranges[0] + " " + speed, unit, touch);
    await activate();
    const partial = { ...reference, selection: { ...reference.selection, incomplete: true },
      rows: [{ ...reference.rows[0], consumptionKwh100: 499.99 }, { lower: 220, upper: 230, consumptionKwh100: 0 }] };
    await upload(partial);
    await benchmark.getByText(t("evBenchmarkPartial"), { exact: true }).waitFor();
    assert.equal(await benchmark.locator("tbody tr").count(), 2);
    assert.equal(await benchmark.locator("tbody tr").last().locator("td").first().innerText(), "—");
    await geometry(panel, n, unit, speed);
    await activate();
    await stats.locator("summary").click();
    assert.equal(await stats.getByRole("rowheader").count(), n);
    await geometry(panel, n, unit, speed);
    await stats.locator("summary").click();
    const grade = panel.locator("select").nth(1);
    await grade.selectOption("uphill");
    await panel.getByText(t("consumptionEmpty"), { exact: true }).waitFor();
    assert.equal(await chart.count(), 0);
    await grade.selectOption("all");
    const temps = panel.locator("input[type=number]");
    await temps.first().fill("30");
    await temps.last().fill("10");
    await panel.getByText(t("personalCurveInvalidTemp"), { exact: true }).waitFor();
    await temps.first().clear();
    await temps.last().clear();
    await chart.waitFor();
    await centre(chart);
    await geometry(panel, n, unit, speed);
    assert.deepEqual(errors, []);
    console.log(`${tag}: ${samples} segments, four states, ${touch ? "tap" : "hover"}, four exports, partial reference, filters passed`);
  } catch (e) {
    await screenshot("failure");
    throw e;
  } finally { await page.context().close(); }
}

try {
  await scenario("en", "metric", "light", false);
  await scenario("pt-PT", "imperial", "dark", true);
  await scenario("en", "imperial", "light", true);
  await scenario("pt-PT", "metric", "dark", false);
  await scenario("en", "metric", "light", true, 1);
  await scenario("pt-PT", "imperial", "dark", true, 19);
  assert.equal(results.length, 38);
  console.log("RC2 curve checks passed.");
} finally {
  await browser.close();
  await save();
}
