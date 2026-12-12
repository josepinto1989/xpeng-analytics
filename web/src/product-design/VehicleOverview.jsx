import React, { useMemo } from "react";
import { hasValue } from "../dashboard-metrics.js";
import { distanceUnit, distanceValue } from "../units.js";
import { resolvedVehicleProfile } from "../vehicle-catalog.js";
import { Button, Metric } from "./Primitives.jsx";

function useLatestVehicleReadings(journeys, charges) {
  return useMemo(() => {
    const readings = { soc: null, range: null, odometer: null };
    for (const [rows, fields] of [
      [journeys, { soc: "socEndPct", range: "rangeEndKm" }],
      [charges, { soc: "socEndPct", range: "rangeEndKm", odometer: "odometerKm" }],
    ]) {
      for (const row of rows ?? []) {
        const date = row.endedAtUtc || row.startedAtUtc || row.date;
        if (!date) continue;
        for (const [kind, field] of Object.entries(fields)) {
          if (hasValue(row[field]) && (!readings[kind] || date > readings[kind].date)) readings[kind] = { date, value: Number(row[field]) };
        }
      }
    }
    return readings;
  }, [journeys, charges]);
}

export default function VehicleOverview({ data, locale, system, t, onOpenBattery }) {
  const profile = resolvedVehicleProfile(data.ownership?.vehicleProfile);
  const readings = useLatestVehicleReadings(data.journeys, data.charges);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" });
  const displayDate = (reading) => {
    if (!reading) return t("productReadingUnavailable");
    const stamp = new Date(reading.date.length === 10 ? `${reading.date}T12:00:00` : reading.date);
    return Number.isNaN(stamp.valueOf()) ? t("productReadingUnavailable") : <time dateTime={reading.date}>{date.format(stamp)}</time>;
  };
  const distance = (reading) => reading ? number.format(distanceValue(reading.value, system)) : null;
  const model = profile?.model && profile.id !== "custom" ? `XPENG ${profile.model}` : profile?.model || t("productMyVehicle");
  return <section className="pd-vehicle" aria-label={t("productVehicleSnapshot")}>
    <header>
      <p>{t("productVehicleSnapshot")}</p>
      <h2>{model}</h2>
      {profile?.variant && <p>{[profile.generation, profile.variant].filter(Boolean).join(" · ")}</p>}
    </header>
    {(!profile || ["G6", "G9"].includes(profile.model)) &&
      <img className="pd-vehicle-image" src={`${import.meta.env.BASE_URL}assets/replay/generic-suv-body.png`} width="1774" height="886" alt={t("productVehicleIllustration")} title={t("productVehicleIllustration")} loading="lazy" decoding="async"/>}
    <dl className="pd-vehicle-metrics">
      <Metric label={t("batterySoc")} value={readings.soc ? number.format(readings.soc.value) : null} unit="%" note={displayDate(readings.soc)}/>
      <Metric label={t("displayedRange")} value={distance(readings.range)} unit={distanceUnit(system)} note={displayDate(readings.range)}/>
      <Metric label={t("odometer")} value={distance(readings.odometer)} unit={distanceUnit(system)} note={displayDate(readings.odometer)}/>
    </dl>
    {onOpenBattery && <Button variant="quiet" onClick={onOpenBattery}>{t("nav_battery")} <span aria-hidden="true">→</span></Button>}
  </section>;
}
