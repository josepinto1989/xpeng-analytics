import assert from "node:assert/strict";
import { assessBatteryHealth } from "../src/battery-health.js";
import { compareUsableCapacity } from "../src/product-design/battery-reference.js";
import { VEHICLE_VARIANTS, resolvedVehicleProfile } from "../src/vehicle-catalog.js";

const firstGeneration = resolvedVehicleProfile({ variantId: "g6-2024-long" });
const facelift = resolvedVehicleProfile({ variantId: "g6-2025-long" });
assert.equal(firstGeneration.chemistry, "NCM");
assert.equal(facelift.chemistry, "LFP");
assert.equal(facelift.usableCapacityKwh, 80);
assert.equal(facelift.grossCapacityKwh, 80.8);
assert.equal(VEHICLE_VARIANTS.find((item) => item.id === "g9-2025-long").dcPowerKw, undefined);

for (const variant of VEHICLE_VARIANTS) {
  const profile = resolvedVehicleProfile({ variantId: variant.id });
  assert.equal(compareUsableCapacity(profile, null).referenceKwh, variant.usableCapacityKwh);
  assert.ok(variant.usableCapacityKwh < variant.grossCapacityKwh);
  assert.equal(new URL(variant.sourceUrl).hostname.endsWith(".xpeng.com"), true);
}

const assessment = assessBatteryHealth([
  { date: "2026-03-01", capacityKwh: 83 },
  { date: "2026-03-02", capacityKwh: 84 },
  { date: "2026-05-10", capacityKwh: 85 },
]);
assert.equal(assessment.sampleCount, 3);
assert.deepEqual(compareUsableCapacity(facelift, assessment), {
  referenceKwh: 80, estimatedKwh: 84, differenceKwh: 4, differencePct: 5, referenceSharePct: 105,
});
assert.ok(compareUsableCapacity(firstGeneration, assessment).differencePct < 0);
assert.equal(compareUsableCapacity(facelift, { capacityMedianKwh: 80 }).referenceSharePct, 100);
assert.equal(compareUsableCapacity(facelift, assessBatteryHealth([])).estimatedKwh, null);
assert.equal(compareUsableCapacity(facelift, { capacityMedianKwh: NaN }).referenceSharePct, null);

const custom = resolvedVehicleProfile({ variantId: "custom", usableCapacityKwh: 82, customModel: "Synthetic car" });
assert.equal(custom.usableCapacityKwh, 82);
for (const profile of [null, custom, { ...facelift, referenceCapacityKind: "gross" }, { ...facelift, sourceUrl: "" }]) {
  const comparison = compareUsableCapacity(profile, assessment);
  assert.equal(comparison.estimatedKwh, 84);
  assert.equal(comparison.referenceKwh, null);
  assert.equal(comparison.referenceSharePct, null);
}

console.log("Usable capacity uses verified reference data and preserves estimates above 100%.");
