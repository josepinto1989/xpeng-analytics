import assert from "node:assert/strict";
import { stationaryDays } from "../src/engine/native-engine.js";
import { initialDashboardMode, pageForMode, readPreference, simplePages } from "../src/dashboard-preferences.js";
import { consumptionForDays, dashboardPeriod, estimatedRangeFor, efficiencyForCharges, comparedWithTypical, shiftDay } from "../src/dashboard-metrics.js";
import { chargingCosts, coveredPreviousPeriod, simpleDistanceSeries, simplePeriodModel, observedEnergy } from "../src/simple-dashboard-model.js";
import { distanceValue, consumptionValue, pressureValue, speedValue, temperatureValue } from "../src/units.js";
import { ownershipMaps } from "../src/ownership-metadata.js";
import { translator } from "../src/i18n.js";

const storage = (entries) => ({ getItem: (key) => entries[key] ?? null });
assert.equal(initialDashboardMode(storage({})), "simple");
assert.equal(initialDashboardMode(storage({ "xpeng-analytics-tutorial-v1": "complete" })), "advanced");
assert.equal(initialDashboardMode(storage({ "xpeng-analytics-view-mode": "simple", "xpeng-analytics-tutorial-v1": "complete" })), "simple");
assert.equal(readPreference("units", ["metric", "imperial"], "metric", { getItem() { throw new Error(); } }), "metric");
assert.equal(pageForMode("journeys", "advanced"), "journeys");
assert.equal(pageForMode("charging", "simple"), "charging");
assert.equal(pageForMode("ownership", "simple"), "myCar");
assert.equal(pageForMode("myCar", "advanced", "ownership"), "ownership");
assert.equal(pageForMode("insights", "simple", "battery"), "battery");
assert.deepEqual(simplePages, ["overview", "journeys", "charging", "battery", "myCar"]);
assert.deepEqual(dashboardPeriod("custom", "", { start: "2026-03-03", end: "2026-03-01" }), { start: "2026-03-01", end: "2026-03-03" });
assert.deepEqual(dashboardPeriod("7", "2026-03-03"), { start: "2026-02-25", end: "2026-03-03" });

const daily = [{ date: "2026-03-01", distanceKm: 100, netEnergyKwh: 20 }];
const charges = [{ date: "2026-03-01", chargeId: "1", batteryEnergyKwh: 30, wallEnergyKwh: 40 }];
const data = { daily, charges, battery: { history: [{ date: "2026-03-01", capacityKwh: 72 }] } };
const model = simplePeriodModel(data, "all");
assert.equal(model.consumption, consumptionForDays(daily));
assert.equal(model.efficiency, efficiencyForCharges(charges));
assert.equal(model.estimatedRange, estimatedRangeFor(72, 20));
assert.equal(model.estimatedRange, 360);
assert.equal(model.previousDistance, null);
assert.equal(simplePeriodModel({}, "all").estimatedRange, null);
assert.equal(simplePeriodModel({}, "all").chargedEnergy, null);
assert.equal(consumptionForDays([{ distanceKm: 100, netEnergyKwh: null }]), null);
assert.equal(efficiencyForCharges([{ batteryEnergyKwh: null, wallEnergyKwh: 40 }]), null);
assert.equal(distanceValue(100, "imperial").toFixed(2), "62.14");
assert.equal(consumptionValue(20, "imperial").toFixed(2), "3.11");
for (const missing of [null, undefined, "", " ", NaN, Infinity, false]) {
  assert.equal(distanceValue(missing, "imperial"), null);
  assert.equal(consumptionValue(missing), null);
  assert.equal(speedValue(missing), null);
  assert.equal(temperatureValue(missing, "imperial"), null);
  assert.equal(pressureValue(missing, "psi"), null);
}
assert.equal(distanceValue("0", "imperial"), 0);
assert.equal(speedValue(0), 0);
assert.equal(temperatureValue(0, "imperial"), 32);
assert.equal(pressureValue("250"), 2.5);
assert.equal(consumptionValue(0), 0);
assert.equal(consumptionValue(0, "imperial"), null);
assert.equal(translator("pt-PT")("v3MyCar"), "O meu carro");
assert.equal(translator("en")("v3MyCar"), "My Car");

const prices = ownershipMaps({ activeTariffId: "home", tariffs: [
  { id: "home", name: "Home", pricePerKwh: .2, currency: "EUR", category: "all" },
  { id: "away", name: "Away", pricePerKwh: .3, currency: "GBP", category: "work" },
], chargeCategories: [{ id: "2", category: "work" }] });
assert.equal(chargingCosts(charges, prices).totals.get("EUR"), 8);
assert.equal(chargingCosts(charges, prices).unitRate.amount, 8 / 30);
assert.equal(chargingCosts([{ ...charges[0], wallEnergyKwh: null }], prices).totals.size, 0);
assert.equal(chargingCosts([...charges, { ...charges[0], chargeId: "2" }], prices).totals.size, 2);
assert.equal(chargingCosts([...charges, { ...charges[0], chargeId: "2" }], prices).unitRate, null);
const sessions = Array.from({ length: 5 }, (_, i) => ({ chargeId: i, chargeType: i === 3 ? "DC" : "AC",
  durationMinutes: 10 + i, startedAtUtc: `2026-03-0${i + 1}T12:00:00Z` }));
assert.deepEqual(comparedWithTypical(sessions[4], sessions, "durationMinutes", "chargeId", "chargeType"), { value: 11, count: 3 });
assert.equal(comparedWithTypical(sessions[3], sessions, "durationMinutes", "chargeId", "chargeType"), null);
const compared = simplePeriodModel({ daily: [
  { date: "2026-03-01", distanceKm: 50, netEnergyKwh: 10 },
  { date: "2026-03-02", distanceKm: 80, netEnergyKwh: 12 },
] }, "custom", "2026-03-02", { start: "2026-03-02", end: "2026-03-02" });
assert.equal(compared.consumption, 15);
assert.equal(compared.previousConsumption, 20);
assert.equal(compared.previousDistance, 50);
const calendarHistory = [
  { date: "2026-03-01", distanceKm: 20, netEnergyKwh: 4 },
  { date: "2026-03-04", distanceKm: 70, netEnergyKwh: 14 },
  { date: "2026-03-06", distanceKm: 100, netEnergyKwh: 20 },
];
const calendarRange = { start: "2026-03-04", end: "2026-03-06" };
const calendarModel = simplePeriodModel({ daily: calendarHistory }, "custom", undefined, calendarRange);
assert.deepEqual(coveredPreviousPeriod(calendarHistory, calendarRange, calendarModel.daily), {
  start: "2026-03-01", end: "2026-03-03",
});
assert.equal(calendarModel.previousDistance, 20);
assert.equal(coveredPreviousPeriod(calendarHistory, {}, calendarModel.daily), null);
assert.equal(coveredPreviousPeriod(calendarHistory.slice(1), calendarRange, calendarModel.daily), null);
const parked = simplePeriodModel({ battery: { parking: [
  { startedAtUtc: "2026-03-01T10:00:00Z", durationHours: 8, coveragePct: 60, socLossPerDay: 2, energyKwh: 0.4, observedSeconds: 100 },
  { startedAtUtc: "2026-03-01T20:00:00Z", durationHours: 10, coveragePct: 1, socLossPerDay: 22, energyKwh: 0, observedSeconds: 0 },
] } }, "all");
assert.equal(parked.parkedLossPerDay, 2);
assert.equal(parked.parkedSamples, 1);
assert.equal(parked.parkedEnergy, 0.4);
assert.equal(simplePeriodModel({}, "all").parkedLossPerDay, null);
const observations = Array.from({ length: 95 }, (_, index) => ({ date: shiftDay("2026-01-01", index), distanceKm: 20, netEnergyKwh: 3 }));
const selectedRange = { start: "2026-01-04", end: "2026-03-08" };
const compactChart = simpleDistanceSeries(observations, selectedRange);
assert.equal(compactChart.start, "2026-02-07");
assert.equal(compactChart.end, selectedRange.end);
assert.equal(compactChart.recordedDays, 30);
assert.equal(compactChart.canExpand, true);
const expandedChart = simpleDistanceSeries(observations, selectedRange, true);
assert.equal(expandedChart.start, selectedRange.start);
assert.equal(expandedChart.end, selectedRange.end);
assert.equal(expandedChart.rows.length, 64);
const sparseChart = simpleDistanceSeries([observations[9], observations[0]], {});
assert.equal(sparseChart.canExpand, false);
assert.equal(sparseChart.recordedDays, 2);
assert.equal(sparseChart.rows[8].distanceKm, null);
const groupedChart = simpleDistanceSeries(observations, {}, true);
assert.equal(groupedChart.resolution, 7);
assert.equal(groupedChart.rows.reduce((total, row) => total + row.distanceKm, 0), 95 * 20);
assert.equal(groupedChart.rows.at(-1).end, observations.at(-1).date);
assert.equal(simpleDistanceSeries([], selectedRange), null);
const readings = [
  { ...observations[4], netEnergyKwh: -1, gapCount: 1 },
  { ...observations[3], netEnergyKwh: null },
  { ...observations[1], netEnergyKwh: 0 },
  observations[0],
];
const series = simpleDistanceSeries(readings, {});
assert.equal(series.hasGaps, true);
assert.equal(series.recordedDays, 4);
assert.deepEqual(series.rows.map(d => d.netEnergyKwh), [3, 0, null, null, -1]);
assert.deepEqual(series.rows.map(d => d.distanceKm), [20, 20, null, 20, 20]);
assert.deepEqual(series.rows.map(d => d.consumptionKwh100), [15, 0, null, null, -5]);
const weekly = simpleDistanceSeries([...readings, observations.at(-1)], {}, true);
assert.equal(weekly.rows[0].consumptionKwh100, 2 / 60 * 100);
assert.deepEqual(observedEnergy(readings, "netEnergyKwh"), { energyKwh: 2, count: 3 });
assert.deepEqual(observedEnergy(readings, "unavailable"), { energyKwh: null, count: 0 });
for (const n of [7, 15, 30, 60, 90]) {
  const range = { start: observations.at(-n).date, end: observations.at(-1).date };
  const result = simpleDistanceSeries(observations, range, true);
  assert.equal(result.recordedDays, n);
  assert.deepEqual(result.rows.map(d => d.date), observations.slice(-n).map(d => d.date));
  assert(result.rows.every(d => d.netEnergyKwh === 3 && d.consumptionKwh100 === 15));
}
console.log("Simple Mode preferences, navigation, shared calculations, translations and incomplete data passed.");

// Isolated missing readings do not imply driving or a stationary day.
const evidence = (odo, speed) => stationaryDays({
  time: [0,1,2,3], columns: { odometer_km: odo, speed_kmh: speed },
}, i => ({date: ["before","idle","idle","after"][i]}));
assert.deepEqual(evidence([10,10,NaN,10], [0,0,NaN,0]), ["idle"]);
assert.deepEqual(evidence([10,10,10,11], [0,0,0,0]), []);
assert.deepEqual(evidence([10,10,10,10], [0,0,1,0]), []);
assert.deepEqual(evidence([10,10,10,10], [0,NaN,NaN,0]), []);
assert.deepEqual(evidence([10,10,10,NaN], [0,0,0,0]), []);
const corrected = simpleDistanceSeries(readings, {}, false, [observations[2].date, observations[3].date]);
assert.equal(corrected.recordedDays, series.recordedDays);
assert.deepEqual(corrected.rows.map(d => d.netEnergyKwh), [3,0,0,null,-1]);
assert.deepEqual(corrected.rows.map(d => d.consumptionKwh100), [15,0,null,null,-5]);
assert.deepEqual(corrected.rows.map(d => !!d.stationary), [false,false,true,false,false]);
assert.equal(readings.length, 4);
console.log("Overview stationary evidence, unavailable days and unchanged statistics passed");
