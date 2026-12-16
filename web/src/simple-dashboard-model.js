import { assessBatteryHealth } from "./battery-health.js";
import { DAY_MS, dashboardPeriod, inDateRange, previousPeriod, consumptionForDays, estimatedRangeFor, efficiencyForCharges, hasValue, records, shiftDay, total } from "./dashboard-metrics.js";
import { chargeCostFromMaps } from "./ownership-metadata.js";
import { buildParkingInvestigation } from "./parking-investigator.js";

export function periodRows(rows, range, field = "date") {
  return records(rows).filter((row) => inDateRange(row[field] || row.startedAtUtc, range));
}

export function simpleDistanceSeries(daily, range, expanded = false, stationaryDays = []) {
  const observed = periodRows(daily, range).filter((row) => /^\d{4}-\d{2}-\d{2}$/.test(row.date) &&
    Number.isFinite(Date.parse(row.date)) && (hasValue(row.distanceKm) || hasValue(row.netEnergyKwh)));
  if (!observed.length) return null;
  const ordered = observed.slice().sort((left, right) => left.date.localeCompare(right.date));
  const first = ordered[0].date, end = ordered.at(-1).date;
  const recent = shiftDay(end, -29);
  const canExpand = first < recent;
  const visible = expanded || !canExpand ? ordered : ordered.filter((row) => row.date >= recent);
  const start = visible[0].date;
  const span = (Date.parse(end) - Date.parse(start)) / DAY_MS + 1;
  const resolution = span <= 90 ? 1 : span <= 366 ? 7 : 30 * Math.ceil(span / (30 * 90));
  const bins = new Map();
  // Bins start within the selected period, and the final one ends on the last observed day.
  for (let offset = 0; offset < span; offset += resolution) {
    const date = shiftDay(start, offset);
    bins.set(offset, { date, end: shiftDay(start, Math.min(offset + resolution, span) - 1), distanceKm: null, netEnergyKwh: null });
  }
  const paired = new Map();
  for (const row of visible) {
    const elapsed = (Date.parse(row.date) - Date.parse(start)) / DAY_MS;
    const bin = bins.get(Math.floor(elapsed / resolution) * resolution);
    if (!paired.has(bin)) paired.set(bin, []);
    paired.get(bin).push(row);
    if (hasValue(row.distanceKm)) bin.distanceKm = (bin.distanceKm ?? 0) + Number(row.distanceKm);
    if (hasValue(row.netEnergyKwh)) bin.netEnergyKwh = (bin.netEnergyKwh ?? 0) + Number(row.netEnergyKwh);
  }
  // Pair readings before grouping so a day without energy cannot dilute
  // consumption for the other days in a weekly or monthly bin.
  const stationary = new Set(stationaryDays);
  for (const bin of bins.values()) {
    const records = paired.get(bin) || [];
    bin.consumptionKwh100 = consumptionForDays(records);
    // Never add synthetic rows to daily, period statistics or grouped totals.
    if (resolution === 1 && stationary.has(bin.date) && !records.some(row => row.trips > 0) &&
        (bin.distanceKm ?? 0) === 0 && (bin.netEnergyKwh ?? 0) === 0) {
      bin.stationary = true;
      bin.distanceKm = bin.netEnergyKwh = 0;
    }
  }
  return { rows: [...bins.values()], start, end, recordedDays: visible.length, canExpand, resolution,
    hasGaps: visible.some(row => row.gapCount > 0) };
}

// Only for the labelled energy-flow chart. Do not use partial totals
// for ratios, battery capacity or cost calculations.
export function observedEnergy(rows, field) {
  const measured = rows.filter(row => hasValue(row[field]));
  return { energyKwh: measured.length ? total(measured, field) : null, count: measured.length };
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
    charges.every((row) => hasValue(row.batteryEnergyKwh) && row.batteryEnergyKwh > 0 &&
      (row.energyCoveragePct === undefined || row.energyCoveragePct === 100))
    ? { currency: [...totals.keys()][0], amount: [...totals.values()][0] / deliveredKwh } : null;
  return { costs, totals, priced, unitRate };
}

export function coveredPreviousPeriod(history, range, daily) {
  const prior = previousPeriod(range, daily);
  return prior && records(history).some((row) => row.date <= prior.start) ? prior : null;
}

export function simplePeriodModel(data, period, maxDate, customRange) {
  const range = dashboardPeriod(period, maxDate, customRange);
  const daily = periodRows(data.daily, range);
  const charges = periodRows(data.charges, range);
  const battery = periodRows(data.battery?.history, range);
  const parking = periodRows(data.battery?.parking, range, "startedAtUtc");
  const parked = buildParkingInvestigation(parking.filter((row) => row.confidence !== "low"));
  const consumption = consumptionForDays(daily);
  const health = assessBatteryHealth(battery);
  const prior = coveredPreviousPeriod(data.daily, range, daily);
  const priorDaily = prior ? periodRows(data.daily, prior) : [];
  const temperatureSessions = charges.filter((row) => hasValue(row.batteryTempMaxC) && hasValue(row.efficiencyPct));
  return {
    range, daily, charges, battery, health, consumption,
    distance: total(daily, "distanceKm"),
    chargedEnergy: charges.some((row) => hasValue(row.batteryEnergyKwh)) ? total(charges, "batteryEnergyKwh") : null,
    efficiency: efficiencyForCharges(charges),
    estimatedRange: estimatedRangeFor(health.capacityMedianKwh, consumption),
    parkedEnergy: parking.some((row) => Number(row.observedSeconds) > 0 && hasValue(row.energyKwh))
      ? total(parking.filter((row) => Number(row.observedSeconds) > 0), "energyKwh") : null,
    parkedLossPerDay: parked.typicalLossPct,
    parkedSamples: parked.eligible.length,
    previousConsumption: consumptionForDays(priorDaily),
    previousDistance: priorDaily.length ? total(priorDaily, "distanceKm") : null,
    temperatureSessions,
  };
}
