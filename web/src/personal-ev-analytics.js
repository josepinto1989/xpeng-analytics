import { consumptionForDays, estimatedRangeFor, hasValue, inDateRange, medianValue, records, shiftDay, total } from "./dashboard-metrics.js";
import { summarisePeriod } from "./period-comparison.js";
import { consumptionValue, displayChange } from "./units.js";
import { chargeCostFromMaps, ownershipMaps, OWNERSHIP_COST_TYPES } from "./ownership-metadata.js";

export const batteryExposureFields = ["socSeconds", "lowSocSeconds", "highSocSeconds", "temperatureSeconds", "coldSeconds", "hotSeconds"];

export function batteryLifetime(data, range, capacity) {
  const daily = records(data.daily).filter((row) => inDateRange(row.date, range));
  const charges = records(data.charges).filter((row) => inDateRange(row.date, range));
  const exposure = records(data.battery?.daily).filter((row) => inDateRange(row.date, range) && hasValue(row.socSeconds));
  const batteryKwh = charges.some((row) => hasValue(row.batteryEnergyKwh)) ? total(charges, "batteryEnergyKwh") : null;
  return {
    batteryKwh, equivalentCycles: batteryKwh != null && capacity > 0 ? batteryKwh / capacity : null,
    drivingKwh: daily.some((row) => hasValue(row.energyUsedKwh)) ? total(daily, "energyUsedKwh") : null,
    dcKwh: charges.some((row) => row.chargeType === "DC" && hasValue(row.batteryEnergyKwh)) ? total(charges.filter((row) => row.chargeType === "DC"), "batteryEnergyKwh") : null,
    dcSessions: charges.filter((row) => row.chargeType === "DC").length,
    daysWithExposure: exposure.filter((row) => row.socSeconds > 0 || row.temperatureSeconds > 0).length,
    ...Object.fromEntries(batteryExposureFields.map((key) => [key, total(exposure, key)])),
  };
}

export function softwareImpact(data, updateDate, days, capacity) {
  // There is no installation time. Exclude transition days and never cross another update.
  const dates = records(data.ownership?.softwareUpdates).map(row => row.date).sort();
  const previous = dates.filter(day => day < updateDate).at(-1);
  const next = dates.find(day => day > updateDate);
  const shift = offset => {
    const day = shiftDay(updateDate, offset);
    return day.startsWith("+") ? "9999-12-31" : day.startsWith("-") ? "0001-01-01" : day;
  };
  const first = { start: shift(-days), end: shift(-1) };
  const second = { start: shift(1), end: shift(days) };
  if (previous && previous >= first.start) first.start = shiftDay(previous, 1);
  if (next && next <= second.end) second.end = shiftDay(next, -1);
  const context = (range) => {
    if (range.start > range.end || range.start === updateDate || range.end === updateDate) return { empty: true };
    const summary = summarisePeriod(data, range.start, range.end);
    const inside = row => inDateRange(row.date || row.startedAtUtc, range);
    const trips = records(data.trips).filter(inside);
    const journeys = records(data.journeys).filter(inside);
    const charges = records(data.charges).filter(inside);
    const daily = summary.daily;
    const parking = records(data.battery?.parking).filter((row) => inDateRange(row.startedAtUtc, range));
    const consumption = consumptionForDays(daily.filter((row) => hasValue(row.netEnergyKwh)));
    return { ...summary,
      consumptionKwh100: consumption,
      regeneratedKwh: daily.some((row) => hasValue(row.regeneratedKwh)) ? summary.regeneratedKwh : null,
      wallEnergyKwh: charges.some((row) => hasValue(row.wallEnergyKwh)) ? summary.wallEnergyKwh : null,
      chargingEfficiencyPct: (() => {
        const paired = charges.filter((row) => row.wallEnergyKwh > 0 && hasValue(row.batteryEnergyKwh) && row.batteryEnergyKwh >= 0 && row.batteryEnergyKwh <= row.wallEnergyKwh);
        return paired.length ? total(paired, "batteryEnergyKwh") / total(paired, "wallEnergyKwh") * 100 : null;
      })(),
      parkedLossPctPerDay: parking.length ? summary.parkedLossPctPerDay : null,
      temperatureC: medianValue(trips.map((row) => row.batteryTempMaxC)),
      gpsJourneys: journeys.filter((row) => row.gps).length,
      averageJourneyKm: journeys.length ? total(journeys, "distanceKm") / journeys.length : null,
      rangeKm: estimatedRangeFor(capacity, consumption),
    };
  };
  return { before: context(first), after: context(second) };
}

export function chargingStrategies(charges, consumption) {
  const samples = records(charges).filter((row) => ["AC", "DC"].includes(row.chargeType) && row.durationMinutes > 0 && row.batteryEnergyKwh > 0);
  const baseline = Object.fromEntries(["AC", "DC"].map((type) => [type, medianValue(samples.filter((row) => row.chargeType === type).map((row) => row.batteryEnergyKwh / row.durationMinutes))]));
  const groups = new Map();
  for (const row of samples) {
    if (!hasValue(row.socStartPct) || !hasValue(row.socEndPct) || Number(row.socEndPct) <= Number(row.socStartPct)) continue;
    const window = row.socEndPct > 80 ? "above80" : row.socStartPct < 20 ? "lowStart" : "mid";
    const key = `${row.chargeType}-${window}`;
    const group = groups.get(key) ?? { type: row.chargeType, window, values: [], minutes: [], gains: [] };
    group.values.push(row.batteryEnergyKwh / row.durationMinutes);
    group.minutes.push(row.durationMinutes);
    group.gains.push(row.socEndPct - row.socStartPct);
    groups.set(key, group);
  }
  return [...groups.values()].map(({ type, window, values, minutes, gains }) => {
    const rate = medianValue(values);
    return { type, window, sessions: values.length, minutes: medianValue(minutes), gain: medianValue(gains), rate,
      rangePerMinuteKm: estimatedRangeFor(rate, consumption), score: values.length >= 2 && baseline[type] > 0 ? rate / baseline[type] * 100 : null };
  }).sort((a, b) => a.type.localeCompare(b.type) || b.rate - a.rate);
}

export function ownershipTotals(data, range, currency, capital) {
  const maps = ownershipMaps(data.ownership), ownership = maps.ownership;
  const ledger = ownership.ownershipCosts.filter((row) => row.currency === currency && inDateRange(row.date, range));
  const daily = records(data.daily).filter((row) => inDateRange(row.date, range));
  const charges = records(data.charges).filter((row) => inDateRange(row.date, range));
  const tariffCosts = charges.map((row) => chargeCostFromMaps(row, maps));
  const priced = tariffCosts.filter((row) => row.cost != null && (row.tariff?.currency === currency || (!row.tariff && row.cost === 0)));
  const amounts = Object.fromEntries(OWNERSHIP_COST_TYPES
    .map((kind) => [kind, total(ledger.filter((row) => row.kind === kind), "amount")]));
  const manualEnergy = ledger.some((row) => row.kind === "energy");
  if (!manualEnergy) amounts.energy = total(priced, "cost");
  const cost = amounts[capital] + amounts.insurance + amounts.maintenance + amounts.tyres + amounts.energy + amounts.finance;
  const distanceKm = total(daily, "distanceKm");
  const hasCosts = ledger.some((row) => row.kind === capital || !["purchase", "depreciation"].includes(row.kind)) || priced.length > 0;
  return { cost: hasCosts ? cost : null, perKm: hasCosts && distanceKm > 0 && (manualEnergy || (charges.length > 0 && priced.length === charges.length)) ? cost / distanceKm : null,
    distanceKm, amounts, manualEnergy, pricedCharges: priced.length, charges: charges.length };
}

export function configurationUsage(data, entry) {
  const range = { start: entry.start, end: entry.end };
  const rows = records(data.daily).filter((row) => inDateRange(row.date, range));
  return { distanceKm: total(rows, "distanceKm"), consumption: consumptionForDays(rows.filter((row) => hasValue(row.netEnergyKwh))) };
}

export function compareConsumptionBand(own, reference, system) {
  const value = consumptionValue(own?.consumptionKwh100, system);
  const baseline = consumptionValue(reference?.consumptionKwh100, system);
  return { value, baseline, difference: displayChange(value, baseline) };
}

export function parseBenchmark(text) {
  const data = JSON.parse(text), isCurve = data?.schema === "xpeng-analytics-curve/v1" && data.kind === "consumption-curve";
  if (!isCurve || !Array.isArray(data.rows) || !data.rows.length || data.rows.length > 25) throw new Error("benchmark_format");
  const seen = new Set();
  const bands = data.rows.map(({ lower, upper, consumptionKwh100, tripCount, confidence }) => {
    if (![lower, upper, consumptionKwh100].every(Number.isFinite) || lower < 20 || upper > 230 || upper - lower !== 10 || lower % 10 || seen.has(lower) || Math.abs(consumptionKwh100) > 500) throw new Error("benchmark_band");
    seen.add(lower);
    return { lower, upper, consumptionKwh100, tripCount: Number.isSafeInteger(tripCount) && tripCount >= 0 ? tripCount : null,
      confidence: ["low", "medium", "high"].includes(confidence) ? confidence : "low" };
  }).sort((a, b) => a.lower - b.lower);
  const { context = "all", grade = "all", minBatteryTempC = null, maxBatteryTempC = null, verySteady = false, incomplete = false } = data.selection || {};
  if (!["all", "urban", "road", "motorway"].includes(context) || !["all", "flat", "uphill", "downhill"].includes(grade)
    || ![minBatteryTempC, maxBatteryTempC].every((value) => value === null || Number.isFinite(value))
    || (minBatteryTempC !== null && maxBatteryTempC !== null && minBatteryTempC > maxBatteryTempC)) throw new Error("benchmark_filters");
  return { bands, selection: { context, grade, minBatteryTempC, maxBatteryTempC, verySteady: verySteady === true, incomplete: incomplete === true } };
}
