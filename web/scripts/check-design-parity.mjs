import { execFile, fork } from "node:child_process";
import { createHash } from "node:crypto";
import { openAsBlob } from "node:fs";
import { mkdtemp, realpath, rm, stat, symlink, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";

const exec = promisify(execFile);
const script = fileURLToPath(import.meta.url);
const candidateRoot = fileURLToPath(new URL("../../", import.meta.url));
const approvedBaseline = "9c73eab";
const ms = (value) => Math.round(value / 10) * 10;
const mb = (value) => Math.ceil(value / 1024 / 16) * 16;
const asArray = (value) => Array.isArray(value) ? value : [];
const digest = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

async function hydrateCurves(engine, state, charges) {
  const missingByMonth = new Map();
  for (const charge of charges) {
    if (charge.detailLoaded !== false || charge.personalCurve || !["AC", "DC"].includes(charge.chargeType)) continue;
    const month = String(charge.date).slice(0, 7);
    if (!missingByMonth.has(month)) missingByMonth.set(month, []);
    missingByMonth.get(month).push(charge.chargeId);
  }
  const updates = new Map();
  for (const chargeCurveIds of missingByMonth.values()) {
    const response = await engine.loadRecordDetails(state, { chargeCurveIds });
    for (const { chargeId, ...summary } of response.chargeCurves ?? []) updates.set(chargeId, summary);
  }
  return charges.map((charge) => updates.has(charge.chargeId) ? { ...charge, ...updates.get(charge.chargeId) } : charge);
}

async function analyse(root, historyPath) {
  const module = (name) => import(pathToFileURL(join(root, "web", "src", name)).href);
  const engine = await module("engine/native-engine.js");
  const simple = await module("simple-dashboard-model.js");
  const { ownershipMaps } = await module("ownership-metadata.js");
  const { inDateRange } = await module("dashboard-metrics.js");
  const { comparePeriods, comparisonDefaults } = await module("period-comparison.js");
  const { buildChargeComparison, buildPersonalChargeCurve, filterPersonalCharges } = await module("charging-lab.js");
  const { estimateCharging, observedChargingEfficiency } = await module("charging-calculator.js");
  const { buildChargingSimulationProfile } = await module("charging-simulation-export.js");
  const { buildConsumptionCurve } = await module("consumption-curve.js");
  const { batteryLifetime } = await module("personal-ev-analytics.js");
  const { simulateRange } = await module("range-simulator.js");
  const { buildJourneyGroupView } = await module("journey-groups.js");
  const { buildChargingCsv, buildJourneysCsv, buildOwnershipCsv } = await module("ownership-export.js");
  const { downloadReportPdf } = await module("report-pdf.js");
  const { translator } = await module("i18n.js");
  let started = performance.now();
  const source = await openAsBlob(historyPath);
  const state = await engine.importHistory(source);
  const snapshot = engine.buildSnapshot(state);
  const openMs = ms(performance.now() - started);
  const { generatedAtUtc, ...stableSnapshot } = snapshot;
  const firstJourney = snapshot.journeys?.[0]?.journeyId;
  const sampleCharges = ["AC", "DC"].map((type) => snapshot.charges?.find((row) => row.chargeType === type)?.chargeId).filter(Boolean);
  started = performance.now();
  const details = await engine.loadRecordDetails(state, {
    journeyIds: firstJourney ? [firstJourney] : [],
    chargeIds: sampleCharges,
    chargeCurveIds: sampleCharges,
  });
  const detailMs = ms(performance.now() - started);
  const allCharges = await hydrateCurves(engine, state, asArray(snapshot.charges));
  const periods = ["7", "30", "all"];
  const dates = asArray(snapshot.daily).map(({ date }) => date).filter(Boolean).sort();
  const end = dates.at(-1), min = dates[0];
  const custom = comparisonDefaults(min, end);
  const maps = ownershipMaps(snapshot.ownership);
  const groupView = buildJourneyGroupView(snapshot);
  const availability = {};
  const measurements = {};
  for (const [label, period, customRange] of periods.map((key) => [key, key, undefined]).concat([["custom", "custom", custom.b]])) {
    const model = simple.simplePeriodModel(snapshot, period, end, customRange);
    const { daily, charges, range, health } = model;
    const capacity = health.capacityMedianKwh;
    const totals = simple.chargingCosts(charges, maps);
    const charging = {};
    for (const type of ["AC", "DC"]) {
      const selected = filterPersonalCharges(allCharges.filter((entry) => inDateRange(entry.date, range)), { type });
      const { curve, coverage, contributingSessions } = buildPersonalChargeCurve(selected);
      const scenario = { start: 20, target: 80, chargerKw: type === "AC" ? 11 : 150, price: .25,
        capacityKwh: capacity, efficiencyPct: observedChargingEfficiency(selected), curve, coverage };
      charging[type] = {
        curve, coverage,
        historical: estimateCharging(scenario),
        fixed: estimateCharging({ ...scenario, efficiencyPct: scenario.efficiencyPct ?? 90, mode: "manual" }),
        export: buildChargingSimulationProfile({ type, ...scenario, currency: "EUR", selection: {} }),
      };
      if (label === "all") availability[`curve${type}`] = contributingSessions > 0;
    }
    const journeys = asArray(snapshot.journeys).filter((entry) => inDateRange(entry.date, range));
    const detail = Object.fromEntries(Object.entries(model).filter(([field]) => !["daily", "charges", "battery", "temperatureSessions"].includes(field)));
    measurements[label] = digest({
      detail,
      journeys: journeys.length,
      charges: charges.length,
      daily,
      cost: { totals: [...totals.totals], priced: totals.priced, unitRate: totals.unitRate },
      charging,
      lifetime: batteryLifetime(snapshot, range, capacity),
      rangeEstimate: simulateRange({ start: 80, reserve: 10, capacity, consumption: model.consumption, adjustment: 0 }),
      consumptionBands: buildConsumptionCurve(asArray(snapshot.driving?.contexts).filter((entry) => inDateRange(entry.date, range))),
    });
  }

  const firstPendingConsumption = snapshot.driving?.pendingConsumptionMonths?.[0];
  const firstPendingExposure = snapshot.quality?.pendingExposureMonths?.[0];
  const consumption = firstPendingConsumption ? await engine.loadConsumptionMonth(state, firstPendingConsumption) : [];
  const exposure = firstPendingExposure ? await engine.loadConsumptionMonth(state, firstPendingExposure, "batteryExposure") : [];

  const report = await downloadReportPdf({ data: snapshot, locale: "en", t: translator("en"),
    startDate: custom.b.start, endDate: custom.b.end, includeMaps: false, energyPrice: .25, currency: "EUR" });
  // PDF metadata includes the wall clock. Validate structure and compare the
  // source metrics and options, while the synthetic PDF suite tests rendering.
  const reportAvailable = new TextDecoder().decode(report.subarray(0, 4)) === "%PDF";
  availability.journeyDetails = asArray(details.journeys).length > 0;
  availability.chargeDetails = asArray(details.charges).length > 0;
  availability.consumptionCurve = buildConsumptionCurve(asArray(snapshot.driving?.contexts)).length > 0 || consumption.length > 0;
  availability.thermalExposure = asArray(snapshot.battery?.daily).some((entry) => entry.temperatureSeconds > 0) || exposure.some((entry) => entry.temperatureSeconds > 0);
  availability.periodReportPdf = reportAvailable;
  const { a, b, differences } = comparePeriods(snapshot, custom.a, custom.b);
  // Calendar offsets and gap markers have a dedicated synthetic regression.
  // Compare the period totals independently of those intentional chart changes.
  const comparablePeriod = ({ daily, ...totals }) => totals;
  const { maxRSS } = process.resourceUsage();
  return {
    checks: {
      historyVersion: digest(state.sourceHistoryVersion),
      nativeSnapshot: digest(stableSnapshot),
      periods: digest(measurements),
      periodComparison: digest({ a: comparablePeriod(a), b: comparablePeriod(b), differences }),
      journeyGroups: digest(groupView.groups),
      journeyAndChargeDetails: digest(details),
      deferredConsumptionAndExposure: digest({ consumption, exposure }),
      chargingComparison: digest(buildChargeComparison(details.charges)),
      journeyCsv: digest(buildJourneysCsv(snapshot.journeys, snapshot.ownership)),
      chargingCsv: digest(buildChargingCsv(snapshot.charges, snapshot.ownership)),
      ownershipCsv: digest(buildOwnershipCsv(snapshot)),
      periodReport: digest({ reportAvailable, result: measurements.custom }),
    },
    available: availability,
    measurements: { openMs, sampleDetailMs: detailMs, peakRssUpperMiB: mb(maxRSS) },
  };
}

function runVariant(root, historyPath) {
  return new Promise((accept, reject) => {
    const worker = fork(script, [], { stdio: ["ignore", "ignore", "ignore", "ipc"], env: { ...process.env, TZ: "Europe/Lisbon" } });
    let response;
    worker.on("message", (value) => { response = value; });
    worker.once("error", reject);
    worker.once("exit", (code) => {
      if (code !== 0 || !response?.checks) reject(new Error("variant_failed"));
      else accept(response);
    });
    worker.send({ root, historyPath });
  });
}

async function compare(historyPath) {
  if (!historyPath || !isAbsolute(historyPath) || extname(historyPath).toLowerCase() !== ".xpeng") throw new Error("invalid_history_path");
  historyPath = await realpath(resolve(historyPath));
  const location = relative(await realpath(candidateRoot), historyPath);
  if (location === "" || (!isAbsolute(location) && location !== ".." && !location.startsWith(`..${sep}`))) throw new Error("invalid_history_path");
  if (!(await stat(historyPath)).isFile()) throw new Error("invalid_history_path");
  const baseline = await mkdtemp(join(tmpdir(), "xpeng-design-parity-"));
  const dependencies = join(baseline, "web", "node_modules");
  try {
    const archive = join(baseline, "baseline.tar");
    await exec("git", ["archive", "--output", archive, approvedBaseline, "web/src", "web/package.json"], { cwd: candidateRoot });
    await exec("tar", ["-xf", archive, "-C", baseline]);
    await symlink(join(candidateRoot, "web", "node_modules"), dependencies, "junction");
    const before = await runVariant(baseline, historyPath);
    const after = await runVariant(candidateRoot, historyPath);
    const checks = Object.fromEntries(Object.entries(before.checks).map(([field, value]) => [field, value === after.checks[field]]));
    const sameAvailability = Object.keys(before.available).every((key) => before.available[key] === after.available[key]);
    const pass = Object.values(checks).every(Boolean) && sameAvailability && before.available.periodReportPdf;
    console.log(JSON.stringify({ pass, checks, sameAvailability, available: after.available,
      baseline: before.measurements, candidate: after.measurements }, null, 2));
    return pass;
  } finally {
    try { await unlink(dependencies); } catch (error) { if (error.code !== "ENOENT") throw error; }
    await rm(baseline, { recursive: true, force: true });
  }
}

if (process.send) {
  process.once("message", ({ root, historyPath }) => {
    analyse(root, historyPath).then((result) => process.send(result, () => process.disconnect()), () => {
      process.exitCode = 1;
      process.disconnect();
    });
  });
} else {
  try {
    if (process.argv.length !== 3 || !(await compare(process.argv[2]))) process.exitCode = 1;
    if (process.argv.length !== 3) console.error("Usage: node web/scripts/check-design-parity.mjs <absolute .xpeng path outside this checkout>");
  } catch {
    console.error("Local parity check could not run. Verify the absolute file path, Node, Git, tar, and installed web dependencies.");
    process.exitCode = 1;
  }
}
