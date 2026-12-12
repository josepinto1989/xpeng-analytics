import { hasValue, records } from "../dashboard-metrics.js";

export function latestVehicleReadings(trips, charges, rangeSamples) {
  const readings = { soc: null, range: null, odometer: null };
  const timestamps = { soc: -Infinity, range: -Infinity, odometer: -Infinity };
  const update = (kind, value, date) => {
    if (!hasValue(value) || !date) return;
    const time = Date.parse(date);
    if (time > timestamps[kind]) {
      timestamps[kind] = time;
      readings[kind] = { date, value: Number(value) };
    }
  };

  for (const charge of records(charges)) {
    const end = charge.endedAtUtc || charge.date;
    update("soc", charge.socEndPct, end);
    update("range", charge.rangeEndKm, end);
    // The engine looks up the odometer at the start of the charging session.
    update("odometer", charge.odometerKm, charge.startedAtUtc || charge.date);
  }
  for (const trip of records(trips)) {
    update("soc", trip.socEndPct, trip.endedAtUtc || trip.date);
  }
  for (const sample of records(rangeSamples)) {
    const date = sample.timestampUtc || sample.date;
    update("soc", sample.socPct, date);
    update("range", sample.displayedRangeKm, date);
  }
  return readings;
}
