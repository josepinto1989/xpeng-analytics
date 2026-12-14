import { consumptionForDays, DAY_MS, efficiencyForCharges } from "./dashboard-metrics.js";
import { consumptionValue, displayChange } from "./units.js";

const rows = (value) => Array.isArray(value) ? value : [];
const finite = (value) => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));
const inside = (value, start, end) => { const date = String(value || "").slice(0, 10); return date && (!start || date >= start) && (!end || date <= end); };
const sum = (items, field) => items.reduce((total, item) => total + (Number(item?.[field]) || 0), 0);

function shiftDate(value, days) {
  const date = new Date(`${value}T12:00:00Z`);
  if (!Number.isFinite(date.getTime())) return value;
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function comparisonDefaults(minDate, maxDate) {
  const end = maxDate || new Date().toISOString().slice(0, 10);
  const start = minDate && minDate <= end ? minDate : end;
  const inclusiveDays = Math.max(1, Math.round((Date.parse(`${end}T12:00:00Z`) - Date.parse(`${start}T12:00:00Z`)) / 86_400_000) + 1);
  const periodDays = Math.max(1, Math.min(30, Math.floor(inclusiveDays / 2) || 1));
  const secondStart = shiftDate(end, -(periodDays - 1));
  const firstEnd = shiftDate(secondStart, -1);
  const firstStart = firstEnd < start ? start : shiftDate(firstEnd, -(periodDays - 1));
  return firstEnd < start
    ? { a: { start, end }, b: { start, end } }
    : { a: { start: firstStart, end: firstEnd }, b: { start: secondStart, end } };
}

function median(values) {
  const sorted = values.map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function summarisePeriod(data, start, end) {
  const daily = rows(data?.daily).filter((row) => inside(row?.date, start, end))
    .sort((left, right) => left.date.localeCompare(right.date));
  const firstDay = Date.parse(start || daily[0]?.date);
  const journeys = rows(data?.journeys).filter((row) => inside(row?.date || row?.startedAtUtc, start, end));
  const charges = rows(data?.charges).filter((row) => inside(row?.date || row?.startedAtUtc, start, end));
  const parking = rows(data?.battery?.parking).filter((row) => inside(row?.startedAtUtc, start, end));
  const distanceKm = sum(daily, "distanceKm"), wallEnergyKwh = sum(charges, "wallEnergyKwh");
  return { start, end, observedDays: new Set(daily.map((row) => row.date)).size, distanceKm, journeys: journeys.length, drivingHours: daily.reduce((seconds, row) => seconds + (row.drivingSeconds ?? (row.drivingHours || 0) * 3600), 0) / 3600, consumptionKwh100: consumptionForDays(daily), regeneratedKwh: daily.some(row => row.regeneratedKwh === null) ? null : sum(daily, "regeneratedKwh"), charges: charges.length, wallEnergyKwh, chargingEfficiencyPct: efficiencyForCharges(charges), parkedLossPctPerDay: median(parking.filter((row) => Number(row?.durationHours) >= 6 && finite(row?.socLossPerDay)).map((row) => row.socLossPerDay)), daily: daily.map((row) => ({ ...row, relativeDay: (Date.parse(row.date) - firstDay) / DAY_MS + 1 })) };
}

export function comparePeriods(data, first, second, system = "metric") {
  const a = summarisePeriod(data, first?.start, first?.end), b = summarisePeriod(data, second?.start, second?.end);
  const metrics = ["distanceKm", "journeys", "drivingHours", "consumptionKwh100", "regeneratedKwh", "wallEnergyKwh", "chargingEfficiencyPct", "parkedLossPctPerDay"];
  const differences = Object.fromEntries(metrics.map((metric) => {
    // An empty window or an absent reading is not a measured fall to zero.
    if (!a.observedDays || !b.observedDays) return [metric, null];
    if (["distanceKm", "drivingHours", "regeneratedKwh"].includes(metric) &&
      [a, b].some((period) => !period.daily.some((row) => finite(row[metric])))) return [metric, null];
    const display = metric === "consumptionKwh100" ? (value) => consumptionValue(value, system) : (value) => value;
    const before = display(a[metric]), after = display(b[metric]);
    return [metric, displayChange(after, before)];
  }));
  const byDay = (period) => new Map(period.daily.filter((row) => Number.isInteger(row.relativeDay)).map((row) => [row.relativeDay, row]));
  const daysA = byDay(a), daysB = byDay(b);
  const days = [...new Set([...daysA.keys(), ...daysB.keys()])].sort((left, right) => left - right);
  const timeline = [];
  const append = (day) => {
    const rowA = daysA.get(day), rowB = daysB.get(day);
    timeline.push({ day, distanceA: rowA?.distanceKm ?? null, distanceB: rowB?.distanceKm ?? null,
      consumptionA: rowA?.consumptionKwh100 ?? null, consumptionB: rowB?.consumptionKwh100 ?? null });
  };
  if (days[0] > 1) append(1);
  for (const day of days) {
    const previous = timeline.at(-1)?.day;
    // Keep sparse periods sparse while breaking lines across gaps in both periods.
    if (previous != null && day > previous + 1 && (daysA.has(previous) || daysB.has(previous))) append(previous + 1);
    append(day);
  }
  return { a, b, differences, timeline };
}
