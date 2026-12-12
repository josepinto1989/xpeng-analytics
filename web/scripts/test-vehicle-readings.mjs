import assert from "node:assert/strict";
import { latestVehicleReadings } from "../src/product-design/vehicle-readings.js";

const charge = {
  startedAtUtc: "2026-03-01T22:00:00Z", endedAtUtc: "2026-03-02T03:00:00Z",
  socEndPct: 90, rangeEndKm: 472, odometerKm: 1240,
};
const laterTrip = { endedAtUtc: "2026-03-02T12:30:00Z", socEndPct: 73 };
const rangeSample = { timestampUtc: "2026-03-02T14:19:00+02:00", socPct: 75, displayedRangeKm: 365, impliedFullRangeKm: 487 };
const earlierTrip = { endedAtUtc: "2026-03-02T13:40:00+02:00", socEndPct: 78 };
assert.deepEqual(latestVehicleReadings([laterTrip, earlierTrip], [charge], [rangeSample]), {
  soc: { date: laterTrip.endedAtUtc, value: 73 },
  range: { date: rangeSample.timestampUtc, value: 365 },
  odometer: { date: charge.startedAtUtc, value: 1240 },
});

const zeroSample = { timestampUtc: "2026-03-03T00:00:00Z", socPct: 0, displayedRangeKm: 0 };
const invalidSample = { timestampUtc: "invalid date", socPct: 100, displayedRangeKm: 999 };
const emptySample = { timestampUtc: "2026-03-04T00:00:00Z", socPct: null, displayedRangeKm: "" };
assert.deepEqual(latestVehicleReadings([], [charge], [invalidSample, zeroSample, emptySample]), {
  soc: { date: zeroSample.timestampUtc, value: 0 },
  range: { date: zeroSample.timestampUtc, value: 0 },
  odometer: { date: charge.startedAtUtc, value: 1240 },
});
assert.deepEqual(latestVehicleReadings([{ date: "2026-03-02", socEndPct: 44 }]), {
  soc: { date: "2026-03-02", value: 44 }, range: null, odometer: null,
});
assert.deepEqual(latestVehicleReadings(), { soc: null, range: null, odometer: null });
console.log("Vehicle readings choose the latest valid source timestamp per field.");
