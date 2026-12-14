import assert from "node:assert/strict";
import { translator } from "../src/i18n.js";
import { displayChange, consumptionValue } from "../src/units.js";
import { comparePeriods } from "../src/period-comparison.js";
import { anomalyDescription, assessment, changeIndicator, drivingChange, drivingMetric, drivingObservation } from "../src/indicator-change.js";

const en = translator("en");
for (const missing of [null, undefined, "", " ", NaN, Infinity, -Infinity, false, {}, []]) {
  assert.equal(displayChange(missing, 10), null);
  assert.equal(displayChange(10, missing), null);
  assert.equal(drivingChange(missing, 20, "imperial"), null);
}
assert.equal(displayChange(0, 20), -100);
assert.equal(displayChange("25", "20"), 25);
assert.equal(displayChange(20, 0), null);
assert.equal(displayChange(20, -1), null);
assert.equal(displayChange(1e308, 1e-300), null);
assert.equal(changeIndicator(null, "cost", "en", en), null);
assert.equal(drivingObservation(null, "metric", "en", en), null);
assert.equal(drivingChange(0, 20, "imperial"), null);
assert.equal(drivingChange(20, 0, "imperial"), null);
assert.equal(drivingChange(-5, 20, "imperial"), null);
assert.equal(drivingChange(15, 20, "metric"), -25);
assert.ok(Math.abs(drivingChange(15, 20, "imperial") - 100 / 3) < 1e-9);
assert.ok(Math.abs(drivingChange(20, 15, "imperial") + 25) < 1e-9);

for (const locale of ["pt-PT", "en"]) {
  const t = translator(locale);
  const reading = (delta, metric, suffix) => changeIndicator(delta, metric, locale, t, suffix);
  for (const [metric, preference] of [["distance", 0], ["drivingHours", 0], ["temperature", 0], ["journeys", 0],
    ["cost", -1], ["parkedLoss", -1], ["chargingEfficiencyPct", 1], ["efficiency", 1],
    ["consumption", -1], ["drivingEfficiency", 1]]) {
    for (const delta of [0, -0, 3, -18.73, 0.00001, -0.02, 0.1, -0.1, 0.95, 4.65]) {
      const row = reading(delta, metric);
      assert.equal(row.direction, delta > 0 ? "up" : delta < 0 ? "down" : "same");
      assert.equal(row.impact, !delta || !preference ? "neutral" : delta * preference > 0 ? "positive" : "negative");
      if (delta) {
        assert.match(row.value, delta > 0 ? /^↑ / : /^↓ /);
        assert.doesNotMatch(row.text, /[+−]0%/);
        if (preference) assert.equal(row.note, t(row.impact === "positive" ? "changeFavourable" : "changeUnfavourable"));
        else assert.equal(row.note, "");
      } else {
        assert.equal(row.text, "0% · " + t("changeUnchanged"));
        assert.doesNotMatch(row.text, /[↑↓+−]/);
      }
    }
  }
  assert.equal(reading(0.01, "distance").value, locale === "en" ? "↑ <0.1%" : "↑ <0,1%");
  assert.equal(reading(-0.02, "distance").value, locale === "en" ? "↓ <0.1%" : "↓ <0,1%");
  assert.equal(reading(3.55, "temperature", "°F").value, locale === "en" ? "↑ +3.6°F" : "↑ +3,6°F");
  for (const [current, previous] of [[15, 20], [20, 15], [20, 20], [20.001, 20]]) {
    for (const system of ["metric", "imperial"]) {
      const imperial = system === "imperial";
      const delta = drivingChange(current, previous, system);
      const up = imperial ? current < previous : current > previous;
      const key = current === previous ? (imperial ? "efficiencyUnchanged" : "consumptionUnchanged") :
        imperial ? (up ? "efficiencyIncreased" : "efficiencyDecreased") : (up ? "cockpitEfficiencyChanged" : "consumptionDecreased");
      const phrase = drivingObservation(delta, system, locale, t);
      assert.ok(phrase.startsWith(t(key)), phrase);
      const label = reading(delta, drivingMetric(system));
      assert.equal(label.impact, current === previous ? "neutral" : current < previous ? "positive" : "negative");
      if (delta) assert.ok(phrase.endsWith(label.value.replace(/^[↑↓] [+−]?/, "")));
      const expected = (consumptionValue(current, system) / consumptionValue(previous, system) - 1) * 100;
      assert.ok(Math.abs(delta - expected) < 1e-10);
    }
  }
  const anomaly = { metric: "consumption", value: 30, baseline: 25, direction: "high" };
  assert.equal(anomalyDescription(anomaly, "metric", t).direction, t("anomalyDirection_high"));
  assert.equal(anomalyDescription(anomaly, "imperial", t).direction, t("anomalyDirection_low"));
  assert.equal(anomalyDescription({ ...anomaly, value: 0 }, "imperial", t).direction, t("cockpitNoComparison"));
}
const a = { start: "2026-10-01", end: "2026-10-01" };
const b = { start: "2026-10-02", end: "2026-10-02" };
const daily = [{ date: a.start, distanceKm: 30, netEnergyKwh: 6 }];
for (const empty of [[], [{ date: b.start, distanceKm: null }]]) {
  const diff = comparePeriods({ daily: [...daily, ...empty] }, a, b).differences;
  assert.equal(diff.distanceKm, null);
  assert.equal(diff.consumptionKwh100, null);
}
assert.equal(comparePeriods({ daily: [...daily, { date: b.start, distanceKm: 0 }] }, a, b).differences.distanceKm, -100);
assert.equal(assessment(0, "chargingEfficiencyPct"), "neutral");
console.log("RC2 directions, meanings, rounding, reciprocal units, empty periods and localised observations passed.");
