import { estimatedRangeFor, hasValue } from "./dashboard-metrics.js";

export function simulateRange({ start, reserve, capacity, consumption, adjustment }) {
  if (![start, reserve, adjustment].every(hasValue) || start < 0 || start > 100 || reserve < 0 || reserve > 100
    || Number(reserve) >= Number(start) || adjustment < -50 || adjustment > 200) return null;
  const availableKwh = hasValue(capacity) && capacity > 0 && capacity <= 200 ? capacity * (start - reserve) / 100 : null;
  const scenarioConsumption = hasValue(consumption) && consumption > 0 ? consumption * (1 + adjustment / 100) : null;
  return { availableKwh, consumption: scenarioConsumption, distanceKm: estimatedRangeFor(availableKwh, scenarioConsumption) };
}
