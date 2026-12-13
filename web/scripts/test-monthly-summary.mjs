import { summarisePeriod } from "../src/period-comparison.js";
import { buildSeasonalPeriods } from "../src/seasonal-comparison.js";
import assert from "node:assert/strict";
import { buildMonthlySummaries } from "../src/monthly-summary.js";

const daily = [];
for (const [month, distance, consumption] of [["2026-08", 20, 18], ["2026-09", 30, 22]]) {
  for (let day = 1; day <= 10; day++) daily.push({ date: `${month}-${String(day).padStart(2, "0")}`, distanceKm: distance, netEnergyKwh: distance * consumption / 100, regeneratedKwh: 1 });
}
const journeys = daily.map((row, index) => ({ date: row.date, journeyId: `j${index}`, gps: index % 2 ? { segments: [[1, 2]] } : null }));
const charges = [
  { date: "2026-08-03", wallEnergyKwh: 30, batteryEnergyKwh: 27 },
  { date: "2026-09-03", wallEnergyKwh: 40, batteryEnergyKwh: 36 },
];
const summaries = buildMonthlySummaries({ daily, journeys, charges, battery: {
  parking: [{ startedAtUtc: "2026-09-05T12:00:00Z", durationHours: 12, energyKwh: .4, socLossPerDay: .8 }],
  history: [{ date: "2026-09-03", capacityKwh: 68, rollingCapacityKwh: 68.5, relativeSohPct: 99 }],
  daily: [{ date: "2026-09-03", batteryTempMaxC: 32 }],
} }, { energyPrice: .2 });

assert.equal(summaries.length, 2);
assert.equal(summaries[1].distanceKm, 300);
assert.equal(Math.round(summaries[1].consumptionKwh100), 22);
assert.equal(summaries[1].gpsCoveragePct, 50);
assert.equal(summaries[1].estimatedCost, 8);
assert.equal(summaries[1].comparison.comparable, true);
assert.ok(summaries[1].comparison.changes.some((row) => row.metric === "distance"));
assert.equal(buildMonthlySummaries({}).length, 0);
const missing = buildMonthlySummaries({ battery: {
  history: [{ date: "2026-09-03", capacityKwh: null, relativeSohPct: null }],
  daily: [{ date: "2026-09-03", batteryTempMaxC: null }],
} })[0];
assert.equal(missing.estimatedCapacityKwh, null);
assert.equal(missing.relativeSohPct, null);
assert.equal(missing.batteryTemperatureMaxC, null);
const mixed = buildMonthlySummaries({ battery: {
  history: [
    { date: "2026-09-03", capacityKwh: null, relativeSohPct: null },
    { date: "2026-09-04", capacityKwh: 76, relativeSohPct: 99 },
  ],
  daily: [{ date: "2026-09-03", batteryTempMaxC: null }, { date: "2026-09-04", batteryTempMaxC: 0 }],
} })[0];
assert.equal(mixed.estimatedCapacityKwh, 76);
assert.equal(mixed.relativeSohPct, 99);
assert.equal(mixed.batteryTemperatureMaxC, 0);

const incomplete = {
  daily: [
    { date: "2026-09-01", distanceKm: 100, netEnergyKwh: 20 },
    { date: "2026-09-02", distanceKm: 100, netEnergyKwh: null },
    { date: "2026-09-03", distanceKm: null, netEnergyKwh: 9 },
  ],
  charges: [
    { date: "2026-09-01", wallEnergyKwh: 20, batteryEnergyKwh: 18 },
    { date: "2026-09-02", wallEnergyKwh: 20, batteryEnergyKwh: null },
    { date: "2026-09-03", wallEnergyKwh: null, batteryEnergyKwh: 12 },
  ],
};
for (const summary of [summarisePeriod(incomplete), buildMonthlySummaries(incomplete)[0], buildSeasonalPeriods(incomplete)[0]]) {
  assert.equal(summary.consumptionKwh100, 20);
  assert.equal(summary.chargingEfficiencyPct, 90);
  assert.equal(summary.distanceKm, 200);
  assert.equal(summary.charges, 3);
}
console.log("Automatic monthly summary passed.");
