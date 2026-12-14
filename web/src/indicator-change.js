import { consumptionValue, displayChange } from "./units.js";

// Direction belongs to the displayed quantity. Only metrics with a known
// preference get an assessment. More distance, for example, is neutral.
const preferences = {
  consumption: "lower", consumptionKwh100: "lower",
  drivingEfficiency: "higher", chargingEfficiencyPct: "higher", efficiency: "higher",
  cost: "lower", parkedLoss: "lower", parkedLossPctPerDay: "lower",
};

export function assessment(delta, metric) {
  if (!Number.isFinite(delta) || delta === 0 || !preferences[metric]) return "neutral";
  return (delta > 0) === (preferences[metric] === "higher") ? "positive" : "negative";
}

export function drivingMetric(system) {
  return system === "imperial" ? "drivingEfficiency" : "consumption";
}

export function drivingChange(current, previous, system) {
  return displayChange(consumptionValue(current, system), consumptionValue(previous, system));
}

export function changeMagnitude(delta, locale, unit = "%") {
  if (!Number.isFinite(delta)) return null;
  const magnitude = Math.abs(delta);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  // A small real change must never read as either "+0%" or "−0%".
  return (magnitude > 0 && magnitude < 0.1 ? "<" + number.format(0.1) : number.format(magnitude)) + unit;
}

export function changeIndicator(delta, metric, locale, t, unit = "%") {
  if (!Number.isFinite(delta)) return null;
  const direction = delta > 0 ? "up" : delta < 0 ? "down" : "same";
  const impact = assessment(delta, metric);
  const magnitude = changeMagnitude(delta, locale, unit);
  const arrow = { up: "↑", down: "↓", same: "" }[direction];
  const sign = magnitude.startsWith("<") || !delta ? "" : delta > 0 ? "+" : "−";
  const value = arrow ? `${arrow} ${sign}${magnitude}` : magnitude;
  const note = !delta ? t("changeUnchanged") : impact === "neutral" ? "" :
    t(impact === "positive" ? "changeFavourable" : "changeUnfavourable");
  return { direction, impact, value, note, text: note ? `${value} · ${note}` : value };
}

export function drivingObservation(delta, system, locale, t) {
  if (!Number.isFinite(delta)) return null;
  const imperial = system === "imperial";
  if (delta === 0) return t(imperial ? "efficiencyUnchanged" : "consumptionUnchanged");
  const key = imperial
    ? delta > 0 ? "efficiencyIncreased" : "efficiencyDecreased"
    : delta > 0 ? "cockpitEfficiencyChanged" : "consumptionDecreased";
  return `${t(key)} ${changeMagnitude(delta, locale)}`;
}

// Preserve the source event and its dismissal ID. Reverse the description
// only when both the observation and the reference have valid reciprocals.
export function anomalyDescription(event, system, t) {
  const inverse = system === "imperial" && event.metric === "consumption";
  const label = t(inverse ? "dailyEfficiency" : `anomalyMetric_${event.metric}`);
  if (!inverse) return { label, direction: t(`anomalyDirection_${event.direction}`) };
  const delta = drivingChange(event.value, event.baseline, system);
  return { label, direction: delta == null ? t("cockpitNoComparison") :
    delta === 0 ? t("changeUnchanged") : t(delta > 0 ? "anomalyDirection_high" : "anomalyDirection_low") };
}
