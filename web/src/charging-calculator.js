import { efficiencyForCharges, estimatedRangeFor, hasValue } from "./dashboard-metrics.js";

const positive = (value) => hasValue(value) && Number(value) > 0;

export function observedChargingEfficiency(charges) {
  return efficiencyForCharges(charges.filter((row) => positive(row.batteryEnergyKwh) && positive(row.wallEnergyKwh)
    && Number(row.batteryEnergyKwh) <= Number(row.wallEnergyKwh)));
}

function coveredSlices(band, coverage, start, target) {
  const from = Math.max(start, band.socStart), to = Math.min(target, band.socEnd);
  if (to <= from || !positive(band.medianKw)) return [];
  const candidates = band.source === "interpolated" ? [[from, to]] : coverage;
  const slices = [];
  for (const [left, right] of candidates.map(([a, b]) => [Math.max(a, from), Math.min(b, to)]).sort((a, b) => a[0] - b[0])) {
    if (left >= right) continue;
    const last = slices.at(-1);
    if (last && last.to >= left) last.to = Math.max(last.to, right);
    else slices.push({ from: left, to: right, band });
  }
  return slices;
}

export function chargingSlices(curve, coverage, start = 0, target = 100) {
  return curve.flatMap((band, index) => {
    if (band.source === "interpolated" && (!coverage[index - 1]?.some(([, to]) => to >= band.socStart)
      || !coverage[index + 1]?.some(([from]) => from <= band.socEnd))) return [];
    return coveredSlices(band, coverage[index] ?? [], start, target);
  });
}

export function estimateCharging({ start, target, chargerKw, capacityKwh, efficiencyPct, price, consumption, curve, coverage, mode = "history" }) {
  if (![start, target, chargerKw].every(hasValue) || start < 0 || target > 100 || Number(start) >= Number(target) || !positive(chargerKw)) return null;
  start = Number(start);
  target = Number(target);
  const manual = mode === "manual";
  const slices = manual ? [] : chargingSlices(curve, coverage, start, target);
  const ranges = [];
  for (const { from, to } of slices) {
    const last = ranges.at(-1);
    if (last && Math.abs(last.to - from) < 1e-8) last.to = to;
    else ranges.push({ from, to });
  }
  const complete = manual || (ranges.length === 1 && ranges[0].from === start && ranges[0].to === target);
  const hasCapacity = positive(capacityKwh);
  const efficiency = positive(efficiencyPct) && efficiencyPct <= 100 ? efficiencyPct / 100 : null;
  const batteryKwh = hasCapacity ? capacityKwh * (target - start) / 100 : null;
  const gridKwh = batteryKwh != null && efficiency ? batteryKwh / efficiency : null;
  const canTime = hasCapacity && efficiency && slices.length > 0;
  const integrate = (field) => slices.reduce((minutes, { from, to, band }) => {
    const energy = capacityKwh * (to - from) / (100 * efficiency);
    return minutes + energy / Math.min(chargerKw, band[field]) * 60;
  }, 0);
  const coveredMinutes = manual ? (gridKwh == null ? null : gridKwh / chargerKw * 60) : canTime ? integrate("medianKw") : null;
  const hasSpread = canTime && slices.every(({ band }) => band.sessions >= 3 && positive(band.p10Kw) && positive(band.p90Kw));
  return {
    complete, ranges, interpolated: slices.some(({ band }) => band.source === "interpolated"), batteryKwh, gridKwh,
    lossKwh: gridKwh == null ? null : gridKwh - batteryKwh,
    coveredMinutes, fastMinutes: hasSpread ? integrate("p90Kw") : null, slowMinutes: hasSpread ? integrate("p10Kw") : null,
    averageKw: complete && coveredMinutes > 0 ? gridKwh / (coveredMinutes / 60) : null,
    cost: gridKwh != null && hasValue(price) && Number(price) >= 0 ? gridKwh * price : null,
    rangeKm: estimatedRangeFor(batteryKwh, consumption),
  };
}
