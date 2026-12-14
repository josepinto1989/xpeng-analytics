import React, { useEffect, useMemo, useState } from "react";
import { batteryLifetime, chargingStrategies, compareConsumptionBand, configurationUsage, ownershipTotals, parseBenchmark, softwareImpact } from "./personal-ev-analytics.js";
import { buildConsumptionCurve } from "./consumption-curve.js";
import { changeIndicator, drivingMetric } from "./indicator-change.js";
import { TARIFF_CURRENCIES, OWNERSHIP_COST_TYPES, VEHICLE_CONFIG_TYPES, MAX_SOFTWARE_UPDATES, validDate, validateOwnershipMetadata } from "./ownership-metadata.js";
import { consumptionUnit, consumptionValue, distanceUnit, distanceValue, speedUnit, speedValue, temperatureUnit, temperatureValue } from "./units.js";

const defaultUnits = { system: "metric" };
const display = (locale) => (value, unit = "", digits = 1) => value == null || !Number.isFinite(value) ? "—" : `${new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value)}${unit ? ` ${unit}` : ""}`;
const monthWithin = (month, range) => (!range.start || month >= range.start.slice(0, 7)) && (!range.end || month <= range.end.slice(0, 7));

function Results({ rows }) {
  return <dl className="calculator-results">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

function Table({ headings, rows, label }) {
  return <div className="personal-curve-table" tabIndex={0} role="region" aria-label={label}>
    <table><thead><tr>{headings.map((heading) => <th scope="col" key={heading}>{heading}</th>)}</tr></thead>
      <tbody>{rows.map(([key, title, ...values]) => <tr key={key}><th scope="row">{title}</th>{values.map((value, i) => <td key={i}>{value}</td>)}</tr>)}</tbody>
    </table>
  </div>;
}

export function BatteryLifetimePanel({ data, range, capacity, locale, t, onRequestRecordDetails }) {
  const pending = data.quality?.pendingExposureMonths;
  const next = pending?.find((month) => monthWithin(month, range));
  useEffect(() => { if (next) onRequestRecordDetails?.({ exposureMonth: next }); }, [next, pending, onRequestRecordDetails]);
  const metrics = useMemo(() => batteryLifetime(data, range, capacity), [data, range.start, range.end, capacity]);
  const d = display(locale);
  const hours = (value, coverage) => coverage > 0 ? d(value / 3600, "h", 2) : "—";
  return <div className="personal-charge-curve">
    <Results rows={[[t("evCycles"), d(metrics.equivalentCycles, "", 2)], [t("batteryEnergy"), d(metrics.batteryKwh, "kWh")],
      [t("evDrivingEnergy"), d(metrics.drivingKwh, "kWh")], [t("evDcEnergy"), d(metrics.dcKwh, "kWh")], [t("evDcSessions"), d(metrics.dcSessions)],
      [t("evLowSoc"), hours(metrics.lowSocSeconds, metrics.socSeconds)], [t("evHighSoc"), hours(metrics.highSocSeconds, metrics.socSeconds)],
      [t("evCold"), hours(metrics.coldSeconds, metrics.temperatureSeconds)], [t("evHot"), hours(metrics.hotSeconds, metrics.temperatureSeconds)]]}/>
    <p>{t("evExposureCoverage")} {hours(metrics.socSeconds, metrics.socSeconds)} SOC · {hours(metrics.temperatureSeconds, metrics.temperatureSeconds)} {t("evBatteryTemp")} · {d(metrics.daysWithExposure)} {t("daysLower")}</p>
    {next && <p role="status">{t("consumptionLoading")}</p>}
    {data.quality?.failedExposureMonths?.some((month) => monthWithin(month, range)) && <p role="status">{t("consumptionIncomplete")}</p>}
    <p>{t("evLifetimeMethod")}</p>
  </div>;
}

export function ChargingStrategiesPanel({ charges, consumption, locale, t, units }) {
  const groups = useMemo(() => chargingStrategies(charges, consumption), [charges, consumption]);
  const d = display(locale);
  const distance = distanceUnit(units.system);
  return <div className="personal-charge-curve">{groups.length ? <Table label={t("evStrategies")}
    headings={[t("evChargeWindow"), t("personalCurveCount"), t("duration"), t("typicalSocGain"), t("evEnergyRate"), t("evRangeRate"), t("evStrategyScore")]}
    rows={groups.map((row) => [`${row.type}-${row.window}`, `${row.type} · ${t(`evWindow_${row.window}`)}`, d(row.sessions), d(row.minutes, "min"), d(row.gain, "pp"), d(row.rate, "kWh/min", 2),
      d(row.rangePerMinuteKm == null ? null : distanceValue(row.rangePerMinuteKm, units.system), `${distance}/min`, 2), d(row.score)])}/> : <p>{t("evNoStrategies")}</p>}
    <p>{t("evStrategyMethod")}</p>
  </div>;
}

export function SoftwareImpactPanel({ data, capacity, locale, t, units, onSaveOwnership, disabled }) {
  const ownership = useMemo(() => validateOwnershipMetadata(data.ownership), [data.ownership]);
  const updates = useMemo(() => [...ownership.softwareUpdates].sort((a, b) => b.date.localeCompare(a.date)), [ownership]);
  const [selectedId, setSelectedId] = useState(""), [days, setDays] = useState(14);
  const [version, setVersion] = useState(""), [date, setDate] = useState("");
  const [editing, setEditing] = useState(false), [error, setError] = useState("");
  const [pending, setPending] = useState(null);
  const waiting = pending !== null && pending === data.ownership;
  const selected = updates.find((row) => row.id === selectedId) ?? updates[0];
  const comparison = useMemo(() => selected ? softwareImpact(data, selected.date, days, capacity) : null,
    [data, selected?.date, days, capacity]);
  const d = display(locale), dist = distanceUnit(units.system);
  const values = (row) => row.empty ? Array(12).fill("—") : [d(row.observedDays), d(distanceValue(row.distanceKm, units.system), dist),
    d(row.consumptionKwh100 == null ? null : consumptionValue(row.consumptionKwh100, units.system), consumptionUnit(units.system)),
    d(row.regeneratedKwh, "kWh"), d(row.charges), d(row.wallEnergyKwh, "kWh"), d(row.chargingEfficiencyPct, "%"),
    d(row.rangeKm == null ? null : distanceValue(row.rangeKm, units.system), dist), d(row.parkedLossPctPerDay, "%/24 h", 2),
    d(row.temperatureC == null ? null : temperatureValue(row.temperatureC, units.system), temperatureUnit(units.system)), d(row.gpsJourneys),
    d(row.averageJourneyKm == null ? null : distanceValue(row.averageJourneyKm, units.system), dist)];
  const before = comparison ? values(comparison.before) : [], after = comparison ? values(comparison.after) : [];
  const form = (update) => {
    setEditing(Boolean(update)); setVersion(update?.version ?? ""); setDate(update?.date ?? ""); setError("");
  };
  const commit = (softwareUpdates, id) => {
    setPending(data.ownership);
    onSaveOwnership({ ...ownership, softwareUpdates });
    setSelectedId(id);
    form(null);
  };
  const save = (event) => {
    event.preventDefault();
    if (waiting || disabled) return;
    if (!version.trim() || !validDate(date) || date < "0001-01-01") return setError("evInvalidUpdate");
    const id = editing ? selected.id : crypto.randomUUID();
    const others = updates.filter(row => row.id !== id);
    if (others.some(row => row.date === date)) return setError("evDuplicateUpdate");
    if (others.length >= MAX_SOFTWARE_UPDATES) return setError("evUpdateLimit");
    commit([...others, { id, version: version.trim(), date }], id);
  };
  const heading = (label, period) => `${t(label)} · ${period.empty ? "—" : `${period.start}–${period.end}`}`;
  return <div className="personal-charge-curve">
    <form className="personal-curve-controls" onSubmit={save}>
      <label>{t("evXosVersion")}<input required maxLength={40} value={version} onChange={(event) => setVersion(event.target.value)}/></label>
      <label>{t("evUpdateDate")}<input required type="date" min="0001-01-01" max="9999-12-31" value={date} onChange={(event) => setDate(event.target.value)}/></label>
      <button type="submit" className="secondary-button" disabled={disabled || waiting}>{t(editing ? "evSaveUpdate" : "evAddUpdate")}</button>
      {editing && <button type="button" className="secondary-button" onClick={() => form(null)}>{t("evCancelUpdate")}</button>}
    </form>
    {error && <p role="alert">{t(error)}</p>}
    {selected && <>
      <div className="personal-curve-controls">
        <label>{t("evSelectedUpdate")}<select disabled={waiting || editing} value={selected.id} onChange={(event) => { setSelectedId(event.target.value); setError(""); }}>{updates.map((row) => <option key={row.id} value={row.id}>{row.version} · {row.date}</option>)}</select></label>
        <label>{t("evDaysEachSide")}<select value={days} onChange={(event) => setDays(Number(event.target.value))}>{[7, 14, 30].map((value) => <option key={value}>{value}</option>)}</select></label>
        <button type="button" className="secondary-button" disabled={disabled || waiting || editing} onClick={() => form(selected)}>{t("evEditUpdate")}</button>
        <button type="button" className="secondary-button" disabled={disabled || waiting || editing} onClick={() => commit(updates.filter(row => row.id !== selected.id), "")}>{t("evRemoveUpdate")}</button>
      </div>
      <Table label={t("evXosImpact")} headings={[t("evMetric"), heading("evBefore", comparison.before), heading("evAfter", comparison.after)]}
        rows={["evObservedDays", "distance", units.system === "imperial" ? "drivingEfficiency" : "averageConsumption", "regeneratedEnergy", "personalCurveCount", "gridEnergy", "chargeEfficiency", "realRange100", "parkedLossPerDay", "evBatteryTemp", "evGpsJourneys", "evAverageJourney"].map((key, index) => [key, t(key), before[index], after[index]])}/>
      <p>{t("evXosMethod")}</p>
    </>}
  </div>;
}

export function OwnershipLedger({ data, locale, t, units = defaultUnits, onSaveOwnership, minDate, maxDate }) {
  const ownership = validateOwnershipMetadata(data.ownership);
  const [from, setFrom] = useState(minDate || ""), [to, setTo] = useState(maxDate || "");
  const [currency, setCurrency] = useState(TARIFF_CURRENCIES[0]), [capital, setCapital] = useState("depreciation");
  const [kind, setKind] = useState("maintenance");
  const [config, setConfig] = useState("tyres");
  const d = display(locale), unit = distanceUnit(units.system);
  const validRange = !from || !to || from <= to;
  const totals = useMemo(() => validRange ? ownershipTotals(data, { start: from, end: to }, currency, capital) : null, [data, validRange, from, to, currency, capital]);
  const add = (event, key, values) => {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    const id = crypto.randomUUID();
    const updated = validateOwnershipMetadata({ ...ownership, [key]: [...ownership[key], { id, ...fields, ...values }] });
    if (!updated[key].some((row) => row.id === id)) return;
    onSaveOwnership(updated);
    form.reset();
  };
  const remove = (key, id) => onSaveOwnership({ ...ownership, [key]: ownership[key].filter((row) => row.id !== id) });
  return <div className="personal-charge-curve">
    <h3>{t("evConfigurations")}</h3>
    <form className="personal-curve-controls" onSubmit={(event) => add(event, "configurations", { kind: config })}>
      <label>{t("evConfigurationType")}<select value={config} onChange={(event) => setConfig(event.target.value)}>{VEHICLE_CONFIG_TYPES.map((key) => <option key={key} value={key}>{t(`evConfig_${key}`)}</option>)}</select></label>
      <label>{t("evDescription")}<input name="name" required maxLength={80}/></label>
      <label>{t("evStartDate")}<input name="start" type="date" required/></label>
      <label>{t("evOptionalEndDate")}<input name="end" type="date"/></label>
      <button className="secondary-button" type="submit">{t("evAddConfig")}</button>
    </form>
    {!!ownership.configurations.length && <Table label={t("evConfigurations")} headings={[t("evDescription"), t("evDates"), t("distance"), t(units.system === "imperial" ? "drivingEfficiency" : "averageConsumption"), t("remove")]}
      rows={ownership.configurations.map((row) => {
        const usage = configurationUsage(data, row);
        return [row.id, `${row.name} · ${t(`evConfig_${row.kind}`)}`, `${row.start}–${row.end || t("evOpenEnded")}`, d(distanceValue(usage.distanceKm, units.system), unit),
          d(usage.consumption == null ? null : consumptionValue(usage.consumption, units.system), consumptionUnit(units.system)), <button type="button" className="secondary-button" onClick={() => remove("configurations", row.id)}>{t("remove")}</button>];
      })}/>}
    <p>{t("evConfigMethod")}</p>
    <h3>{t("evCosts")}</h3>
    <div className="personal-curve-controls">
      <label>{t("evStartDate")}<input type="date" value={from} onChange={(event) => setFrom(event.target.value)}/></label>
      <label>{t("evEndDate")}<input type="date" value={to} onChange={(event) => setTo(event.target.value)}/></label>
      <label>{t("calculatorCurrency")}<select value={currency} onChange={(event) => setCurrency(event.target.value)}>{TARIFF_CURRENCIES.map((code) => <option key={code}>{code}</option>)}</select></label>
      <label>{t("evCapitalMethod")}<select value={capital} onChange={(event) => setCapital(event.target.value)}>{["depreciation", "purchase"].map((key) => <option key={key} value={key}>{t(`evCost_${key}`)}</option>)}</select></label>
    </div>
    <form className="personal-curve-controls" onSubmit={(event) => add(event, "ownershipCosts", { kind, currency })}>
      <label>{t("evCostType")}<select value={kind} onChange={(event) => setKind(event.target.value)}>{OWNERSHIP_COST_TYPES.map((key) => <option key={key} value={key}>{t(`evCost_${key}`)}</option>)}</select></label>
      <label>{t("date")}<input name="date" type="date" required/></label>
      <label>{t("evAmount")} ({currency})<input name="amount" type="number" required min="0.01" max="1000000" step="any"/></label>
      <label>{t("evDescription")}<input name="note" maxLength={120}/></label>
      <button type="submit" className="secondary-button">{t("evAddCost")}</button>
    </form>
    {!totals ? <p role="status">{t("evInvalidDates")}</p> : <>
      <Results rows={[[t("evTrackedCost"), d(totals.cost, currency, 2)], [t("evCostPerDistance"), d(totals.perKm == null ? null : totals.perKm / distanceValue(1, units.system), `${currency}/${unit}`, 3)], [t("distance"), d(distanceValue(totals.distanceKm, units.system), unit)],
        ...OWNERSHIP_COST_TYPES.filter((item) => item === capital || !["purchase", "depreciation"].includes(item)).map((item) => [t(`evCost_${item}`), d(totals.amounts[item], currency, 2)])]}/>
      <p>{totals.manualEnergy ? t("evManualEnergy") : `${t("pricedSessions")} ${totals.pricedCharges}/${totals.charges} (${currency})`}</p>
    </>}
    {!!ownership.ownershipCosts.length && <Table label={t("evCosts")} headings={[t("evCostType"), t("date"), t("evAmount"), t("remove")]}
      rows={ownership.ownershipCosts.slice().reverse().map((row) => [row.id, `${t(`evCost_${row.kind}`)}${row.note ? ` · ${row.note}` : ""}`, row.date, d(row.amount, row.currency, 2), <button type="button" className="secondary-button" onClick={() => remove("ownershipCosts", row.id)}>{t("remove")}</button>])}/>}
    <p>{t("evCostMethod")}</p>
  </div>;
}

export function BenchmarkPanel({ segments, locale, t, units }) {
  const [reference, setReference] = useState(null), [error, setError] = useState(false);
  const [pending, setPending] = useState(false);
  const comparison = useMemo(() => reference ? buildConsumptionCurve(segments, reference.filters) : [], [segments, reference]);
  const open = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPending(true); setError(false);
    try {
      if (file.size > 128_000) throw new Error("benchmark_size");
      const { bands, selection } = parseBenchmark(await file.text());
      setReference({ filename: file.name, bands, incomplete: selection.incomplete, filters: { context: selection.context, grade: selection.grade, minTemp: selection.minBatteryTempC, maxTemp: selection.maxBatteryTempC, verySteady: selection.verySteady } });
    } catch { setError(true); }
    finally { setPending(false); }
  };
  const d = display(locale), unit = consumptionUnit(units.system);
  const imperial = units.system === "imperial";
  return <div className="personal-charge-curve">
    <label>{t("evBenchmarkFile")} <input type="file" accept=".json,application/json" disabled={pending} onChange={open}/></label>
    {error && <p role="status">{t("evBenchmarkError")}</p>}
    {reference && <><div className="curve-export"><strong>{reference.filename}</strong><button type="button" className="secondary-button" onClick={() => { setReference(null); setError(false); }}>{t("remove")}</button></div>
      {reference.incomplete && <p role="status">{t("evBenchmarkPartial")}</p>}
      <Table label={t("evBenchmark")} headings={[`${t("speed")} (${speedUnit(units.system)})`, t(imperial ? "evOwnEfficiency" : "evOwnConsumption"), t(imperial ? "evReferenceEfficiency" : "evReferenceConsumption"), t(imperial ? "evEfficiencyDifference" : "evBenchmarkDifference"), t("confidence")]}
        rows={reference.bands.map((row) => {
          const own = comparison.find((item) => item.lower === row.lower);
          const { value, baseline, difference } = compareConsumptionBand(own, row, units.system);
          const change = changeIndicator(difference, drivingMetric(units.system), locale, t);
          const result = difference === 0 ? d(0, "%") : change?.text ?? "—";
          return [row.lower, `${d(speedValue(row.lower, units.system), "", 0)}–${d(speedValue(row.upper, units.system), "", 0)}`, d(value, unit), d(baseline, unit), result, `${own ? t(`confidence_${own.confidence}`) : "—"} / ${t(`confidence_${row.confidence}`)}`];
        })}/></>}
    <p>{t("evBenchmarkMethod")}</p>
  </div>;
}
