const rows = (value) => Array.isArray(value) ? value : [];
const finite = (value) => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));

function median(values) {
  const sorted = values.map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function crossing(series, target) {
  for (let index = 1; index < series.length; index += 1) {
    const before = series[index - 1], after = series[index];
    const a = Number(before?.socPct), b = Number(after?.socPct);
    if (!finite(a) || !finite(b) || b < a || target < a || target > b) continue;
    const ratio = b === a ? 0 : (target - a) / (b - a);
    return Number(before.elapsedMinutes) + (Number(after.elapsedMinutes) - Number(before.elapsedMinutes)) * ratio;
  }
  return null;
}

function taperSoc(series, peakPowerKw) {
  if (!(peakPowerKw > 0)) return null;
  const threshold = peakPowerKw * .8;
  const peakIndex = series.reduce((best, point, index) => Number(point?.powerKw) > Number(series[best]?.powerKw) ? index : best, 0);
  for (let index = peakIndex + 1; index < series.length - 2; index += 1) {
    const window = series.slice(index, index + 3);
    if (window.every((point) => finite(point?.powerKw) && Number(point.powerKw) <= threshold) && finite(series[index]?.socPct)) return Number(series[index].socPct);
  }
  return null;
}

export function analyseChargeSession(charge) {
  const series = rows(charge?.series).filter((point) => finite(point?.elapsedMinutes) && finite(point?.socPct) && finite(point?.powerKw)).sort((a, b) => Number(a.elapsedMinutes) - Number(b.elapsedMinutes));
  const peakPowerKw = finite(charge?.maxPowerKw) ? Number(charge.maxPowerKw) : Math.max(...series.map((point) => Number(point.powerKw)), 0);
  const at10 = crossing(series, 10), at20 = crossing(series, 20), at80 = crossing(series, 80);
  return {
    chargeId: charge?.chargeId || "",
    hasSeries: series.length > 1,
    tenToEightyMinutes: at10 != null && at80 != null && at80 >= at10 ? at80 - at10 : null,
    twentyToEightyMinutes: at20 != null && at80 != null && at80 >= at20 ? at80 - at20 : null,
    taperSocPct: charge?.chargeType === "DC" ? taperSoc(series, peakPowerKw) : null,
    peakPowerKw,
    averagePowerKw: finite(charge?.avgPowerKw) ? Number(charge.avgPowerKw) : median(series.map((point) => point.powerKw)),
    temperatureRiseC: finite(charge?.batteryTempStartC) && finite(charge?.batteryTempEndC) ? Number(charge.batteryTempEndC) - Number(charge.batteryTempStartC) : null,
  };
}

export function buildChargeComparison(charges) {
  const selected = rows(charges).slice(0, 3);
  const analyses = selected.map(analyseChargeSession);
  const bySoc = new Map();
  selected.forEach((charge, sessionIndex) => {
    const bestByBin = new Map();
    rows(charge?.series).forEach((point) => {
      if (!finite(point?.socPct) || !finite(point?.powerKw)) return;
      const soc = Math.max(0, Math.min(100, Math.round(Number(point.socPct))));
      const existing = bestByBin.get(soc);
      if (!existing || Number(point.powerKw) > Number(existing.powerKw)) bestByBin.set(soc, point);
    });
    bestByBin.forEach((point, soc) => {
      const row = bySoc.get(soc) || { socPct: soc };
      row[`session${sessionIndex + 1}`] = Number(point.powerKw);
      bySoc.set(soc, row);
    });
  });
  return { analyses, curve: [...bySoc.values()].sort((a, b) => a.socPct - b.socPct) };
}

const BAND_WIDTH = 5;
const BAND_COUNT = 100 / BAND_WIDTH;
export const CHARGE_PEAK_BANDS = {
  AC: [4, 8, 12],
  DC: [50, 100, 150, 200],
};

export function summariseChargeCurve(series) {
  const readings = Array.from({ length: BAND_COUNT }, () => []);
  for (const point of rows(series)) {
    if (!finite(point?.socPct) || !finite(point?.powerKw)) continue;
    const soc = Number(point.socPct), power = Number(point.powerKw);
    if (soc < 0 || soc > 100 || power <= 0) continue;
    const index = Math.min(BAND_COUNT - 1, Math.floor(soc / BAND_WIDTH));
    readings[index].push(power);
  }
  return readings.map((band) => median(band));
}

export function observedLowSocMinutes(series) {
  let start = null, previous = null;
  for (const point of rows(series)) {
    if (![point?.elapsedMinutes, point?.socPct, point?.powerKw].every(finite) || Number(point.powerKw) <= 0) {
      start = previous = null;
      continue;
    }
    const time = Number(point.elapsedMinutes), soc = Number(point.socPct);
    if (!previous || time < previous.time || time - previous.time > 5 || soc < previous.soc || soc - previous.soc > 5) start = null;
    if (soc === 0) start ??= time;
    if (start !== null && previous && soc >= 10 && previous.soc < 10) {
      const end = previous.time + (time - previous.time) * (10 - previous.soc) / (soc - previous.soc);
      return end > start ? end - start : null;
    }
    previous = { time, soc };
  }
  return null;
}

export function chargeCurveSummary(series) {
  return { personalCurve: summariseChargeCurve(series), lowSocMinutes: observedLowSocMinutes(series) };
}

function quantile(sorted, fraction) {
  const index = (sorted.length - 1) * fraction;
  const lower = Math.floor(index), upper = Math.ceil(index);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (index - lower);
}

export function filterPersonalCharges(charges, { type, peakBand = "all", minTemp = null, maxTemp = null }) {
  const bounds = CHARGE_PEAK_BANDS[type] ?? [];
  return rows(charges).filter((charge) => {
    if (charge.chargeType !== type) return false;
    if (peakBand !== "all") {
      const peak = charge.maxPowerKw, index = Number(peakBand);
      if (!finite(peak) || Number(peak) <= 0 || peak < (bounds[index - 1] ?? 0) || peak >= (bounds[index] ?? Infinity)) return false;
    }
    if (minTemp === null && maxTemp === null) return true;
    const temp = charge.batteryTempStartC;
    return finite(temp) && (minTemp === null || temp >= minTemp) && (maxTemp === null || temp <= maxTemp);
  });
}

export function buildPersonalChargeCurve(charges) {
  const samples = Array.from({ length: BAND_COUNT }, () => []);
  const coverage = Array.from({ length: BAND_COUNT }, () => []);
  let contributingSessions = 0;
  for (const charge of rows(charges)) {
    const bands = charge.personalCurve ?? summariseChargeCurve(charge.series);
    if (!bands.some((value) => finite(value) && Number(value) > 0)) continue;
    contributingSessions += 1;
    for (let index = 0; index < BAND_COUNT; index++) {
      const value = bands[index];
      if (!finite(value) || Number(value) <= 0) continue;
      samples[index].push(Number(value));
      if (finite(charge.socStartPct) && finite(charge.socEndPct)) {
        const from = Math.max(index * BAND_WIDTH, Number(charge.socStartPct));
        const to = Math.min((index + 1) * BAND_WIDTH, Number(charge.socEndPct));
        if (to > from) coverage[index].push([from, to]);
      }
    }
  }
  const medians = samples.map((band) => median(band));
  const curve = samples.map((values, index) => {
    const socStart = index * BAND_WIDTH, socEnd = socStart + BAND_WIDTH;
    const band = { socStart, socEnd, socPct: (socStart + socEnd) / 2, sessions: values.length };
    if (!values.length) {
      const before = medians[index - 1], after = medians[index + 1];
      const interpolated = before != null && after != null;
      return { ...band, source: interpolated ? "interpolated" : "none", medianKw: interpolated ? (before + after) / 2 : null, confidence: 0 };
    }
    const sorted = values.slice().sort((a, b) => a - b);
    return { ...band, source: "observed", meanKw: values.reduce((total, value) => total + value, 0) / values.length,
      medianKw: medians[index], p10Kw: quantile(sorted, .1), p90Kw: quantile(sorted, .9),
      confidence: Math.min(100, values.length * 10) };
  });
  return { curve, coverage, contributingSessions };
}
