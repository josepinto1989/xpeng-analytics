import assert from "node:assert/strict";
import { buildConsumptionCurve } from "../src/consumption-curve.js";
import { routingProfile, routingParameters } from "../src/curve-export.js";

for (const [count, confidence] of [[1, "low"], [3, "medium"], [5, "high"], [200, "high"]]) {
  const segments = Array.from({ length: count }, (_, i) => [65, 110].map((speed, j) => ({
    averageSpeedKmh: speed, netEnergyKwh: j ? .8 : .6, tripId: "trip" + i,
    stableConsumption: { gradePct: 0, distanceKm: 4, coveragePct: 100, dynamicSharePct: 0 },
  }))).flat();
  const options = { grade: "flat", verySteady: true };
  const bands = buildConsumptionCurve(segments, options);
  const reference = buildConsumptionCurve(segments, { ...options, offset: 5 }).find(b => b.lower === 105);
  const result = routingProfile(bands, reference);
  assert.deepEqual(routingParameters(bands, reference), { reference: 20, here: "65,0.15,115,0.2", tomtom: "65,15:115,20" });
  for (const { samples } of Object.values(result)) {
    assert.ok(samples.length && samples.every(b => b.confidence === confidence && b.tripCount === count && b.distanceKm === 4 * count));
  }
}
for (const invalid of [null, 0, -1, Infinity, NaN]) {
  const bad = { confidence: "low", consumptionKwh100: invalid };
  assert.deepEqual(routingParameters([bad, bad], bad), { reference: null, here: null, tomtom: null });
}
const sample = (lower, consumptionKwh100, confidence) => ({ lower, upper: lower + 10, consumptionKwh100, confidence });
const mixed = routingProfile([sample(60, 15, "medium"), sample(110, 20, "high"), sample(120, 10, "low")]);
assert.equal(mixed.tomtom.value, "65,15:115,20");
assert.equal(mixed.here.samples.length, 3);
assert.equal(mixed.tomtom.samples.length, 2);
assert.equal(routingProfile([], null).reference.value, null);
console.log("Routing confidence, constraints and availability passed.");
