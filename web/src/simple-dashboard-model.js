import { assessBatteryHealth } from "./battery-health.js";
import { dashboardPeriod, inDateRange, previousPeriod, consumptionForDays, estimatedRangeFor, efficiencyForCharges, hasValue, records, total } from "./dashboard-metrics.js";
import { chargeCostFromMaps } from "./ownership-metadata.js";

export function periodRows(rows, range, field = "date") {
  return records(rows).filter((row) => inDateRange(row[field] || row.startedAtUtc, range));
}

export function chargingCosts(charges, ownership) {
  const costs = new Map();
  const totals = new Map();
  let priced = 0;
  let deliveredKwh = 0;
  for (const charge of charges) {
    const detail = chargeCostFromMaps(charge, ownership);
    if (!hasValue(detail.cost)) continue;
    const currency = detail.tariff?.currency || "";
    costs.set(charge.chargeId, { amount: detail.cost, currency });
    if (!currency) continue;
    priced++;
    if (hasValue(charge.batteryEnergyKwh)) deliveredKwh += Number(charge.batteryEnergyKwh);
    totals.set(currency, (totals.get(currency) || 0) + detail.cost);
  }
  const unitRate = totals.size === 1 && deliveredKwh > 0 && priced === charges.length &&
    charges.every((row) => hasValue(row.batteryEnergyKwh))
    ? { currency: [...totals.keys()][0], amount: [...totals.values()][0] / deliveredKwh } : null;
  return { costs, totals, priced, unitRate };
}

export function simplePeriodModel(data, period, maxDate, customRange) {
  const range = dashboardPeriod(period, maxDate, customRange);
  const daily = periodRows(data.daily, range);
  const charges = periodRows(data.charges, range);
  const battery = periodRows(data.battery?.history, range);
  const parking = periodRows(data.battery?.parking, range, "startedAtUtc");
  const consumption = consumptionForDays(daily);
  const health = assessBatteryHealth(battery);
  const earlier = previousPeriod(range, daily);
  const priorDaily = earlier ? periodRows(data.daily, earlier) : [];
  const comparisonCovered = Boolean(earlier && records(data.daily).some((row) => row.date <= earlier.start));
  const temperatureSessions = charges.filter((row) => hasValue(row.batteryTempMaxC) && hasValue(row.efficiencyPct));
  return {
    range, daily, charges, battery, health, consumption,
    distance: total(daily, "distanceKm"),
    chargedEnergy: charges.some((row) => hasValue(row.batteryEnergyKwh)) ? total(charges, "batteryEnergyKwh") : null,
    efficiency: efficiencyForCharges(charges),
    estimatedRange: estimatedRangeFor(health.capacityMedianKwh, consumption),
    parkedEnergy: parking.some((row) => hasValue(row.energyKwh)) ? total(parking, "energyKwh") : null,
    previousConsumption: comparisonCovered ? consumptionForDays(priorDaily) : null,
    previousDistance: comparisonCovered && priorDaily.length ? total(priorDaily, "distanceKm") : null,
    temperatureSessions,
  };
}
