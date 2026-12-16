import { APP_VERSION } from "../src/version.js";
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
const upgradeStaging = process.env.XPENG_ONLY_UPGRADE === "1" && process.env.XPENG_PRODUCTION_TEST !== "1";
const stable = process.env.XPENG_STABLE_DIST ? resolve(process.env.XPENG_STABLE_DIST) : null;
const output = resolve(root, "../tmp/phase-a-qa");
let serveStable = false;
await mkdir(output, { recursive: true });
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".wasm": "application/wasm" };
const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const legacy = url.pathname.startsWith("/baseline/");
  const directory = legacy ? baseline : serveStable ? stable : resolve(root, "dist");
  const path = resolve(directory, "." + (legacy ? url.pathname.slice("/baseline".length) : url.pathname) + (url.pathname.endsWith("/") ? "index.html" : ""));
  if (!path.startsWith(directory + sep)) return res.writeHead(404).end();
  try {
    const body = await readFile(path);
    res.writeHead(200, {
      "content-type": mime[extname(path)] || "application/octet-stream",
      "cache-control": [".css", ".js", ".wasm"].includes(extname(path)) ? "public, max-age=600" : "no-cache",
    }).end(body);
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
  await page.addInitScript(({ mode, returning, upgradeStaging }) => {
    if (upgradeStaging) localStorage.setItem("staging.xpeng-analytics-tutorial-v1", "complete");
    if (mode && !localStorage.getItem("xpeng-analytics-view-mode")) localStorage.setItem("xpeng-analytics-view-mode", mode);
    if (returning) localStorage.setItem("xpeng-analytics-tutorial-v1", "complete");
  }, { mode, returning, upgradeStaging });
  await page.goto(url + path);
  if (!returning) await page.locator(".tutorial-layer").getByRole("button", { name: /^skip$/i }).click();
  await page.waitForFunction(() => document.querySelector("#xpeng-files")?.disabled === false);
  await page.locator("#xpeng-files").setInputFiles(files);
  await page.locator(".dashboard-shell").waitFor();
  await page.locator(".dashboard-progress").waitFor({ state: "hidden", timeout: 60000 });
  await page.locator(".tutorial-layer").waitFor({ state: "hidden" });
}

async function checkLandingState(page) {
  await page.addInitScript(() => localStorage.setItem("xpeng-analytics-tutorial-v1", "complete"));
  await page.goto(url);
  const fileInput = page.locator("#xpeng-files");
  await page.waitForFunction(() => document.querySelector("#xpeng-files")?.disabled === false);
  await page.getByText("Choose files", { exact: true }).waitFor();
  await fileInput.setInputFiles({ name: "invalid-synthetic.zip", mimeType: "application/zip", buffer: Buffer.from("invalid archive") });
  await page.getByRole("alert").filter({ hasText: "This file is not a valid ZIP archive." }).waitFor();
  await page.waitForFunction(() => document.querySelector("#xpeng-files")?.disabled === false);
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
  const checkRecovery = name === "chrome" && !mobile;
  if (checkRecovery) await checkLandingState(page);
  await load(page, "/", checkRecovery ? "simple" : null, sevenDays, checkRecovery);
  await page.locator(".simple-experience").waitFor();
  if (!mobile) {
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content", exact: true });
    assert.ok(await skip.evaluate((element) => document.activeElement === element));
    assert.ok(await skip.evaluate((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return element.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    }), "The focused skip link appears above the beta banner");
    await skip.press("Enter");
    assert.equal(await page.evaluate(() => document.activeElement?.id), "dashboard-workspace");
    assert.ok(await page.evaluate(() => window.scrollY === 0));
  }
  assert.match(await textOf(page, ".simple-big"), /km/);
  await page.getByRole("group", { name: "Distance by day" }).locator(".recharts-bar-rectangle").first().waitFor({ state: "attached" });
  assert.equal(await page.locator(mobile ? ".simple-nav-mobile button" : ".dashboard-sidebar nav button").count(), 5);
  const boxed = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  assert.ok(boxed, "Simple overview fits the viewport");
  if (name === "chrome") await page.screenshot({ path: resolve(output, mobile ? "simple-overview-mobile.png" : "simple-overview-desktop.png"), animations: "disabled", scale: "css" });
  await checkSearchModal(page);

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
  await page.getByRole("tab", { name: "Charging history", exact: true }).press("End");
  await page.getByRole("tab", { name: "Personal charging curve", exact: true, selected: true }).waitFor();
  await page.getByRole("tab", { name: "Personal charging curve", exact: true }).press("ArrowLeft");
  await page.getByRole("tab", { name: "Charging Lab", exact: true, selected: true }).waitFor();
  await page.getByRole("tab", { name: "Charging Lab", exact: true }).press("ArrowLeft");
  await page.getByRole("tab", { name: "Period analysis", exact: true, selected: true }).waitFor();
  await page.getByRole("tab", { name: "Charging history", exact: true }).click();
  const historyPanel = page.getByRole("tabpanel", { name: "Charging history", exact: true });
  const chargeFilters = historyPanel.locator(".charge-workspace-filters");
  await chargeFilters.locator("select").nth(0).selectOption("DC");
  await chargeFilters.locator("select").nth(1).selectOption("home");
  assert.equal(await historyPanel.locator(".record-list button").count(), 0);
  await chargeFilters.locator("select").nth(1).selectOption("unlabelled");
  assert.equal(await historyPanel.locator(".record-list button").count(), 1);
  await chargeFilters.getByRole("button").click();
  assert.equal(await historyPanel.locator(".record-list button").count(), sevenDays.length);
  await page.getByRole("button", { name: "Session telemetry", exact: true, expanded: false }).click();
  await page.getByRole("heading", { name: "Voltage and current", exact: true }).waitFor();
  await page.getByRole("tab", { name: "Charging cost", exact: true }).click();
  await page.getByRole("button", { name: "Save cost", exact: true }).waitFor();
  const personalCurve = page.locator(".dash-panel").filter({ has: page.getByRole("heading", { name: "Personal charging curve", exact: true }) });
  const curveTab = page.getByRole("tab", { name: "Personal charging curve", exact: true });
  await curveTab.click();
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
  await page.getByRole("tab", { name: "Charging Lab", exact: true }).click();
  const strategy = page.locator(".dash-panel").filter({ has: page.getByRole("heading", { name: "Charging strategies", exact: true }) });
  await strategy.getByRole("rowheader", { name: /AC/ }).first().waitFor();
  await strategy.getByRole("rowheader", { name: /DC/ }).first().waitFor();
  await curveTab.click();
  assert.equal(await targetLevel.inputValue(), name === "chrome" && !mobile ? "65" : "10");
  const drivingNav = page.locator(".dashboard-sidebar nav").getByRole("button", { name: "Driving", exact: true });
  if (mobile) await page.locator("select[name=dashboard-navigation]").selectOption("driving");
  else {
    if (await drivingNav.first().getAttribute("aria-expanded") === "false") await drivingNav.first().click();
    await drivingNav.last().click();
  }
  const consumption = page.locator(".dash-panel").filter({ has: page.getByRole("heading", { name: "Personal consumption curve", exact: true }) });
  await page.getByRole("tab", { name: "Personal consumption curve", exact: true }).click();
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
  await page.locator(".dashboard-topbar").getByRole("button", { name: "Simple", exact: true }).click();
  await clickNav(page, "Battery", mobile);
  await page.getByRole("heading", { name: "How far can I go?" }).waitFor();
  await page.getByRole("button", { name: "Open in Advanced" }).click();
  const rangePanel = page.locator(".dash-panel").filter({ has: page.getByRole("heading", { name: "Range simulator", exact: true }) });
  await page.getByRole("tab", { name: "Range simulator", exact: true }).click();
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
  await page.getByRole("tab", { name: "Battery lifetime use", exact: true }).click();
  await lifetime.getByText(/Observed coverage:.*h SOC/).waitFor();
  if (name === "chrome" && !mobile) {
    const groups = page.locator(".dashboard-sidebar nav");
    const energy = groups.locator('[data-tutorial="energy"] .nav-group-toggle');
    if (await energy.getAttribute("aria-expanded") === "false") await energy.click();
    await groups.getByRole("button", { name: "Trends", exact: true }).click();
    await page.getByRole("button", { name: "XOS update impact", exact: false }).click();
    const xos = page.locator(".dash-panel").filter({ has: page.getByRole("heading", { name: "XOS update impact", exact: true }) });
    await xos.getByLabel("XOS version").fill("5.9-test");
    await xos.getByLabel("Update date").fill("2026-12-06");
    await xos.getByRole("button", { name: "Record update" }).click();
    await xos.getByRole("columnheader", { name: /Before/ }).waitFor();
    const ledger = page.locator(".dash-panel").filter({ has: page.getByRole("heading", { name: "Configurations and ownership costs", exact: true }) });
    await page.getByRole("tab", { name: "Configurations and ownership costs", exact: true }).click();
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
  await page.locator(".dashboard-topbar").getByRole("button", { name: "Simple", exact: true }).click();
  assert.equal(await page.locator(".dashboard-topbar h1").textContent(), "Battery");
  if (name === "chrome" && !mobile) await page.screenshot({ path: resolve(output, "simple-battery.png"), animations: "disabled" });
  await clickNav(page, "My Car", mobile);
  const grid = await page.locator(".simple-data-layout").evaluate((element) => {
    const [importer, history] = element.children;
    return { width: element.clientWidth, cards: [importer.offsetWidth, history.offsetWidth] };
  });
  assert.ok(grid.cards.reduce((sum, width) => sum + width, 0) >= grid.width - 20);
  await page.locator(".simple-experience").getByRole("button", { name: "Settings", exact: true }).click();
  const settings = page.locator("#dashboard-settings");
  assert.equal(await settings.evaluate((element) => element.matches("dialog:modal")), true);
  const fullyVisible = await settings.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return rect.x >= 0 && rect.right <= innerWidth && rect.y >= 0 && rect.bottom <= innerHeight;
  });
  assert.ok(fullyVisible, "Settings fits within the viewport outside the sidebar");
  await settings.getByRole("combobox", { name: "Vehicle version" }).selectOption("g6-2025-long");
  await settings.getByText("80.8 kWh", { exact: true }).waitFor();
  await settings.getByRole("combobox", { name: "Vehicle version" }).selectOption("g9-2025-long");
  await settings.getByText("92.2 kWh", { exact: true }).waitFor();
  await page.mouse.click(4, 4);
  await settings.waitFor({ state: "hidden" });
  await clickNav(page, "Battery", mobile);
  const capacity = page.getByRole("region", { name: "Usable battery capacity comparison" });
  await capacity.getByText("92.2 kWh", { exact: true }).waitFor();
  if (name === "chrome" && !mobile) await capacity.screenshot({ path: resolve(output, "beta23-battery-reference.png"), animations: "disabled" });
  await clickNav(page, "My Car", mobile);
  await page.locator(".simple-experience").getByRole("button", { name: "Settings", exact: true }).click();
  await settings.getByRole("combobox", { name: "Vehicle version" }).selectOption("custom");
  const draft = settings.locator('.pd-vehicle-custom input').first();
  await draft.fill("Synthetic draft");
  await page.mouse.click(4, 4);
  await settings.waitFor({ state: "hidden" });
  await page.locator(".simple-experience").getByRole("button", { name: "Settings", exact: true }).click();
  assert.equal(await draft.inputValue(), "Synthetic draft");
  await settings.getByRole("combobox", { name: "Vehicle version" }).selectOption("g9-2025-long");
  await settings.getByRole("combobox").nth(0).selectOption("pt-PT");
  await settings.getByRole("combobox").nth(1).selectOption("imperial");
  await settings.getByRole("button", { name: /Tema escuro|Escuro/i }).click();
  await page.keyboard.press("Escape");
  await settings.waitFor({ state: "hidden" });
  assert.ok(await page.locator(".simple-experience").getByRole("button", { name: "Definições", exact: true })
    .evaluate((element) => document.activeElement === element));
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
    const journeyChart = page.locator(".simple-mini-chart .recharts-wrapper");
    const chart = await journeyChart.boundingBox();
    assert.ok(chart, "Journey chart is visible");
    const canvas = page.locator(".leaflet-overlay-pane canvas");
    const elevationCursor = page.locator(".route-elevation .recharts-reference-line-line");
    const mapSurface = () => canvas.evaluate((element) => element.toDataURL());
    const initialMap = await mapSurface();
    await journeyChart.hover({ position: { x: chart.width * .4, y: chart.height * .45 } });
    await elevationCursor.waitFor({ state: "attached" });
    const firstElevation = await elevationCursor.getAttribute("x1");
    await page.waitForFunction((previous) => document.querySelector(".leaflet-overlay-pane canvas")?.toDataURL() !== previous, initialMap);
    const firstMap = await mapSurface();
    await journeyChart.hover({ position: { x: chart.width * .6, y: chart.height * .45 } });
    await page.waitForFunction((previous) => {
      const current = document.querySelector(".route-elevation .recharts-reference-line-line")?.getAttribute("x1");
      return current && current !== previous;
    }, firstElevation);
    await page.waitForFunction((previous) => document.querySelector(".leaflet-overlay-pane canvas")?.toDataURL() !== previous, firstMap);
    assert.deepEqual([...external], ["https://tile.openstreetmap.org"]);
    assert.deepEqual(errors, []);
  }
  await context.close();
}

async function checkSearchModal(page) {
  const launcher = page.locator(".search-trigger:visible");
  await launcher.click();
  const search = page.getByRole("dialog", { name: "Search", exact: true });
  assert.ok(await search.evaluate((element) => element.matches(":modal")));
  const input = search.getByRole("combobox");
  assert.ok(await input.evaluate((element) => document.activeElement === element));
  await page.keyboard.press("Tab");
  assert.ok(await search.getByRole("button", { name: "Close", exact: true }).evaluate((element) => document.activeElement === element));
  await page.keyboard.press("Shift+Tab");
  assert.ok(await input.evaluate((element) => document.activeElement === element));
  await page.keyboard.press("Escape");
  await search.waitFor({ state: "hidden" });
  await page.waitForFunction(() => document.activeElement?.classList.contains("search-trigger"));
  await launcher.click();
  await search.getByRole("button", { name: "Close", exact: true }).click();
  await search.waitFor({ state: "hidden" });
  await launcher.click();
  await input.fill("charging");
  const options = search.getByRole("option");
  await options.nth(1).waitFor();
  await input.press("ArrowDown");
  assert.equal(await search.getByRole("option", { selected: true }).getAttribute("id"), await options.nth(1).getAttribute("id"));
  await input.fill("settings");
  await search.getByRole("option", { name: /^Settings/ }).first().waitFor();
  await input.press("Enter");
  const settings = page.getByRole("dialog", { name: "Settings", exact: true });
  await settings.waitFor();
  await page.keyboard.press("Escape");
  await settings.waitFor({ state: "hidden" });
}

async function compareAdvanced(browser) {
  const results = [];
  for (const [label, path] of [["baseline", "/baseline/"], ["candidate", "/"]]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: "Europe/Lisbon" });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await load(page, path, "advanced", sevenDays, true);
    const screenshot = async (screen) => {
      await page.screenshot({ path: resolve(output, `advanced-${label}-${screen}.png`), animations: "disabled", scale: "css" });
    };
    const headings = {};
    for (const screen of ["overview", "journeys", "charging", "battery"]) {
      if (screen !== "overview") {
        const nav = page.locator(".dashboard-sidebar nav");
        const labels = { journeys: "Journeys", charging: "Charging", battery: "Battery" };
        const groupNames = { journeys: "driving", charging: "energy", battery: label === "candidate" ? "energy" : "vehicle" };
        const group = nav.locator(`[data-tutorial="${groupNames[screen]}"]`);
        const toggle = group.locator(".nav-group-toggle");
        if (await toggle.getAttribute("aria-expanded") === "false") await toggle.click();
        const section = nav.getByRole("button", { name: labels[screen], exact: true });
        if (await section.getAttribute("aria-current") !== "page") await section.click();
      }
      await page.locator(".dashboard-content h2, .dashboard-content article").first().waitFor();
      if (screen === "journeys") await page.locator(".journey-detail-shell:not(.is-updating) .journey-workspace").waitFor();
      if (screen === "journeys" && label === "candidate") {
        assert.equal(await page.locator(".workspace-heading p").first().innerText(), "1 segment");
        const tabs = page.locator(".journey-workspace [role=tablist] [role=tab]");
        assert.equal(await tabs.count(), 5);
        await tabs.first().focus();
        for (const [key, index] of [["ArrowRight", 1], ["End", 4], ["ArrowLeft", 3], ["Home", 0]]) {
          await page.keyboard.press(key);
          const tab = tabs.nth(index);
          assert.equal(await tab.getAttribute("aria-selected"), "true");
          assert(await tab.evaluate(el => document.activeElement === el && el.offsetHeight >= 44 &&
            document.getElementById(el.getAttribute("aria-controls"))?.getAttribute("aria-labelledby") === el.id));
        }
        await tabs.first().blur();
        const ticks = page.locator(".workspace-chart-stack .recharts-xAxis-tick-labels").first().locator(".recharts-cartesian-axis-tick-value");
        await ticks.first().waitFor();
        const labels = await ticks.allTextContents();
        assert.ok(labels.length > 1 && new Set(labels).size === labels.length, "Short journeys have distinct clock ticks");
      }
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
    if (label === "candidate") {
      const nav = page.locator(".dashboard-sidebar nav");
      for (const [group, pages] of [
        ["review", ["Insights", "Compare", "Highlights"]],
        ["driving", ["Journeys", "Driving", "Activity", "Replay"]],
        ["energy", ["Charging", "Battery", "Trends"]],
        ["vehicle", ["My XPENG", "Tyres"]],
        ["tools", ["My charts", "Report", "Quality", "Data"]],
      ]) {
        const toggle = nav.locator(`[data-tutorial="${group}"] .nav-group-toggle`);
        if (await toggle.getAttribute("aria-expanded") === "false") await toggle.click();
        for (const destination of pages) {
          const button = nav.locator(".nav-group-items").getByRole("button", { name: destination, exact: true });
          if (destination === "Highlights") {
            await checkHighlights(page, button);
            continue;
          }
          await button.click();
          assert.equal(await button.getAttribute("aria-current"), "page", destination);
          await page.locator(".dashboard-content > *").first().waitFor();
          if (destination === "Journeys") {
            await page.getByRole("tab", { name: "Technical", exact: true }).click();
            const powertrain = page.getByRole("button", { name: "Observed powertrain", exact: true, expanded: false });
            await powertrain.click();
            await page.getByRole("button", { name: "Observed powertrain", exact: true, expanded: true }).waitFor();
            await checkJourneyEdits(page);
          }
          if (destination === "Tyres") {
            const axes = page.locator(".dashboard-content .recharts-yAxis-tick-labels");
            for (const index of [0, 1]) {
              const labels = axes.nth(index).locator(".recharts-cartesian-axis-tick-value");
              await labels.first().waitFor();
              const ticks = await labels.allTextContents();
              assert.ok(ticks.length > 1 && new Set(ticks).size === ticks.length, "Distinct tyre labels even for a 0.01 bar imbalance");
            }
          }
          if (["Insights", "Compare", "Driving", "Tyres", "Quality"].includes(destination)) {
            await page.locator(".dashboard-topbar h1").waitFor();
            await page.screenshot({ path: resolve(output, `rc-${destination.toLowerCase()}.png`), animations: "disabled" });
          }
          if (destination === "Insights") {
            const download = page.waitForEvent("download");
            await page.locator(".share-insight-button:visible").first().click();
            const file = await download;
            assert.equal((await readFile(await file.path())).subarray(1, 4).toString(), "PNG");
          }
          if (destination === "Quality") {
            await page.locator(".coverage-calendar-grid").waitFor();
            assert.equal(await page.locator(".coverage-calendar-grid > *").count(), 3);
          }
          if (destination === "Battery") {
            await page.getByRole("tab", { name: "Observed parked energy", exact: true }).click();
            await page.getByRole("button", { name: /Parked intervals/, expanded: false }).click();
            await page.locator(".parking-table").waitFor();
            await page.getByRole("tab", { name: "Measurements", exact: true }).click();
            await page.locator(".recharts-surface:visible").first().waitFor();
            await page.screenshot({ path: resolve(output, "rc-measurements.png"), animations: "disabled" });
          }
          if (destination === "Replay") {
            await page.getByRole("button", { name: /Start/ }).click();
            await page.locator(".replay-experience").waitFor();
            const pause = page.getByRole("button", { name: "Pause", exact: true });
            if (await pause.isVisible()) await pause.click();
            await page.getByRole("button", { name: "10×", exact: true }).click();
            await page.getByRole("button", { name: "Play", exact: true }).click();
            await pause.click();
            await page.getByRole("slider", { name: "Replay timeline" }).press("ArrowRight");
            await page.getByRole("button", { name: "Back to journeys", exact: true }).click();
          }
          if (destination === "My charts") {
            await page.getByRole("button", { name: "Create the first chart", exact: true }).click();
            await page.getByLabel("Data group").selectOption("daily");
            await page.getByLabel("Title", { exact: true }).fill("Synthetic design validation");
            await page.getByRole("button", { name: "Save chart", exact: true }).click();
            const chart = page.locator(".my-chart-card").filter({ has: page.getByRole("heading", { name: "Synthetic design validation", exact: true }) });
            await chart.getByRole("button", { name: "Edit", exact: true }).click();
            await page.getByLabel("Title", { exact: true }).fill("Edited synthetic design validation");
            await page.getByRole("button", { name: "Save changes", exact: true }).click();
            await page.getByRole("heading", { name: "Edited synthetic design validation", exact: true }).waitFor();
          }
          if (destination === "Report") {
            await page.getByRole("checkbox", { name: "Edited synthetic design validation", exact: true }).check();
            const csvEvent = page.waitForEvent("download");
            await page.getByRole("button", { name: "Export CSV summary", exact: true }).click();
            const csv = await csvEvent;
            assert.match(await readFile(await csv.path(), "utf8"), /record_type/);
            const event = page.waitForEvent("download");
            await page.getByRole("button", { name: /Export report as PDF/ }).click();
            const pdf = await event;
            assert.equal((await readFile(await pdf.path())).subarray(0, 5).toString(), "%PDF-");
          }
        }
      }
      await nav.getByRole("button", { name: "Report", exact: true }).click();
      const modeSwitch = page.locator(".dashboard-topbar .view-mode-switch");
      await modeSwitch.getByRole("button", { name: "Simple", exact: true }).click();
      await modeSwitch.getByRole("button", { name: "Advanced", exact: true }).click();
      assert.equal(await nav.getByRole("button", { name: "Report", exact: true }).getAttribute("aria-current"), "page");
      await checkPortableEdits(page, nav);
    }
    await context.close();
  }
  await writeFile(resolve(output, "advanced-summary.json"), JSON.stringify(results, null, 2));
}

async function checkHighlights(page, button) {
  const originalHeading = await page.locator(".dashboard-topbar h1").innerText();
  await button.click();
  const modal = page.getByRole("dialog", { name: "Your XPENG lifetime highlights" });
  await modal.waitFor();
  assert.equal(await page.locator(".dashboard-topbar h1").innerText(), originalHeading);
  await page.screenshot({ path: resolve(output, "beta23-highlights-dialog.png"), animations: "disabled" });
  const download = page.waitForEvent("download");
  await modal.getByRole("button", { name: "Save image", exact: true }).click();
  const image = await download;
  assert.equal((await readFile(await image.path())).subarray(1, 4).toString(), "PNG");
  await page.keyboard.press("Escape");
  await modal.waitFor({ state: "hidden" });
  await button.click();
  await modal.waitFor();
  await page.mouse.click(4, 4);
  await modal.waitFor({ state: "hidden" });
  assert.ok(await button.evaluate((element) => document.activeElement === element));
  assert.equal(await page.locator(".dashboard-topbar h1").innerText(), originalHeading);
}

async function checkJourneyEdits(page) {
  await page.getByRole("button", { name: "Combine journeys", exact: true }).click();
  const name = page.getByPlaceholder("Group name (optional)");
  await name.fill("Synthetic lunch stop");
  const checkboxes = page.locator(".journey-select-row input");
  await checkboxes.nth(0).check();
  await checkboxes.nth(1).check();
  await page.getByRole("button", { name: "Create group", exact: true }).click();
  const group = page.locator(".journey-group-heading");
  await group.getByRole("heading", { name: "Synthetic lunch stop", exact: true }).waitFor();
  await page.getByRole("tab", { name: /Segment 1/ }).click();
  await page.getByRole("tab", { name: /Segment 1/, selected: true }).waitFor();
  await group.getByRole("button", { name: "Edit", exact: true }).click();
  await name.fill("Synthetic return journey");
  await page.getByRole("button", { name: "Save group", exact: true }).click();
  await group.getByRole("heading", { name: "Synthetic return journey", exact: true }).waitFor();
  await page.locator(".journey-metadata-drawer > summary").click();
  const editor = page.locator(".journey-details-editor");
  await editor.getByRole("button", { name: "Journey details", exact: true, expanded: false }).click();
  await editor.getByLabel("Origin", { exact: true }).fill("Synthetic origin");
  await editor.getByLabel("Destination", { exact: true }).fill("Synthetic destination");
  await editor.getByLabel("Comments", { exact: true }).fill("Synthetic notes for the portable history test.");
  await editor.getByRole("button", { name: "Save details", exact: true }).click();
}

async function checkPortableEdits(page, nav) {
  const vehicle = nav.locator('[data-tutorial="vehicle"] .nav-group-toggle');
  if (await vehicle.getAttribute("aria-expanded") === "false") await vehicle.click();
  await nav.getByRole("button", { name: "My XPENG", exact: true }).click();
  await page.getByRole("tab", { name: "Reminders", exact: true }).click();
  const manager = page.locator(".reminder-manager");
  await manager.getByPlaceholder("Reminder title").fill("Synthetic maintenance");
  await manager.locator('input[type="date"]').fill("2027-01-15");
  await manager.getByRole("button", { name: "Add reminder", exact: true }).click();
  const reminder = manager.locator("article").filter({ hasText: "Synthetic maintenance" });
  await reminder.getByRole("button", { name: "Complete", exact: true }).click();
  await reminder.getByRole("button", { name: "Reopen", exact: true }).waitFor();
  await nav.getByRole("button", { name: "Data", exact: true }).click();
  const event = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export current history", exact: true }).click();
  const portable = await event;
  const history = resolve(output, "synthetic-edits.xpeng");
  await portable.saveAs(history);
  page.once("dialog", (dialog) => dialog.accept());
  await page.locator(".data-actions .secondary-action input").setInputFiles(history);
  await page.locator(".dashboard-progress").waitFor({ state: "hidden", timeout: 60000 });
  const group = nav.locator('[data-tutorial="tools"] .nav-group-toggle');
  if (await group.getAttribute("aria-expanded") === "false") await group.click();
  if (await vehicle.getAttribute("aria-expanded") === "false") await vehicle.click();
  await nav.getByRole("button", { name: "My XPENG", exact: true }).click();
  await page.getByRole("tab", { name: "Reminders", exact: true }).click();
  await reminder.getByRole("button", { name: "Reopen", exact: true }).click();
  await reminder.getByRole("button", { name: "Complete", exact: true }).waitFor();
  await reminder.getByRole("button", { name: "Remove", exact: true }).click();
  await reminder.waitFor({ state: "detached" });
  await nav.getByRole("button", { name: "My charts", exact: true }).click();
  await page.getByRole("heading", { name: "Edited synthetic design validation", exact: true }).waitFor();
  const driving = nav.locator('[data-tutorial="driving"] .nav-group-toggle');
  if (await driving.getAttribute("aria-expanded") === "false") await driving.click();
  await nav.getByRole("button", { name: "Journeys", exact: true }).click();
  await page.locator(".record-list").getByRole("button", { name: /Synthetic return journey/ }).click();
  const groupDetail = page.locator(".journey-group-heading");
  await groupDetail.getByRole("heading", { name: "Synthetic return journey", exact: true }).waitFor();
  const drawer = page.locator(".journey-metadata-drawer");
  if (await drawer.getAttribute("open") === null) await drawer.locator("summary").click();
  const editor = drawer.locator(".journey-details-editor");
  const toggle = editor.locator("button[aria-expanded]");
  if (await toggle.getAttribute("aria-expanded") === "false") await toggle.click();
  assert.equal(await editor.locator("textarea").inputValue(), "Synthetic notes for the portable history test.");
  await page.locator(".search-trigger:visible").click();
  const search = page.getByRole("dialog", { name: "Search", exact: true });
  await search.getByRole("combobox").fill("synthetic return journey");
  await search.getByRole("option", { name: /Synthetic return journey/ }).waitFor();
  await search.getByRole("combobox").press("Enter");
  await search.waitFor({ state: "hidden" });
  await groupDetail.getByRole("heading", { name: "Synthetic return journey", exact: true }).waitFor();
  page.once("dialog", (dialog) => dialog.accept());
  await groupDetail.getByRole("button", { name: "Ungroup", exact: true }).click();
  await page.locator(".period-bar").getByRole("button", { name: "All", exact: true }).click();
  await page.locator(".is-journey-group").waitFor({ state: "detached" });
  assert.equal(await page.locator(".record-list button").count(), sevenDays.length);
}

async function checkRedesignWidths(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await context.route("**/*", (route) => route.request().url().startsWith(url) ? route.continue() : route.abort());
  await load(page, "/", "simple", sevenDays, true);
  const compactPicker = page.locator("select[name=dashboard-navigation]");
  const modeControl = page.locator(".dashboard-topbar .view-mode-switch");
  const headings = { overview: "Home", journeys: "Journeys", charging: "Charging", battery: "Battery", data: "Data" };
  const groups = { journeys: "driving", charging: "energy", battery: "energy", data: "tools" };
  let tested = 0;
  for (const [width, height] of [[320, 800], [360, 800], [390, 844], [768, 1024], [1024, 768], [1440, 900], [1920, 1080], [844, 390]]) {
    await page.setViewportSize({ width, height });
    for (const mode of ["Simple", "Advanced"]) {
      await modeControl.getByRole("button", { name: mode, exact: true }).click();
      const screens = mode === "Simple"
        ? [["overview", "Overview"], ["journeys", "Journeys"], ["charging", "Charging"], ["battery", "Battery"], ["myCar", "My Car"]]
        : Object.entries(headings);
      for (const [id, label] of screens) {
        if (mode === "Advanced" && width <= 1050) {
          await compactPicker.selectOption(id);
        } else {
          if (mode === "Advanced" && groups[id]) {
            const toggle = page.locator(`[data-tutorial="${groups[id]}"] .nav-group-toggle`);
            if (await toggle.getAttribute("aria-expanded") === "false") await toggle.click();
          }
          await clickNav(page, label, mode === "Simple" && width <= 1050);
        }
        await page.locator(".dashboard-content").waitFor();
        const sizes = await page.evaluate(() => [document.documentElement.clientWidth, document.documentElement.scrollWidth]);
        assert.ok(sizes[1] <= sizes[0], `${mode} ${id} at ${width} × ${height} fits horizontally (${sizes.join("/")})`);
        tested++;
      }
    }
  }
  console.log(`Redesign viewport checks passed (${tested} page/width combinations).`);
  await context.close();
}

async function checkChargeFeedback(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
  await context.route("**/*", (route) => route.request().url().startsWith(url) ? route.continue() : route.abort());
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.testChargeMessages = [];
    const LocalWorker = window.Worker;
    window.Worker = class extends LocalWorker {
      postMessage(message, options) {
        if (message.type !== "load_details" || !message.request.chargeIds.length) return super.postMessage(message, options);
        window.testChargeMessages.push({
          send: () => super.postMessage(message, options),
          failTransport: () => this.dispatchEvent(new Event("error")),
          fail: () => this.dispatchEvent(new MessageEvent("message", { data: {
            type: "details_loaded", requestId: message.requestId, details: { charges: message.request.chargeIds.map((chargeId) => ({ chargeId, detailLoadFailed: true })) },
          } })),
        });
      }
    };
  });
  await load(page, "/", "simple", sevenDays, true);
  assert.ok(await page.locator(".simple-metric-value").first().evaluate((element) => getComputedStyle(element).animationName === "none"));
  assert.ok(await page.locator(".pd-vehicle-charge i").evaluate((element) => getComputedStyle(element).animationName === "none"));
  await clickNav(page, "Charging");
  const feedback = page.locator(".charge-chart-state");
  const waiting = feedback.getByRole("status").filter({ hasText: "Preparing the readings for this session" });
  await waiting.waitFor();
  const before = await feedback.boundingBox();
  assert.equal(await feedback.locator(".chart-wrap").count(), 0);
  await page.waitForFunction(() => window.testChargeMessages.length === 1);
  await page.evaluate(() => window.testChargeMessages.shift().send());
  await feedback.locator(".recharts-line-curve").nth(1).waitFor({ state: "attached" });
  const after = await feedback.boundingBox();
  assert.equal(before.height, after.height);
  assert.equal(await feedback.locator(".chart-wrap").evaluate((plot) => getComputedStyle(plot).animationName), "none");
  await page.locator(".simple-history li button").nth(2).click();
  await waiting.waitFor();
  assert.equal(await feedback.locator(".chart-wrap").count(), 0);
  await page.waitForFunction(() => window.testChargeMessages.length === 1);
  await page.evaluate(() => window.testChargeMessages.shift().fail());
  await feedback.getByRole("status").filter({ hasText: "The readings for this session could not be opened" }).waitFor();
  assert.equal(await waiting.count(), 0);
  assert.equal(await feedback.locator(".chart-wrap").count(), 0);
  await page.locator(".simple-history li button").nth(4).click();
  await waiting.waitFor();
  await page.waitForFunction(() => window.testChargeMessages.length === 1);
  await page.evaluate(() => window.testChargeMessages.shift().failTransport());
  await feedback.getByRole("status").filter({ hasText: "The readings for this session could not be opened" }).waitFor();
  assert.equal(await waiting.count(), 0);

  await page.locator(".simple-history li button").nth(5).click();
  await feedback.getByRole("status").filter({ hasText: "The readings for this session could not be opened" }).waitFor();
  assert.equal(await page.evaluate(() => window.testChargeMessages.length), 0);
  console.log("Session loading, stale-chart removal, fixed layout, worker failures and reduced motion passed.");
  await context.close();
}

async function checkOverviewCoverage(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await context.route("**/*", (route) => route.request().url().startsWith(url) ? route.continue() : route.abort());
  const wideHistory = [0, 15, 30, 45, 59].map((days) => ({
    name: `synthetic-range-${days}.zip`, mimeType: "application/zip", buffer: fixture(54, 41, fixtureUtc + days * 86_400),
  }));
  await load(page, "/", "simple", wideHistory, true);
  await page.locator(".period-bar").getByRole("button", { name: "All", exact: true }).click();
  const chart = page.getByRole("group", { name: "Distance by day" });
  const toggle = chart.getByRole("button", { name: "Full period", exact: true });
  await chart.getByText(/3 days with data/).waitFor();
  const total = await page.locator(".simple-big").innerText();
  await toggle.click();
  await chart.getByText(/5 days with data/).waitFor();
  assert.equal(await page.locator(".simple-big").innerText(), total);
  await chart.locator("circle.recharts-line-dot").nth(4).waitFor({ state: "attached" });
  await page.screenshot({ path: resolve(output, "beta23-overview-full-period.png"), animations: "disabled" });
  await toggle.click();
  await page.locator(".period-bar").getByRole("button", { name: "Custom", exact: true }).click();
  await page.locator(".period-bar input[type=date]").last().fill("2026-12-20");
  await chart.getByText(/2 days with data/).waitFor();
  assert.equal(await toggle.count(), 0);
  await context.close();
}

async function checkPublishedUpgrade(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "en-GB" });
  try {
    // Routing disables Chromium's HTTP cache. This page receives synthetic data only.
    const external = new Set();
    context.on("request", (request) => {
      const target = new URL(request.url());
      if (/^https?:$/.test(target.protocol) && target.origin !== url) external.add(target.origin);
    });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const version = page.locator(".sidebar-version");
    const persisted = () => page.evaluate(async prefix => {
      let phase = "opening the database", deadline;
      const timeout = new Promise((_, reject) => {
        deadline = setTimeout(() => reject(new Error("Timed out " + phase)), 15000);
      });
      const readHistory = async () => {
        // Match persistent-history.js: finish the transaction before reading the Blob.
        const item = await new Promise((resolve, reject) => {
          const open = indexedDB.open(prefix+"xpeng-analytics-local", 1);
          open.onupgradeneeded = () => open.transaction.abort();
          open.onblocked = () => reject(new Error("Blocked while reading the persisted history"));
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const db = open.result;
            phase = "reading the active record";
            const tx = db.transaction("history");
            const request = tx.objectStore("history").get("active");
            tx.onabort = () => { db.close(); reject(tx.error); };
            tx.oncomplete = () => { db.close(); resolve(request.result); };
          };
        });
        if (!item) return null;
        phase = "reading stored bytes";
        const bytes = await item.blob.arrayBuffer();
        phase = "hashing stored bytes";
        const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
        return { bytes: item.blob.size, historyVersion: item.historyVersion, archiveDigest: Array.from(hash).join(",") };
      };
      try { return await Promise.race([readHistory(), timeout]); }
      finally { clearTimeout(deadline); }
    }, upgradeStaging?"staging.":"");
    page.on("dialog", dialog => {
      if (/^Does synthetic-.*zip belong to the same physical vehicle/.test(dialog.message())) return dialog.accept();
      errors.push(dialog.message());
      return dialog.dismiss();
    });
    serveStable = true;
    await load(page, "/", null, sevenDays, true);
    assert.ok((await version.innerText()).includes(upgradeStaging ? "v3.0.5" : "v2.8.0"));
    await page.getByRole("button", { name: "Add more data", exact: true }).click();
    await page.getByRole("checkbox", { name: /Remember this history on this device/ }).check();
    // The disabled button is already visible before the first write. Opening a
    // missing database from the probe would prevent the app creating its store.
    await page.waitForFunction(() => document.querySelector(".persistent-history-panel .danger-link:enabled"));
    await page.waitForFunction(prefix => window.localStorage.getItem(prefix+"xpeng-analytics.remember-history") === "1", upgradeStaging?"staging.":"");
    const originalEntry = await page.locator("script[type=module][src]").first().getAttribute("src");
    const before = await persisted();
    assert.ok(before?.bytes > 0);
    assert.equal(before.historyVersion, 8);
    await page.getByRole("checkbox", { name: /Remind me to add new data/ }).check();
    await page.locator(".persistent-history-panel select").selectOption("15");

    // Same port and browser context retain IndexedDB, localStorage and cached hashed assets.
    serveStable = false;
    await page.goto(url);
    await page.locator(".dashboard-shell").waitFor({ timeout: 60000 });
    assert.ok((await version.innerText()).includes("v"+APP_VERSION));
    await page.locator("#motion[open] .pd-dialog-close").click();
    assert.deepEqual(await persisted(), before, "Automatic restore must preserve the same saved bytes");
    const reminder = await page.evaluate(prefix => [
      localStorage.getItem(prefix+"xpeng-analytics.import-reminder"),
      localStorage.getItem(prefix+"xpeng-analytics.import-reminder-days"),
    ], upgradeStaging?"staging.":"");
    assert.deepEqual(reminder, ["1", "15"]);
    await page.getByRole("button", { name: "Add more data", exact: true }).click();
    const later = { name: "synthetic-rc-addition.zip", mimeType: "application/zip", buffer: fixture(54, 41, fixtureUtc + 8 * 86_400) };
    await page.locator(".dashboard-upload input").setInputFiles([sevenDays[0], later]);
    await page.locator(".import-history strong").filter({ hasText: "synthetic-rc-addition.zip" }).waitFor();
    await page.locator(".dashboard-progress").waitFor({ state: "hidden", timeout: 60000 });
    assert.equal(await page.locator(".import-history strong").count(), 9);
    const updated = await persisted();
    assert.notEqual(updated?.archiveDigest, before.archiveDigest);
    assert.equal(updated.historyVersion, 8);

    serveStable = true;
    await page.goto(url);
    await page.locator(".dashboard-shell").waitFor({ timeout: 60000 });
    assert.ok((await version.innerText()).includes(upgradeStaging ? "v3.0.5" : "v2.8.0"));
    await page.getByRole("button", { name: "Add more data", exact: true }).click();
    await page.locator(".import-history strong").filter({ hasText: "synthetic-rc-addition.zip" }).waitFor();
    assert.equal(await page.locator(".import-history strong").count(), 9);
    assert.deepEqual(await persisted(), updated);
    const cacheHit = await page.evaluate((entry) => performance.getEntriesByName(new URL(entry, location.href).href)
      .some((resource) => resource.transferSize === 0 && resource.decodedBodySize > 0), originalEntry);
    assert.ok(cacheHit, "The returning stable build should reuse its cached main module");
    assert.deepEqual([...external], []);
    assert.deepEqual(errors, []);
    console.log("Stable → candidate → stable passed with cached assets, untouched restore, reminder and a deduplicated incremental import.");
  } finally {
    serveStable = false;
    await context.close();
  }
}

const targets = process.argv.slice(2);
try {
  for (const name of targets.length ? targets : ["chrome", "edge", "firefox"]) {
    const browser = name === "firefox" ? await firefox.launch() : await chromium.launch(name==="chromium"?{}:{ channel: name === "edge" ? "msedge" : "chrome" });
    try {
      if (process.env.XPENG_ONLY_UPGRADE === "1") {
        assert.ok(stable, "Set XPENG_STABLE_DIST to the built stable dist directory");
        await checkPublishedUpgrade(browser);
        continue;
      }
      if (stable && name === "chrome") await checkPublishedUpgrade(browser);
      await check(browser, name);
      await check(browser, name, true);
      if (name === "chrome") {
        await checkChargeFeedback(browser);
        await checkOverviewCoverage(browser);
        await compareAdvanced(browser);
        await checkRedesignWidths(browser);
      }
      console.log(`${name} desktop and mobile-width dashboard checks passed.`);
    } finally { await browser.close(); }
  }
} finally { await new Promise((done) => server.close(done)); }
