import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { fixture } from "./synthetic-vehicle-fixture.mjs";

const require = createRequire(import.meta.url);
const { chromium, firefox, devices } = require(process.env.XPENG_PLAYWRIGHT || "playwright");
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const baseline = resolve(root, "../tmp/phase-a-baseline");
const output = resolve(root, "../tmp/phase-a-qa");
await mkdir(output, { recursive: true });
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".wasm": "application/wasm" };
const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const legacy = url.pathname.startsWith("/baseline/");
  const directory = legacy ? baseline : resolve(root, "dist");
  const path = resolve(directory, "." + (legacy ? url.pathname.slice("/baseline".length) : url.pathname) + (url.pathname.endsWith("/") ? "index.html" : ""));
  if (!path.startsWith(directory + sep)) return res.writeHead(404).end();
  try {
    const body = await readFile(path);
    res.writeHead(200, { "content-type": mime[extname(path)] || "application/octet-stream" }).end(body);
  }
  catch { if (!res.headersSent) res.writeHead(404); res.end(); }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const url = `http://127.0.0.1:${server.address().port}`;
const fixtureUtc = Math.floor(Date.UTC(2026, 11, 3, 10) / 1000);
const sevenDays = [...Array(8)].map((_, i) => ({
  name: `synthetic-day-${i}.zip`, mimeType: "application/zip",
  buffer: fixture(45 + i * 4, 35 + i, fixtureUtc + i * 86_400, { chargeSeconds: i === 0 ? 1_500 : 6_000 + i * 40, chargePowerKw: i === 0 ? 44 : 11, chargeTemp: 20 + i * 2, steady: i < 4 }),
}));
const textOf = (page, selector) => page.locator(selector).innerText();
const clickNav = async (page, name, mobile = false) => {
  const scope = page.locator(mobile ? ".simple-nav-mobile" : ".dashboard-sidebar nav");
  await scope.getByRole("button", { name, exact: true }).click();
};
async function load(page, path, mode, files = sevenDays, returning = false) {
  await page.addInitScript(({ mode, returning }) => {
    if (mode && !localStorage.getItem("xpeng-analytics-view-mode")) localStorage.setItem("xpeng-analytics-view-mode", mode);
    if (returning) localStorage.setItem("xpeng-analytics-tutorial-v1", "complete");
  }, { mode, returning });
  await page.goto(url + path);
  if (!returning) await page.locator(".tutorial-layer").getByRole("button", { name: /^skip$/i }).click();
  await page.waitForFunction(() => document.querySelector("#xpeng-files")?.disabled === false);
  await page.locator("#xpeng-files").setInputFiles(files);
  await page.locator(".dashboard-shell").waitFor();
  await page.locator(".dashboard-progress").waitFor({ state: "hidden", timeout: 60000 });
  await page.locator(".tutorial-layer").waitFor({ state: "hidden" });
}

async function check(browser, name, mobile = false) {
  const context = await browser.newContext(mobile && name !== "firefox" ? devices["Pixel 7"] : {
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 1000 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  const errors = [], external = new Set();
  page.on("pageerror", (error) => errors.push(error.message));
  await context.route("**/*", (route) => {
    const requestUrl = route.request().url();
    if (requestUrl.startsWith(url)) return route.continue();
    external.add(new URL(requestUrl).origin);
    return route.abort();
  });
  await load(page, "/", null);
  await page.locator(".simple-experience").waitFor();
  assert.match(await textOf(page, ".simple-big"), /km/);
  await page.getByRole("group", { name: "Distance by day" }).locator(".recharts-bar-rectangle").first().waitFor({ state: "attached" });
  assert.equal(await page.locator(mobile ? ".simple-nav-mobile button" : ".dashboard-sidebar nav button").count(), 5);
  const boxed = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  assert.ok(boxed, "Simple overview fits the viewport");
  if (name === "chrome") await page.screenshot({ path: resolve(output, mobile ? "simple-overview-mobile.png" : "simple-overview-desktop.png"), fullPage: true, animations: "disabled" });

  await clickNav(page, "Journeys", mobile);
  const journey = page.locator(".simple-history li button");
  assert.equal(await journey.count(), sevenDays.length);
  await journey.nth(1).click();
  await page.getByRole("group", { name: "Speed and power" }).locator(".recharts-line-curve").nth(1).waitFor({ state: "attached" });
  await page.getByRole("searchbox").fill("2026");
  const active = await journey.nth(1).innerText();
  if (name === "chrome" && !mobile) await page.screenshot({ path: resolve(output, "simple-journeys.png"), animations: "disabled" });
  await page.getByRole("button", { name: "Open in Advanced" }).click();
  await page.locator(".view-advanced .journey-workspace").waitFor();
  await page.locator(".view-advanced .settings-trigger:visible").click();
  await page.locator("#dashboard-settings").getByRole("button", { name: /Simple/ }).click();
  assert.equal(await page.getByRole("searchbox").inputValue(), "2026");
  assert.equal(await textOf(page, ".simple-history button[aria-current]"), active);

  await clickNav(page, "Charging", mobile);
  await page.locator(".simple-filters select").first().selectOption("DC");
  assert.equal(await page.locator(".simple-history li").count(), 1);
  await page.locator(".simple-filters select").first().selectOption("AC");
  assert.equal(await page.locator(".simple-history li").count(), sevenDays.length - 1);
  await page.getByRole("group", { name: "Charging progress" }).locator(".recharts-line-curve").nth(1).waitFor({ state: "attached" });
  if (name === "chrome" && !mobile) await page.screenshot({ path: resolve(output, "simple-charging.png"), animations: "disabled" });
  await page.getByRole("button", { name: "Open in Advanced" }).click();
  const personalCurve = page.locator(".dash-panel").filter({ has: page.getByRole("heading", { name: "Personal charging curve", exact: true }) });
  await personalCurve.locator(".panel-collapse-button").click();
  await personalCurve.getByLabel("Charge type").selectOption("AC");
  await personalCurve.getByText("7 / 7 selected sessions with usable readings").waitFor();
  const calculator = personalCurve.getByRole("region", { name: "Charging calculator" });
  const startLevel = calculator.getByLabel("Starting battery level");
  const targetLevel = calculator.getByLabel("Target battery level");
  await startLevel.fill("55");
  await targetLevel.fill("65");
  await calculator.getByText("Estimated time", { exact: true }).waitFor();
  assert.match(await calculator.locator(".calculator-results dd").first().innerText(), /\d+ min/);
  await calculator.getByLabel("Energy price").fill("0");
  assert.match(await calculator.locator(".calculator-results dd").nth(6).innerText(), /0\.00/);
  await startLevel.fill("0");
  await targetLevel.fill("10");
  await calculator.getByText("The curve does not cover this battery interval.").waitFor();
  await calculator.getByText(/Observed time from 0 to 10%: no complete sessions/).waitFor();
  await calculator.getByLabel("Calculation method").selectOption("manual");
  await calculator.getByLabel("Effective charging power").fill("4.5");
  const slowManual = await calculator.locator(".calculator-results dd").first().innerText();
  await calculator.getByLabel("Effective charging power").fill("11");
  const fastManual = await calculator.locator(".calculator-results dd").first().innerText();
  assert.match(fastManual, /\d+ min/);
  assert.notEqual(fastManual, slowManual);
  await calculator.getByLabel("Calculation method").selectOption("history");
  await personalCurve.getByText("Statistics by battery level", { exact: true }).click();
  assert.ok(await personalCurve.getByRole("rowheader").count() > 0);
  await personalCurve.getByLabel("Min. starting temperature").fill("28");
  await personalCurve.getByText("4 / 4 selected sessions with usable readings").waitFor();
  await personalCurve.getByLabel("Max. starting temperature").fill("24");
  await personalCurve.getByText("The minimum temperature must be at or below the maximum.").waitFor();
  await personalCurve.getByLabel("Max. starting temperature").clear();
  await personalCurve.getByLabel("Charge type").selectOption("DC");
  await personalCurve.getByText("There are no power and battery readings for these filters.").waitFor();
  await personalCurve.getByLabel("Min. starting temperature").clear();
  const strategy = page.locator(".dash-panel").filter({ has: page.getByRole("heading", { name: "Charging strategies", exact: true }) });
  await strategy.locator(".panel-collapse-button").click();
  await strategy.getByRole("rowheader", { name: /AC/ }).first().waitFor();
  await strategy.getByRole("rowheader", { name: /DC/ }).first().waitFor();
  if (name === "chrome" && !mobile) {
    await startLevel.fill("55");
    await targetLevel.fill("65");
    await calculator.getByLabel("Energy price").fill("0.40");
    for (const [type, power] of [["DC", 44], ["AC", 11]]) {
      await personalCurve.getByLabel("Charge type").selectOption(type);
      await calculator.getByText(`Export for simulators · ${type}`, { exact: true }).click();
      const event = page.waitForEvent("download");
      await calculator.getByRole("button", { name: "Scenario JSON" }).click();
      const file = await event;
      const scenario = JSON.parse(await readFile(await file.path()));
      assert.equal(file.suggestedFilename(), `xpeng-${type.toLowerCase()}-simulation.json`);
      assert.equal(scenario.selection.type, type);
      assert.equal(scenario.bands.find((band) => band.socStartPct === 55).inputPowerKw, power);
      assert.ok(scenario.estimate.coveredMinutes > 0 && scenario.estimate.cost > 0);
      assert.equal(scenario.tomtom, null);
      const csvEvent = page.waitForEvent("download");
      await calculator.getByRole("button", { name: "Curve CSV" }).click();
      const csvFile = await csvEvent;
      assert.equal(csvFile.suggestedFilename(), `xpeng-${type.toLowerCase()}-bands.csv`);
      assert.match((await readFile(await csvFile.path())).toString(), /inputPowerKw/);
    }
  }
  const drivingNav = page.locator(".dashboard-sidebar nav").getByRole("button", { name: "Driving", exact: true });
  if (mobile) await page.locator("select[name=dashboard-navigation]").selectOption("driving");
  else {
    if (await drivingNav.first().getAttribute("aria-expanded") === "false") await drivingNav.first().click();
    await drivingNav.last().click();
  }
  const consumption = page.locator(".dash-panel").filter({ has: page.getByRole("heading", { name: "Personal consumption curve", exact: true }) });
  await consumption.locator(".panel-collapse-button").click();
  await consumption.locator(".recharts-bar-rectangle").first().waitFor({ state: "attached" });
  await consumption.getByText("Statistics by speed band", { exact: true }).click();
  assert.ok(await consumption.getByRole("rowheader").count() > 0);
  if (name === "chrome" && !mobile) {
    const buttons = consumption.getByRole("group", { name: "Export curve" });
    for (const [format, verify] of [
      ["CSV", (bytes) => assert.match(bytes.toString(), /consumptionKwh100/)],
      ["JSON", (bytes) => assert.equal(JSON.parse(bytes).kind, "consumption-curve")],
      ["SVG", (bytes) => assert.match(bytes.toString(), /<svg/)],
      ["PNG", (bytes) => assert.equal(bytes.subarray(1, 4).toString(), "PNG")],
    ]) {
      const event = page.waitForEvent("download");
      await buttons.getByRole("button", { name: format, exact: true }).click();
      const file = await event;
      assert.equal(file.suggestedFilename(), `xpeng-consumption-curve.${format.toLowerCase()}`);
      verify(await readFile(await file.path()));
      if (format === "JSON") await file.saveAs(resolve(output, "reference-consumption.json"));
    }
    await consumption.locator("summary").filter({ hasText: "Route planner parameters" }).click();
    assert.equal(await consumption.getByLabel("ABRP · approximate reference consumption").inputValue(), "");
    await consumption.getByText("Compare with another curve", { exact: true }).click();
    await consumption.getByLabel("Import consumption curve (JSON)").setInputFiles(resolve(output, "reference-consumption.json"));
    const benchmark = consumption.getByRole("region", { name: "Compare with another curve" });
    await benchmark.getByText("0 %", { exact: true }).first().waitFor();
  }
  await consumption.getByLabel("Route gradient").selectOption("uphill");
  await consumption.getByText("No eligible driving sections for this period and filters.").waitFor();
  await page.getByRole("button", { name: /Simple/ }).filter({ hasText: "The essentials" }).click();
  await clickNav(page, "Battery", mobile);
  await page.getByRole("heading", { name: "How far can I go?" }).waitFor();
  await page.getByRole("button", { name: "Open in Advanced" }).click();
  const rangePanel = page.locator(".dash-panel").filter({ has: page.getByRole("heading", { name: "Range simulator", exact: true }) });
  await rangePanel.locator(".panel-collapse-button").click();
  const simulator = rangePanel.getByRole("region", { name: "Range simulator" });
  await simulator.getByLabel("Usable capacity").fill("80");
  assert.match(await simulator.locator("dd").nth(1).innerText(), /56 kWh/);
  await simulator.getByLabel("Driving condition").selectOption("50");
  assert.match(await simulator.locator("dd").first().innerText(), /\d+ km/);
  await simulator.getByLabel("Battery temperature").fill("-40");
  await simulator.getByText("No usable consumption for this speed and temperature in the selected period.").waitFor();
  await simulator.getByLabel("Arrival reserve").fill("90");
  await simulator.getByText(/Set a reserve below/).waitFor();
  const lifetime = page.locator(".dash-panel").filter({ has: page.getByRole("heading", { name: "Battery lifetime use", exact: true }) });
  await lifetime.locator(".panel-collapse-button").click();
  await lifetime.getByText(/Observed coverage:.*h SOC/).waitFor();
  if (name === "chrome" && !mobile) {
    const groups = page.locator(".dashboard-sidebar nav");
    await groups.locator('[data-tutorial="energy"] .nav-group-toggle').click();
    await groups.getByRole("button", { name: "Trends", exact: true }).click();
    const xos = page.locator(".dash-panel").filter({ has: page.getByRole("heading", { name: "XOS update impact", exact: true }) });
    await xos.locator(".panel-collapse-button").click();
    await xos.getByLabel("XOS version").fill("5.9-test");
    await xos.getByLabel("Update date").fill("2026-12-06");
    await xos.getByRole("button", { name: "Record update" }).click();
    await xos.getByRole("columnheader", { name: /Before/ }).waitFor();
    await groups.locator('[data-tutorial="vehicle"] .nav-group-toggle').click();
    await groups.getByRole("button", { name: "My XPENG", exact: true }).click();
    const ledger = page.locator(".dash-panel").filter({ has: page.getByRole("heading", { name: "Configurations and ownership costs", exact: true }) });
    await ledger.locator(".panel-collapse-button").click();
    await ledger.locator('input[name="name"]').fill("Winter tyres");
    await ledger.locator('input[name="start"]').fill("2026-12-04");
    await ledger.getByRole("button", { name: "Add configuration" }).click();
    await ledger.getByRole("rowheader", { name: /Winter tyres/ }).waitFor();
    await ledger.getByLabel("Cost type").selectOption("energy");
    await ledger.locator('input[name="date"]').fill("2026-12-04");
    await ledger.locator('input[name="amount"]').fill("50");
    await ledger.getByRole("button", { name: "Add cost" }).click();
    await ledger.getByText(/uses manually recorded energy costs/).waitFor();
    await groups.getByRole("button", { name: "Battery", exact: true }).click();
  }
  await page.getByRole("button", { name: /Simple/ }).filter({ hasText: "The essentials" }).click();
  assert.match(await textOf(page, ".simple-big"), /\d.*km/);
  if (name === "chrome" && !mobile) await page.screenshot({ path: resolve(output, "simple-battery.png"), animations: "disabled" });
  await clickNav(page, "My Car", mobile);
  const grid = await page.locator(".simple-data-layout").evaluate((element) => {
    const [importer, history] = element.children;
    return { width: element.clientWidth, cards: [importer.offsetWidth, history.offsetWidth] };
  });
  assert.ok(grid.cards.reduce((sum, width) => sum + width, 0) >= grid.width - 20);
  await page.locator(".simple-experience").getByRole("button", { name: "Settings", exact: true }).click();
  const settings = page.locator("#dashboard-settings");
  assert.equal(await settings.evaluate((element) => element.parentElement === document.body), true);
  const fullyVisible = await settings.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return rect.x >= 0 && rect.right <= innerWidth && rect.y >= 0 && rect.bottom <= innerHeight;
  });
  assert.ok(fullyVisible, "Settings fits within the viewport outside the sidebar");
  await settings.getByRole("combobox").nth(0).selectOption("pt-PT");
  await settings.getByRole("combobox").nth(1).selectOption("imperial");
  await settings.getByRole("button", { name: /Tema escuro|Escuro/i }).click();
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
  assert.match(await textOf(page, ".dashboard-topbar h1"), /O meu carro/);
  if (name === "chrome" && mobile) await page.screenshot({ path: resolve(output, "simple-my-car-dark-mobile.png"), animations: "disabled" });
  await clickNav(page, "Visão geral", mobile);
  assert.match(await textOf(page, ".simple-big"), /mi/);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Portuguese imperial layout fits");
  // The staged app uses no third-party service until a user opens a map or Drive.
  assert.deepEqual([...external], []);
  assert.deepEqual(errors, []);
  if (name === "chrome" && !mobile) {
    await clickNav(page, "O meu carro");
    const downloads = page.waitForEvent("download");
    await page.locator(".data-actions button.primary-action").first().click();
    const history = await downloads;
    const restorePath = resolve(output, "synthetic-roundtrip.xpeng");
    await history.saveAs(restorePath);
    // Both duplicate input and a later archive use the same live worker.
    const later = { name: "synthetic-later.zip", mimeType: "application/zip", buffer: fixture(54, 41, fixtureUtc + 8 * 86_400) };
    await page.locator(".dashboard-upload input").setInputFiles([sevenDays[0], later]);
    await page.locator(".dashboard-progress").waitFor({ state: "hidden", timeout: 60000 });
    await clickNav(page, "Viagens");
    await page.waitForFunction(() => document.querySelectorAll(".simple-history li").length === 9);
    await clickNav(page, "O meu carro");
    page.once("dialog", (dialog) => dialog.accept());
    await page.locator(".data-actions .secondary-action input").setInputFiles(restorePath);
    await page.locator(".dashboard-progress").waitFor({ state: "hidden", timeout: 60000 });
    await clickNav(page, "Viagens");
    await page.waitForFunction(() => document.querySelectorAll(".simple-history li").length === 8);
    await clickNav(page, "O meu carro");
    await page.getByRole("checkbox", { name: /Guardar este histórico neste dispositivo/ }).check();
    await page.waitForFunction(() => [...document.querySelectorAll(".persistent-history-panel button")]
      .some((button) => !button.disabled && button.textContent.includes("Eliminar histórico guardado")));
    await page.reload();
    await page.locator(".simple-experience").waitFor({ timeout: 30000 });
    assert.match(await textOf(page, ".simple-big"), /mi/);
    assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
    assert.equal(await page.locator("html").getAttribute("lang"), "pt-PT");
    assert.deepEqual([...external], []);
    assert.deepEqual(errors, []);

    await clickNav(page, "O meu carro");
    const points = Array.from({ length: 181 }, (_, i) =>
      `<trkpt lat="${38.7 + i * .00001}" lon="${-9.1 - i * .00001}"><ele>${20 + i / 3}</ele><time>${new Date((fixtureUtc + 60 + i) * 1000).toISOString()}</time></trkpt>`);
    const gpx = { name: "synthetic-route.gpx", mimeType: "application/gpx+xml",
      buffer: Buffer.from(`<gpx version="1.1"><trk><trkseg>${points.join("")}</trkseg></trk></gpx>`) };
    await page.locator(".dashboard-upload input").setInputFiles(gpx);
    await page.locator(".dashboard-progress").waitFor({ state: "hidden", timeout: 60000 });
    await clickNav(page, "Viagens");
    await page.locator(".simple-history button").filter({ hasText: "Com mapa" }).click();
    assert.deepEqual([...external], [], "Route tiles must only be requested on explicit opening");
    await page.getByRole("button", { name: "Ver mapa", exact: true }).click();
    await page.locator(".leaflet-container").waitFor();
    await page.locator(".route-elevation").waitFor();
    assert.deepEqual([...external], ["https://tile.openstreetmap.org"]);
    assert.deepEqual(errors, []);
  }
  await context.close();
}

async function compareAdvanced(browser) {
  const results = [];
  for (const [label, path] of [["baseline", "/baseline/"], ["candidate", "/"]]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: "Europe/Lisbon" });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await load(page, path, "advanced", sevenDays, true);
    const screenshot = async (screen) => {
      await page.locator(".dashboard-content").screenshot({ path: resolve(output, `advanced-${label}-${screen}.png`), animations: "disabled" });
    };
    const headings = {};
    for (const screen of ["overview", "journeys", "charging", "battery"]) {
      if (screen !== "overview") {
        const nav = page.locator(".dashboard-sidebar nav");
        const labels = { journeys: "Journeys", charging: "Charging", battery: "Battery" };
        const groupNames = { journeys: "driving", charging: "energy", battery: "vehicle" };
        const group = nav.locator(`[data-tutorial="${groupNames[screen]}"]`);
        await group.locator(".nav-group-toggle").click();
        const section = nav.getByRole("button", { name: labels[screen], exact: true });
        if (await section.getAttribute("aria-current") !== "page") await section.click();
      }
      await page.locator(".dashboard-content h2, .dashboard-content article").first().waitFor();
      if (screen === "journeys") await page.locator(".journey-detail-shell:not(.is-updating) .journey-workspace").waitFor();
      if (screen === "charging") await page.locator(".technical-grid .recharts-line-curve").first().waitFor({ state: "attached" });
      await cdp.send("HeapProfiler.collectGarbage");
      const before = (await cdp.send("Runtime.getHeapUsage")).usedSize;
      headings[screen] = await page.locator(".dashboard-topbar h1").textContent();
      await screenshot(screen);
      await cdp.send("HeapProfiler.collectGarbage");
      const after = (await cdp.send("Runtime.getHeapUsage")).usedSize;
      results.push({ label, screen, heapMiB: +(after / 1_048_576).toFixed(2), renderHeapMiB: +(before / 1_048_576).toFixed(2) });
    }
    results.push({ label, headings });
    await context.close();
  }
  await writeFile(resolve(output, "advanced-summary.json"), JSON.stringify(results, null, 2));
}

const targets = process.argv.slice(2);
try {
  for (const name of targets.length ? targets : ["chrome", "edge", "firefox"]) {
    const browser = name === "firefox" ? await firefox.launch() : await chromium.launch({ channel: name === "edge" ? "msedge" : "chrome" });
    try {
      await check(browser, name);
      await check(browser, name, true);
      if (name === "chrome") await compareAdvanced(browser);
      console.log(`${name} desktop and mobile-width dashboard checks passed.`);
    } finally { await browser.close(); }
  }
} finally { await new Promise((done) => server.close(done)); }
