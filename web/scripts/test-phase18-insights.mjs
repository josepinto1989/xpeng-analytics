import assert from "node:assert/strict";
import { batteryLifetime, chargingStrategies, compareConsumptionBand, configurationUsage, ownershipTotals, parseBenchmark, softwareImpact } from "../src/personal-ev-analytics.js";
import { validateOwnershipMetadata } from "../src/ownership-metadata.js";
import { simulateRange } from "../src/range-simulator.js";
import { curveDataFile, curveSvg, routingParameters } from "../src/curve-export.js";
import { buildChargingSimulationProfile } from "../src/charging-simulation-export.js";
import { analyseChargeSession, buildChargeComparison, buildPersonalChargeCurve, filterPersonalCharges, observedLowSocMinutes, summariseChargeCurve } from "../src/charging-lab.js";
import { estimateCharging, observedChargingEfficiency } from "../src/charging-calculator.js";
import { buildParkingInvestigation } from "../src/parking-investigator.js";
import { comparePeriods, comparisonDefaults } from "../src/period-comparison.js";
import { assessDataProtection } from "../src/data-protection.js";

const rangeScenario = { start: "80", reserve: "10", capacity: 80, consumption: 20, adjustment: "0" };
assert.deepEqual(simulateRange(rangeScenario), { availableKwh: 56, consumption: 20, distanceKm: 280 });
assert.ok(Math.abs(simulateRange({ ...rangeScenario, adjustment: "25" }).distanceKm - 224) < 1e-8);
assert.equal(simulateRange({ ...rangeScenario, reserve: "0" }).distanceKm, 320);
assert.equal(simulateRange({ ...rangeScenario, capacity: "" }).distanceKm, null);
assert.equal(simulateRange({ ...rangeScenario, consumption: null }).distanceKm, null);
assert.equal(simulateRange({ ...rangeScenario, reserve: "80" }), null);

const charge = { chargeId:"c1", chargeType:"DC", maxPowerKw:100, avgPowerKw:70, batteryTempStartC:20, batteryTempEndC:30, series:[
  {elapsedMinutes:0,socPct:10,powerKw:95},{elapsedMinutes:10,socPct:40,powerKw:100},{elapsedMinutes:20,socPct:70,powerKw:90},{elapsedMinutes:25,socPct:80,powerKw:70},{elapsedMinutes:30,socPct:90,powerKw:55},{elapsedMinutes:35,socPct:95,powerKw:45},
] };
const analysed=analyseChargeSession(charge);
const featureData = { daily: [{ date: "2026-12-01", distanceKm: 100, netEnergyKwh: 20, energyUsedKwh: 24 }, { date: "2026-12-02", distanceKm: 70, netEnergyKwh: 28 }, { date: "2026-12-03", distanceKm: 100, netEnergyKwh: 15 }],
  charges: [{ date: "2026-12-01", chargeId: "one", chargeType: "DC", durationMinutes: 30, batteryEnergyKwh: 40, wallEnergyKwh: 50, socStartPct: 20, socEndPct: 70 }],
  battery: { daily: [{ date: "2026-12-01", socSeconds: 100, highSocSeconds: 20, temperatureSeconds: 90, hotSeconds: 12 }] },
  ownership: { ownershipCosts: [{ id: "purchase", date: "2026-12-01", amount: 30000, kind: "purchase", currency: "EUR" }, { id: "dep", date: "2026-12-01", amount: 100, kind: "depreciation", currency: "EUR" }, { id: "e", date: "2026-12-01", amount: 20, kind: "energy", currency: "EUR" }] } };
const beforeUpdate = { start: "2026-12-01", end: "2026-12-01" };
assert.equal(batteryLifetime(featureData, beforeUpdate, 80).equivalentCycles, .5);
assert.equal(batteryLifetime(featureData, beforeUpdate, 80).hotSeconds, 12);
assert.equal(batteryLifetime(featureData, beforeUpdate, null).equivalentCycles, null);
const impact = softwareImpact(featureData, "2026-12-02", 7, 80);
assert.equal(impact.before.consumptionKwh100, 20);
assert.equal(impact.after.consumptionKwh100, 15);
assert.equal(impact.after.chargingEfficiencyPct, null);
assert.equal(impact.before.parkedLossPctPerDay, null);
assert.equal(chargingStrategies([...featureData.charges, ...featureData.charges], 20)[0].score, 100);
assert.equal(chargingStrategies(featureData.charges, 20)[0].score, null);
assert.ok(Math.abs(chargingStrategies(featureData.charges, 20)[0].rangePerMinuteKm - 20 / 3) < 1e-8);
assert.equal(ownershipTotals(featureData, beforeUpdate, "EUR", "depreciation").perKm, 1.2);
assert.equal(ownershipTotals(featureData, beforeUpdate, "EUR", "purchase").cost, 30020);
assert.equal(ownershipTotals(featureData, beforeUpdate, "USD", "purchase").perKm, null);
assert.equal(ownershipTotals({ ...featureData, ownership: { ownershipCosts: featureData.ownership.ownershipCosts.slice(0, 2) } }, beforeUpdate, "EUR", "depreciation").perKm, null);
assert.equal(configurationUsage(featureData, beforeUpdate).consumption, 20);
assert.equal(validateOwnershipMetadata({ softwareUpdates: [{ id: "a", version: "5.8", date: "2026-02-30" }] }).softwareUpdates.length, 0);
const exportRows = [{ lower: 50, upper: 60, consumptionKwh100: 12, confidence: "medium" }, { lower: 100, upper: 110, consumptionKwh100: 18, confidence: "high" }];
const referenceJson = await curveDataFile("json", "consumption-curve", exportRows, { grade: "flat" }).text();
assert.equal(parseBenchmark(referenceJson).bands.length, 2);
const referenceBand = { consumptionKwh100: 20 }, measuredBand = { consumptionKwh100: 15 };
assert.equal(compareConsumptionBand(measuredBand, referenceBand, "metric").difference, -25);
const band = compareConsumptionBand(measuredBand, referenceBand, "imperial");
assert.ok(Math.abs(band.difference - 100 / 3) < 1e-8);
assert.ok(Math.abs(band.difference - (band.value / band.baseline - 1) * 100) < 1e-8);
for (const system of ["metric", "imperial"]) {
  assert.equal(compareConsumptionBand(referenceBand, referenceBand, system).difference, 0);
  assert.equal(compareConsumptionBand(null, referenceBand, system).difference, null);
  assert.equal(compareConsumptionBand(measuredBand, { consumptionKwh100: 0 }, system).difference, null);
}
assert.equal(compareConsumptionBand({ consumptionKwh100: 0 }, referenceBand, "imperial").difference, null);
assert.equal(compareConsumptionBand({ consumptionKwh100: 0 }, referenceBand, "metric").difference, -100);
assert.equal(parseBenchmark(referenceJson).selection.grade, "flat");
assert.throws(() => parseBenchmark(referenceJson.replace('"flat"', '"invalid"')), /benchmark_filters/);
const planner = routingParameters(exportRows, { confidence: "medium", consumptionKwh100: 19.23 });
assert.deepEqual(planner, { here: "55,0.12,105,0.18", tomtom: "55,12:105,18", reference: 19.2 });
assert.equal(routingParameters([exportRows[0], { ...exportRows[1], consumptionKwh100: 8 }]).tomtom, null);
assert.equal(routingParameters([exportRows[0], { ...exportRows[1], consumptionKwh100: 60 }]).tomtom, null);
assert.equal(routingParameters([], { confidence: "low", consumptionKwh100: 19 }).reference, null);
assert.match(await curveDataFile("csv", "consumption-curve", exportRows, {}).text(), /50,60,12,medium/);
assert.deepEqual(JSON.parse(await curveDataFile("json", "consumption-curve", exportRows, { grade: "flat" }).text()).selection, { grade: "flat" });
assert.match(curveSvg({ title: "A & B", xLabel: "Speed", yLabel: "Power", points: [{ x: 1, y: 2, estimated: true }], note: "Note", number: String }), /A &amp; B.*fill="white"/);
if(Math.round(analysed.tenToEightyMinutes)!==25||analysed.taperSocPct!==80)throw new Error("Charging Lab window or taper calculation failed");
if(buildChargeComparison([charge]).curve.length<4)throw new Error("Charging Lab curve failed");

const firstBands = summariseChargeCurve([
  { socPct: 20, powerKw: 60 }, { socPct: 21, powerKw: 80 }, { socPct: 22, powerKw: 70 },
  { socPct: 30, powerKw: 40 }, { socPct: 100, powerKw: 8 }, { socPct: 105, powerKw: 90 },
  { socPct: 30, powerKw: 0 }, { socPct: 25, powerKw: null }, { socPct: null, powerKw: 100 },
]);
assert.equal(firstBands[19], 8);
assert.equal(firstBands[0], null);
const ac = { chargeType: "AC", maxPowerKw: 7, batteryTempStartC: 25 };
const dc = { chargeType: "DC", maxPowerKw: 100, batteryTempStartC: 0, personalCurve: firstBands };
const dc2 = { chargeType: "DC", maxPowerKw: 120, batteryTempStartC: 20, series: [{ socPct: 24, powerKw: 100 }] };
const cold = { chargeType: "DC", maxPowerKw: 150, batteryTempStartC: null };
assert.deepEqual(filterPersonalCharges([dc, dc2, ac, cold], { type: "DC", peakBand: "2", minTemp: 0, maxTemp: 20 }), [dc, dc2]);
assert.deepEqual(filterPersonalCharges([dc, dc2, ac, cold], { type: "AC" }), [ac]);
const { curve, contributingSessions } = buildPersonalChargeCurve([dc, dc2, cold]);
assert.equal(contributingSessions, 2);
assert.deepEqual(curve[4], { socStart: 20, socEnd: 25, socPct: 22.5, sessions: 2, source: "observed", meanKw: 85, medianKw: 85, p10Kw: 73, p90Kw: 97, confidence: 20 });
assert.deepEqual(curve[5], { socStart: 25, socEnd: 30, socPct: 27.5, sessions: 0, source: "interpolated", medianKw: 62.5, confidence: 0 });
assert.equal(curve[7].source, "none", "Do not extrapolate or fill longer gaps");
assert.equal(buildPersonalChargeCurve(Array(12).fill(dc)).curve[4].confidence, 100);

const lowSession = [0, 0, 3, 6, 9, 12].map((socPct, elapsedMinutes) => ({ socPct, elapsedMinutes, powerKw: 10 }));
assert.equal(observedLowSocMinutes(lowSession), 4 + 1 / 3);
assert.equal(observedLowSocMinutes(lowSession.slice(2)), null);
assert.equal(observedLowSocMinutes(lowSession.map((row, i) => ({ ...row, elapsedMinutes: i < 3 ? i : i + 10 }))), null);
assert.equal(observedChargingEfficiency([{ batteryEnergyKwh: 9, wallEnergyKwh: 10 }, { batteryEnergyKwh: 12, wallEnergyKwh: 10 }]), 90);
const makeLowCurve = (start) => buildPersonalChargeCurve([10, 12, 14].map((powerKw) => ({ socStartPct: start, socEndPct: 10,
  series: [start, 7].map((socPct) => ({ socPct, powerKw })) })));
const calculation = { start: 0, target: 10, chargerKw: 10, capacityKwh: 80, efficiencyPct: 80, price: 0, consumption: 20 };
const full = estimateCharging({ ...calculation, ...makeLowCurve(0) });
const partialDc = buildChargingSimulationProfile({ ...calculation, ...makeLowCurve(3), type: "DC", price: .4, currency: "EUR" });
assert.equal(partialDc.bands[0].socStartPct, 3);
assert.equal(partialDc.bands[0].batteryStartKwh, 2.4);
assert.equal(partialDc.estimate.coveredMinutes, 42);
assert.equal(partialDc.estimate.cost, 4);
assert.equal(partialDc.tomtom, null);
assert.equal(partialDc.here, null);
const dcFullCurve = buildPersonalChargeCurve([{ socStartPct: 0, socEndPct: 100, personalCurve: Array(20).fill(100) }]);
const dcFull = buildChargingSimulationProfile({ ...calculation, ...dcFullCurve, type: "DC" });
assert.deepEqual(dcFull.tomtom.chargingParameters.batteryCurve.at(-1), { stateOfChargeInkWh: 76, maxPowerInkW: 100 });
assert.match(dcFull.here["ev[chargingCurve]"], /^0,100,2,100,.*80,100$/);
const acFullCurve = buildPersonalChargeCurve([{ socStartPct: 0, socEndPct: 100, personalCurve: Array(20).fill(11) }]);
const acProfile = buildChargingSimulationProfile({ ...calculation, ...acFullCurve, type: "AC", chargerKw: 7, price: .3 });
assert.equal(acProfile.schema, "xpeng-analytics-ac-simulation/v1");
assert.equal(acProfile.selection.type, "AC");
assert.equal(acProfile.bands[0].inputPowerKw, 11);
assert.ok(Math.abs(acProfile.estimate.coveredMinutes - 600 / 7) < 1e-8);
assert.equal(acProfile.estimate.cost, 3);
assert.equal(acProfile.here, null);
assert.equal(acProfile.tomtom, null);
assert.deepEqual([full.complete, full.batteryKwh, full.gridKwh, full.lossKwh, full.coveredMinutes, full.averageKw, full.cost, full.rangeKm], [true, 8, 10, 2, 60, 10, 0, 40]);
assert.equal(full.fastMinutes, 60);
assert.equal(full.slowMinutes, 60);
const manual = estimateCharging({ ...calculation, mode: "manual", chargerKw: 20 });
assert.equal(manual.coveredMinutes, 30, "manual power applies without any historical curve");
assert.equal(manual.averageKw, 20);
assert.equal(manual.fastMinutes, null);
assert.equal(estimateCharging({ ...calculation, ...makeLowCurve(0), mode: "manual", chargerKw: 20 }).coveredMinutes, 30);
const partial = estimateCharging({ ...calculation, ...makeLowCurve(3) });
assert.equal(partial.complete, false);
assert.deepEqual(partial.ranges, [{ from: 3, to: 10 }]);
assert.equal(partial.coveredMinutes, 42);
assert.equal(partial.averageKw, null);
assert.equal(estimateCharging({ ...calculation, ...makeLowCurve(3), start: 10 }), null);
assert.equal(estimateCharging({ ...calculation, ...makeLowCurve(3), efficiencyPct: null }).coveredMinutes, null);

const parking=buildParkingInvestigation([
  {startedAtUtc:"2026-10-01T22:00:00Z",endedAtUtc:"2026-10-02T07:00:00Z",durationHours:9,coveragePct:90,socLossPerDay:.5,averageWatts:100},
  {startedAtUtc:"2026-10-02T22:00:00Z",endedAtUtc:"2026-10-03T07:00:00Z",durationHours:9,coveragePct:90,socLossPerDay:2,averageWatts:300},
]);
if(parking.nights.length!==2||parking.worst.socLossPerDay!==2)throw new Error("Parking investigation failed");

const data={daily:[{date:"2026-09-01",distanceKm:100,netEnergyKwh:20,drivingHours:2,regeneratedKwh:2},{date:"2026-10-01",distanceKm:120,netEnergyKwh:18,drivingHours:2,regeneratedKwh:3}],journeys:[{date:"2026-09-01"},{date:"2026-10-01"}],charges:[],battery:{parking:[]}};
const compared=comparePeriods(data,{start:"2026-09-01",end:"2026-09-30"},{start:"2026-10-01",end:"2026-10-31"});
if(compared.a.distanceKm!==100||compared.b.distanceKm!==120||Math.round(compared.differences.distanceKm)!==20)throw new Error("Period comparison failed");
if(compared.differences.parkedLossPctPerDay!==null)throw new Error("Missing period metrics must not be reported as a 100% change");
const sparse = comparePeriods({ daily: [
  { date: "2026-03-29", distanceKm: 30, netEnergyKwh: 9, consumptionKwh100: 30 },
  { date: "2026-03-27", distanceKm: 10, netEnergyKwh: 3, consumptionKwh100: 30 },
  { date: "2026-04-04", distanceKm: 40, netEnergyKwh: 8, consumptionKwh100: 20 },
  { date: "2026-04-06", distanceKm: 50, netEnergyKwh: 10, consumptionKwh100: 20 },
] }, { start: "2026-03-27", end: "2026-03-29" }, { start: "2026-04-01", end: "2026-04-06" }, "imperial");
assert.deepEqual(sparse.timeline.map(({ day, distanceA, distanceB }) => [day, distanceA, distanceB]), [
  [1, 10, null], [2, null, null], [3, 30, null], [4, null, 40], [5, null, null], [6, null, 50],
]);
assert.equal(sparse.a.distanceKm, 40);
assert.equal(sparse.b.distanceKm, 90);
assert.equal(Math.round(sparse.differences.consumptionKwh100), 50);
const metricChange = comparePeriods(data, { start: "2026-09-01", end: "2026-09-01" }, { start: "2026-10-01", end: "2026-10-01" });
assert.equal(Math.round(metricChange.differences.consumptionKwh100), -25);
const imperialChange = comparePeriods(data, { start: "2026-09-01", end: "2026-09-01" }, { start: "2026-10-01", end: "2026-10-01" }, "imperial");
assert.ok(Math.abs(imperialChange.differences.consumptionKwh100 - band.difference) < 1e-8);
const shortDefaults=comparisonDefaults("2026-10-01","2026-10-10");
if(shortDefaults.a.start>shortDefaults.a.end||shortDefaults.b.start>shortDefaults.b.end)throw new Error("Short-history comparison defaults are invalid");

const protection=assessDataProtection({overview:{firstUtc:"2026-10-01T00:00:00Z",lastUtc:"2026-10-20T00:00:00Z"},imports:[],quality:{coverage:[],events:[]}},{now:Date.parse("2026-10-25T00:00:00Z"),persistence:{enabled:true,hasSavedHistory:true}});
if(Math.round(protection.recoverableDays)!==25||protection.level!=="good")throw new Error("Data protection assessment failed");

console.log("Phase 18 analytics tests passed.");
