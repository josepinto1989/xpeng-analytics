export const DAY_MS = 86_400_000;
export const records = (value) => Array.isArray(value) ? value : [];
export const hasValue = (value) => value != null && value !== "" && Number.isFinite(Number(value));
export const total = (rows, key) => records(rows).reduce((sum, row) => sum + (Number(row?.[key]) || 0), 0);

export function medianValue(values) {
  const ordered = values.filter(hasValue).map(Number).sort((a, b) => a - b);
  const middle = Math.floor(ordered.length / 2);
  if (!ordered.length) return null;
  return ordered.length % 2 ? ordered[middle] : (ordered[middle - 1] + ordered[middle]) / 2;
}

// A missing measurement must not count as zero on only one side of a ratio.
// Sum paired readings first, preserving the existing weighting and measured zeros.
function pairedPercentage(rows, numerator, denominator) {
  let top = 0, bottom = 0;
  for (const row of records(rows)) {
    if (!hasValue(row?.[numerator]) || !hasValue(row?.[denominator])) continue;
    top += Number(row[numerator]);
    bottom += Number(row[denominator]);
  }
  return bottom > 0 ? top / bottom * 100 : null;
}

export function consumptionForDays(daily) {
  return pairedPercentage(daily, "netEnergyKwh", "distanceKm");
}

export function estimatedRangeFor(capacity, consumption) {
  return capacity > 0 && consumption > 0 ? capacity / consumption * 100 : null;
}

export function efficiencyForCharges(charges) {
  return pairedPercentage(charges, "batteryEnergyKwh", "wallEnergyKwh");
}

export function shiftDay(day, offset) {
  const value = Date.parse(`${day}T12:00:00Z`);
  return Number.isFinite(value) ? new Date(value + offset * DAY_MS).toISOString().slice(0, 10) : "";
}

export function dashboardPeriod(period, maxDate, range) {
  if (period === "all") return {};
  if (period === "custom") {
    const { start, end } = range ?? {};
    return start && end && start > end ? { start: end, end: start } : { start, end };
  }
  return { start: shiftDay(maxDate, 1 - Number(period)), end: maxDate };
}

export function inDateRange(value, { start, end }) {
  const day = String(value || "").slice(0, 10);
  return Boolean(day && (!start || day >= start) && (!end || day <= end));
}

export function previousPeriod({ start, end }, days) {
  if (!start || !end || !days.some((row) => row.date >= start && row.date <= end)) return null;
  const count = Math.round((Date.parse(end) - Date.parse(start)) / DAY_MS) + 1;
  if (!Number.isFinite(count) || count < 1) return null;
  return { start: shiftDay(start, -count), end: shiftDay(start, -1) };
}

export function comparedWithTypical(selected, history, field, idKey, groupKey) {
  if (!hasValue(selected?.[field])) return null;
  const previous = records(history).filter((row) => row[idKey] !== selected[idKey] &&
    row.startedAtUtc && row.startedAtUtc < selected.startedAtUtc &&
    (!groupKey || row[groupKey] === selected[groupKey]) && hasValue(row[field]));
  return previous.length >= 3 ? { value: medianValue(previous.map((row) => row[field])), count: previous.length } : null;
}
