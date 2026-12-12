import { chargingSlices, estimateCharging } from "./charging-calculator.js";
import { hasValue } from "./dashboard-metrics.js";

export function buildChargingSimulationProfile({ type, curve, coverage, capacityKwh, efficiencyPct, start, target, chargerKw, price, currency, selection }) {
  const slices = chargingSlices(curve, coverage);
  const round = (value) => Number(value.toFixed(5));
  const capacity = capacityKwh > 0 ? Number(capacityKwh) : null;
  const efficiency = efficiencyPct > 0 && efficiencyPct <= 100 ? Number(efficiencyPct) : null;
  const numeric = (value) => hasValue(value) ? Number(value) : null;
  const bands = slices.map(({ from, to, band }) => ({
    socStartPct: from, socEndPct: to,
    batteryStartKwh: capacity == null ? null : round(capacity * from / 100),
    batteryEndKwh: capacity == null ? null : round(capacity * to / 100),
    inputPowerKw: band.medianKw, source: band.source, sessions: band.sessions,
  }));
  const scenario = { startSocPct: numeric(start), targetSocPct: numeric(target), chargerLimitKw: numeric(chargerKw), pricePerKwh: numeric(price), currency };
  const estimate = estimateCharging({ start, target, chargerKw, price, capacityKwh: capacity, efficiencyPct: efficiency, curve, coverage });
  const fullObserved = bands.length >= 2 && bands.length <= 20 && bands[0].socStartPct === 0 && bands.at(-1).socEndPct === 100
    && bands.every((band, i) => band.source === "observed" && (i === 0 || bands[i - 1].socEndPct === band.socStartPct));
  const tomtom = type === "DC" && capacity != null && fullObserved ? {
    chargingParameters: { batteryCurveInterpolation: "piecewiseConstant", batteryCurve: bands.map((band) => ({
      stateOfChargeInkWh: capacity * band.socStartPct / 100, maxPowerInkW: band.inputPowerKw,
    })) },
  } : null;
  const here = tomtom ? {
    "ev[maxCharge]": capacity,
    "ev[chargingCurve]": [0, bands[0].inputPowerKw,
      ...bands.flatMap((band) => [round((band.batteryStartKwh + band.batteryEndKwh) / 2), band.inputPowerKw]),
      capacity, bands.at(-1).inputPowerKw].join(","),
  } : null;
  return {
    schema: `xpeng-analytics-${type.toLowerCase()}-simulation/v1`, selection: { ...selection, type }, usableCapacityKwh: capacity, efficiencyPct: efficiency,
    powerBasis: "observed-median-charging-input", scenario, bands, estimate, tomtom, here,
  };
}
