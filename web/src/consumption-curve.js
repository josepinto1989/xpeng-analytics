import { hasValue } from "./dashboard-metrics.js";

export function buildConsumptionCurve(segments, { context = "all", minTemp = null, maxTemp = null, grade = "all", verySteady = false, offset = 0 } = {}) {
  const bands = new Map();
  for (const row of segments) {
    const sample = row.stableConsumption;
    const speed = Number(row.averageSpeedKmh), distance = Number(sample?.distanceKm), energy = Number(row.netEnergyKwh);
    if (!sample || !Number.isFinite(speed) || speed < 20 || !(distance > 0) || !hasValue(row.netEnergyKwh)) continue;
    if (context !== "all" && row.context !== context) continue;
    if (verySteady && (!hasValue(sample.dynamicSharePct) || sample.dynamicSharePct > 0)) continue;
    if ((minTemp !== null || maxTemp !== null) && (!hasValue(sample.temperatureC) || sample.temperatureC < (minTemp ?? -Infinity) || sample.temperatureC > (maxTemp ?? Infinity))) continue;
    if (grade !== "all") {
      if (!hasValue(sample.gradePct)) continue;
      const direction = sample.gradePct > 1 ? "uphill" : sample.gradePct < -1 ? "downhill" : "flat";
      if (grade !== direction) continue;
    }
    const lower = Math.floor((speed - offset) / 10) * 10 + offset;
    const band = bands.get(lower) ?? { lower, upper: lower + 10, distanceKm: 0, netKwh: 0, segments: 0, trips: new Set(), coverageDistance: 0 };
    band.distanceKm += distance;
    band.netKwh += energy;
    band.segments++;
    if (row.tripId) band.trips.add(row.tripId);
    band.coverageDistance += distance * Number(sample.coveragePct);
    bands.set(lower, band);
  }
  return [...bands.values()].sort((a, b) => a.lower - b.lower).map(({ trips, coverageDistance, ...band }) => ({
    ...band, tripCount: trips.size, coveragePct: coverageDistance / band.distanceKm,
    consumptionKwh100: band.netKwh / band.distanceKm * 100,
    confidence: trips.size >= 5 && band.distanceKm >= 20 ? "high" : trips.size >= 3 && band.distanceKm >= 5 ? "medium" : "low",
  }));
}
