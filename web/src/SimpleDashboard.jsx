import React, { useEffect, useMemo, useState } from "react";
import { assessDataProtection } from "./data-protection.js";
import { detectPersonalAnomalies } from "./anomaly-detection.js";
import { comparedWithTypical, hasValue, inDateRange, medianValue, records } from "./dashboard-metrics.js";
import { buildJourneyGroupView } from "./journey-groups.js";
import { insightObservationId, readDismissed } from "./observation-dismissals.js";
import { ownershipMaps } from "./ownership-metadata.js";
import { nextReminderAt } from "./persistent-history.js";
import { chargingCosts, periodRows, simplePeriodModel } from "./simple-dashboard-model.js";
import { anomalyDescription, changeIndicator, drivingChange, drivingMetric, drivingObservation } from "./indicator-change.js";
import { displayChange, consumptionUnit, consumptionValue, distanceUnit, distanceValue, temperatureUnit, temperatureValue } from "./units.js";
import { vehicleProfileLabel } from "./vehicle-catalog.js";
import { Button, Disclosure, StatusNotice } from "./product-design/Primitives.jsx";
import { BatteryCapacityComparison } from "./product-design/VehicleBattery.jsx";
import "./simple-dashboard.css";

const latestFirst = (left, right) => String(right.startedAtUtc || right.date || "").localeCompare(String(left.startedAtUtc || left.date || ""));
const decimal = (value, locale, digits = 1) => new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value);
const measure = (value, unit, locale, digits) => hasValue(value) ? `${decimal(value, locale, digits)} ${unit}` : "—";
const dateLabel = (value, locale, withTime = false) => {
  const date = new Date(value?.length === 10 ? `${value}T12:00:00` : value || "");
  if (!Number.isFinite(date.getTime())) return "—";
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) }).format(date);
};
const interpolate = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
const currencyText = (amount, currency, locale) => currency
  ? new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount)
  : decimal(amount, locale, 2);

function Action({ children, onClick }) {
  return <Button variant="quiet" className="simple-action" onClick={onClick}>{children}<span aria-hidden="true"> →</span></Button>;
}

function Facts({ items }) {
  return <dl className="simple-facts">{items.map(([label, value, note]) =>
    <div key={label}><dt>{label}{note && <small>{note}</small>}</dt><dd>{value}</dd></div>)}</dl>;
}

function EmptyState({ children }) {
  return <StatusNotice className="simple-empty" role="status">{children}</StatusNotice>;
}

function Trend({ label, delta, metric, locale, t }) {
  const change = changeIndicator(delta, metric, locale, t);
  if (!change) return null;
  return <p className="simple-trend">{label} <strong data-impact={change.impact}>{change.value}</strong> {t("v3VsPrevious")}
    {change.note && ` · ${change.note}`}</p>;
}

function DataStatus({ data, drive, persistence, locale, t, onOpen }) {
  const status = useMemo(() => assessDataProtection(data, { drive, persistence }), [data, drive, persistence]);
  const reminder = persistence.reminderEnabled && nextReminderAt(persistence.lastImportAtUtc, persistence.reminderDays);
  const update = status.recoverableDays == null ? "v3FreshUnknown" :
    status.recoverableDays <= 7 ? "v3ImportSoon" : "v3RecentData";
  const backup = drive.hasBackup && status.backupCurrent ? "protectedByDrive" :
    persistence.hasSavedHistory ? "protectedOnDevice" : drive.hasBackup ? "v3BackupOlder" : "v3BackupMissing";
  return <section className="simple-card simple-status">
    <h2>{t("v3HistoryStatus")}</h2>
    <Facts items={[
      [t("v3LatestData"), dateLabel(status.coverage.endUtc, locale), t(update)],
      [t("v3Backup"), t(backup)],
      ...(reminder ? [[t("nextImportReminder"), dateLabel(reminder, locale)]] : []),
    ]}/>
    {(status.importGaps.length > 0 || status.odometerGaps.length > 0) && <p>{t("v3CoverageGaps")}</p>}
    {onOpen && <Action onClick={onOpen}>{t("v3ManageHistory")}</Action>}
  </section>;
}

function Overview({ story, model, data, costs, locale, t, units, drive, persistence, openPage, openRecord, openAdvanced, renderDistance, renderVehicle }) {
  const system = units.system;
  const totals = [...costs.totals].map(([currency, value]) => currencyText(value, currency, locale));
  const costNote = costs.priced < model.charges.length
    ? interpolate(t("v3PricedCount"), { count: costs.priced, total: model.charges.length }) + (locale==="pt-PT"?" · Tarifas em O meu carro":" · Tariffs in My Car") : null;
  const observations = useMemo(() => detectPersonalAnomalies(data).anomalies, [data.daily, data.charges, data.battery]);
  const dismissed = readDismissed("insights");
  const observation = observations.find((row) => inDateRange(row.date, model.range) && !dismissed.has(insightObservationId(row)));
  const anomaly = observation && anomalyDescription(observation, system, t);
  const delta = drivingChange(model.consumption, model.previousConsumption, system);
  const reading = drivingObservation(delta, system, locale, t) ?? t("productHistoryOverview");
  const distanceChange = displayChange(model.daily.some(row => hasValue(row.distanceKm)) ? model.distance : null, model.previousDistance);
  const recentJourneys = useMemo(() => {
    const groups = buildJourneyGroupView(data);
    const base = records(data.journeys).filter((row) => !records(row.tripIds).some((id) => groups.membership.has(id)));
    return periodRows([...base, ...groups.groups], model.range).sort(latestFirst).slice(0, 3);
  }, [data.journeys, data.trips, data.charges, data.journeyGroups, model.range]);
  const recent = [...recentJourneys.map((row) => ({ row, section: "journeys", id: row.journeyId })),
    ...model.charges.slice().sort(latestFirst).slice(0, 3).map((row) => ({ row, section: "charging", id: row.chargeId }))]
    .sort((left, right) => latestFirst(left.row, right.row)).slice(0, 4);
  const metricValue = (value) => <span className="simple-metric-value" key={value}>{value}</span>;
  return <>
    <section className="simple-observation">
      <p>{t("productPeriodReading")}</p>
      <h2>{reading}</h2>
      {delta == null ? <p>{t("productNoComparison")}</p> :
        <Trend label={t(system === "imperial" ? "drivingEfficiency" : "averageConsumption")}
          delta={delta} metric={drivingMetric(system)} locale={locale} t={t}/>}
      <Action onClick={() => openPage("journeys")}>{t("v3SeeJourneys")}</Action>
    </section>
    <section className="simple-period-summary">
      <h2>{t("productPeriodSummary")}</h2>
      <dl className="simple-summary-metrics">
        <div><dt>{t("distance")}</dt><dd className="simple-big">{metricValue(measure(model.daily.some(row => hasValue(row.distanceKm)) ? distanceValue(model.distance, system) : null, distanceUnit(system), locale))}</dd>
          <dd><Trend label={t("distance")} delta={distanceChange} metric="distance" locale={locale} t={t}/></dd></div>
        <div><dt>{t(system === "imperial" ? "drivingEfficiency" : "averageConsumption")}</dt><dd>{metricValue(measure(model.consumption == null ? null : consumptionValue(model.consumption, system), consumptionUnit(system), locale))}</dd></div>
        <div><dt>{t("chargedEnergy")}</dt><dd>{metricValue(measure(model.chargedEnergy, "kWh", locale))}</dd></div>
        <div><dt>{t("estimatedChargingCost")}</dt><dd>{metricValue(totals.length ? totals.join(" / ") : "—")}</dd>{costNote && <dd className="pd-context">{costNote}</dd>}</div>
        <div><dt>{t("v3Range")}</dt><dd>{metricValue(measure(model.estimatedRange == null ? null : distanceValue(model.estimatedRange, system), distanceUnit(system), locale))}</dd><dd className="pd-context">{t("v3FullCharge")}</dd></div>
      </dl>
    </section>
    {story}
    <div className="simple-insight-grid">
      <div className="simple-context-stack">
        {renderDistance(model.daily)}
        <DataStatus {...{ data, drive, persistence, locale, t }} onOpen={() => openPage("myCar")}/>
      </div>
      <div className="simple-context-stack">
      {renderVehicle?.()}
      <section className="simple-card">
        <h2>{t("v3WorthKnowing")}</h2>
        {model.parkedEnergy != null
          ? <p>{interpolate(t("v3ParkedEnergy"), { energy: measure(model.parkedEnergy, "kWh", locale) })}</p>
          : <p>{t("v3NoParkedData")}</p>}
        <p>{model.health.sampleCount
          ? interpolate(t("v3BatteryEvidence"), { count: model.health.sampleCount })
          : t("v3NoBatteryEstimate")}</p>
        {anomaly && <p><strong>{anomaly.label}</strong> · {anomaly.direction}</p>}
        <div className="simple-actions"><Action onClick={() => openPage("battery")}>{t("nav_battery")}</Action>
          <Action onClick={() => openAdvanced("insights")}>{t("nav_insights")}</Action></div>
      </section>
      </div>
    </div>
    {recent.length > 0 && <section className="simple-card simple-recent">
      <h2>{t("cockpitRecentActivity")}</h2>
      <ul>{recent.map(({ row, section, id }) => <li key={id}><button type="button" onClick={() => openRecord(section, id)}>
        <span><strong>{row.name || t(section === "journeys" ? "journey" : "chargingSession")}</strong><small>{dateLabel(row.startedAtUtc, locale, true)}</small></span>
        <b>{section === "journeys" ? measure(distanceValue(row.distanceKm, system), distanceUnit(system), locale) : measure(row.batteryEnergyKwh, "kWh", locale)}</b>
      </button></li>)}</ul>
    </section>}
  </>;
}

function HistoryList({ rows, idKey, selected, onSelect, title, empty, renderRow, t }) {
  const [limit, setLimit] = useState(20);
  const selectedIndex = rows.indexOf(selected);
  const visible = rows.slice(0, limit);
  if (selectedIndex >= limit) visible.push(selected);
  return <section className="simple-card simple-history">
    <h2>{title} <small>{rows.length}</small></h2>
    {rows.length ? <>
      <ul>{visible.map((row) => <li key={row[idKey]}><button type="button"
        aria-current={row === selected ? "true" : undefined} onClick={event => {
          onSelect(row[idKey]);
          if (matchMedia("(max-width: 760px)").matches) {
            const grid=event.currentTarget.closest(".simple-record-grid");
            requestAnimationFrame(()=>grid?.querySelector(".simple-record")?.focus());
          }
        }}>
        {renderRow(row)}
      </button></li>)}</ul>
      {visible.length < rows.length && <Action onClick={() => setLimit((value) => value + 20)}>{t("v3ShowMore")}</Action>}
    </> : <EmptyState>{empty}</EmptyState>}
  </section>;
}

function SelectFilter({ label, value, onChange, options }) {
  return <label className="simple-filter">{label}
    <select value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
  </label>;
}

function Journeys({ model, data, ownership, costs, locale, t, units, state, openAdvanced, renderJourney, onRequestRecordDetails }) {
  const { selectedJourneyId, setSelectedJourneyId, journeyFilter, setJourneyFilter, journeyQuery } = state;
  const [mapId, setMapId] = useState(null);
  const all = useMemo(() => {
    const groups = buildJourneyGroupView(data);
    return [...groups.groups, ...records(data.journeys).filter((row) =>
      !records(row.tripIds).some((id) => groups.membership.has(id)))].sort(latestFirst);
  }, [data.journeys, data.trips, data.charges, data.journeyGroups]);
  const rows = periodRows(all, model.range).filter((row) => {
    const tag = ownership.journeys.get(row.journeyId);
    const matches = journeyFilter === "all" || (journeyFilter === "unlabelled" ? !tag : tag?.kind === journeyFilter);
    return matches && `${row.name || ""} ${row.date} ${row.distanceKm} ${tag?.kind || ""} ${tag?.label || ""}`.toLowerCase().includes(journeyQuery.toLowerCase());
  });
  const selected = rows.find((row) => row.journeyId === selectedJourneyId) ?? rows[0];
  const showMap = selected?.gps && selected.journeyId === mapId;
  const mapReady = records(selected?.gps?.segments).some((segment) => records(segment).length > 1);
  useEffect(() => {
    if (!selected) return;
    const source = selected.isManualGroup ? selected.sourceJourneys : [selected];
    const journeyIds = source.filter((row) => !row.detailLoaded).map((row) => row.journeyId);
    if (journeyIds.length) onRequestRecordDetails?.({ journeyIds });
  }, [onRequestRecordDetails, selected]);
  const tag = ownership.journeys.get(selected?.journeyId);
  const tagText = (tag) => tag && (tag.kind === "custom" && tag.label ? tag.label : t(`journeyKind_${tag.kind}`));
  const system = units.system;
  const distance = (row) => measure(hasValue(row.distanceKm) ? distanceValue(row.distanceKm, system) : null, distanceUnit(system), locale);
  const consumption = (value) => measure(hasValue(value) ? consumptionValue(value, system) : null, consumptionUnit(system), locale);
  const typical = comparedWithTypical(selected, all, "consumptionKwh100", "journeyId");
  const rate = costs.unitRate;
  const journeyCost = selected && rate && selected.netEnergyKwh >= 0 && hasValue(selected.netEnergyKwh)
    ? currencyText(selected.netEnergyKwh * rate.amount, rate.currency, locale) : null;
  return <>
    <div className="simple-filters"><SelectFilter label={t("journeyClassification")} value={journeyFilter} onChange={setJourneyFilter}
      options={["all", "unlabelled", "personal", "business", "commute", "custom"].map((key) => [key, t(key === "all" ? "allData" : key === "unlabelled" ? key : `journeyKind_${key}`)])}/>
      <label className="simple-filter">{t("searchJourneys")}<input type="search" value={journeyQuery}
        onChange={(event) => state.setJourneyQuery(event.target.value)}/></label>
    </div>
    <div className="simple-record-grid">
      <HistoryList {...{ rows, selected, t }} idKey="journeyId" title={t("journeyList")} empty={t("v3NoJourneys")}
        onSelect={setSelectedJourneyId} renderRow={(row) => <>
          <span><strong>{row.name || dateLabel(row.startedAtUtc, locale, true)}</strong>
            <small>{[tagText(ownership.journeys.get(row.journeyId)), row.gps && t("v3HasMap")].filter(Boolean).join(" · ")}</small></span>
          <b>{distance(row)}</b>
        </>}/>
      {selected && <section tabIndex={-1} className="simple-card simple-record">
        <button className="motion-back" onClick={e=>e.currentTarget.closest(".simple-record-grid").querySelector("button[aria-current]")?.focus()}>↑ {locale==="pt-PT"?"Voltar à lista":"Back to list"}</button>
        <h2>{selected.name || t("journey")}</h2><p>{dateLabel(selected.startedAtUtc, locale, true)}{tagText(tag) ? ` · ${tagText(tag)}` : ""}</p>
        {(tag?.origin || tag?.destination) && <p>{[tag.origin, tag.destination].filter(Boolean).join(" → ")}</p>}
        <Facts items={[
          [t("distance"), distance(selected)],
          [t("duration"), measure(selected.durationMinutes, t("minuteShort"), locale, 0)],
          [t(system === "imperial" ? "drivingEfficiency" : "averageConsumption"), consumption(selected.consumptionKwh100)],
          [t("v3EnergyUsed"), measure(selected.energyUsedKwh ?? selected.netEnergyKwh, "kWh", locale)],
          ...(journeyCost ? [[t("v3JourneyCost"), journeyCost, t("v3JourneyCostHelp")]] : []),
        ]}/>
        {typical && <p className="simple-trend">{interpolate(t(system === "imperial" ? "typicalJourneyEfficiency" : "v3TypicalJourney"), { value: consumption(typical.value), count: typical.count })}</p>}
        <div className="simple-actions">
          {selected.gps && <button type="button" className="simple-action" aria-expanded={Boolean(showMap)} aria-controls="simple-journey-map"
            onClick={() => setMapId(showMap ? null : selected.journeyId)}>{t(showMap ? "v3HideMap" : "v3ShowMap")}</button>}
          <Action onClick={() => openAdvanced("journeys", selected.journeyId)}>{t("v3AdvancedDetails")}</Action>
        </div>
        <div id="simple-journey-map">
          {showMap && !mapReady && <EmptyState>{t("v3LoadingMap")}</EmptyState>}
          {renderJourney(selected, Boolean(showMap && mapReady))}
        </div>
      </section>}
    </div>
  </>;
}

function Charging({ model, data, ownership, costs, locale, t, state, openAdvanced, onRequestRecordDetails, renderCharge }) {
  const { chargeFilter, setChargeFilter, chargeCategory, setChargeCategory, selectedChargeId, setSelectedChargeId } = state;
  const rows = useMemo(() => model.charges.filter((row) => {
    const category = ownership.charges.get(row.chargeId)?.category;
    return (chargeFilter === "all" || row.chargeType === chargeFilter) &&
      (chargeCategory === "all" || (chargeCategory === "unlabelled" ? !category : category === chargeCategory));
  }).sort(latestFirst), [model.charges, ownership, chargeFilter, chargeCategory]);
  const selected = rows.find((row) => row.chargeId === selectedChargeId) ?? rows[0];
  useEffect(() => {
    if (selected?.detailLoaded === false && !selected.detailLoadFailed) onRequestRecordDetails?.({ chargeIds: [selected.chargeId] });
  }, [onRequestRecordDetails, selected]);
  const typical = selected && ["AC", "DC"].includes(selected.chargeType)
    ? comparedWithTypical(selected, data.charges, "durationMinutes", "chargeId", "chargeType") : null;
  const cost = costs.costs.get(selected?.chargeId);
  const costLabel = cost?.amount === 0 ? t("freeCharge") : cost?.currency ? currencyText(cost.amount, cost.currency, locale) : (locale==="pt-PT"?"— · Tarifas em O meu carro":"— · Tariffs in My Car");
  return <>
    <div className="simple-filters">
      <SelectFilter label={t("chargeType")} value={chargeFilter} onChange={setChargeFilter} options={[
        ["all", t("allData")], ["AC", t("v3ChargeAC")], ["DC", t("v3ChargeDC")],
      ]}/>
      <SelectFilter label={t("chargeLocation")} value={chargeCategory} onChange={setChargeCategory}
        options={["all", "unlabelled", "home", "work", "public", "custom"].map((key) =>
          [key, t(key === "all" ? "allLocations" : key === "unlabelled" ? key : `chargeCategory_${key}`)])}/>
    </div>
    <div className="simple-record-grid">
      <HistoryList {...{ rows, selected, t }} idKey="chargeId" title={t("chargingHistory")} empty={t("v3NoCharges")}
        onSelect={setSelectedChargeId} renderRow={(row) => <>
          <span><strong>{dateLabel(row.startedAtUtc, locale, true)}</strong><small className={`charge-type-badge type-${String(row.chargeType || "unknown").toLowerCase()}`}>{row.chargeType || t("dataUnavailable")}</small></span>
          <b>{measure(row.batteryEnergyKwh, "kWh", locale)}</b>
        </>}/>
      {selected && <section tabIndex={-1} className="simple-card simple-record">
        <button className="motion-back" onClick={e=>e.currentTarget.closest(".simple-record-grid").querySelector("button[aria-current]")?.focus()}>↑ {locale==="pt-PT"?"Voltar à lista":"Back to list"}</button>
        <h2>{t("v3ChargeQuestion")}</h2><p>{dateLabel(selected.startedAtUtc, locale, true)}</p>
        <Facts items={[
          [t("chargedEnergy"), measure(selected.batteryEnergyKwh, "kWh", locale)],
          [t("duration"), measure(selected.durationMinutes, t("minuteShort"), locale, 0)],
          [t("v3AveragePower"), measure(selected.avgPowerKw, "kW", locale)],
          [t("maximumPower"), measure(selected.maxPowerKw, "kW", locale)],
          [t("v3StaysInBattery"), measure(selected.efficiencyPct, "%", locale)],
          [t("v3EstimatedCost"), costLabel],
          [t("batterySoc"), hasValue(selected.socStartPct) && hasValue(selected.socEndPct)
            ? `${decimal(selected.socStartPct, locale, 0)}% → ${decimal(selected.socEndPct, locale, 0)}%` : "—"],
        ]}/>
        {typical && <p className="simple-trend">{interpolate(t("v3TypicalCharge"), { value: measure(typical.value, t("minuteShort"), locale, 0), count: typical.count })}</p>}
        {renderCharge(selected)}
        <Action onClick={() => openAdvanced("charging", selected.chargeId)}>{t("v3AdvancedDetails")}</Action>
        <Action onClick={() => openAdvanced("charging", selected.chargeId, "lab")}>{t("chargingLab")}</Action>
        <Action onClick={() => openAdvanced("charging", selected.chargeId, "curve")}>{t("personalCurveTitle")}</Action>
      </section>}
    </div>
  </>;
}

function Battery({ data, model, locale, t, units, openAdvanced, onConfigureVehicle, renderBatteryReport, renderCapacityHistory }) {
  const { health, battery, temperatureSessions } = model;
  const system = units.system;
  const temperatures = temperatureSessions.map((row) => Number(row.batteryTempMaxC));
  const low = medianValue(temperatureSessions.filter((row) => row.batteryTempMaxC < 25).map((row) => row.efficiencyPct));
  const high = medianValue(temperatureSessions.filter((row) => row.batteryTempMaxC >= 25).map((row) => row.efficiencyPct));
  const range = hasValue(model.estimatedRange) ? distanceValue(model.estimatedRange, system) : null;
  return <>
    <div className="simple-lead-grid">
      <section className="simple-card simple-lead">
        <h2>{t("v3RangeQuestion")}</h2>
        <strong className="simple-big">{measure(range, distanceUnit(system), locale)}</strong>
        <p>{range == null ? t("v3NoRange") : t("v3RangeBasis")}</p>
      </section>
      <section className="simple-card">
        <h2>{t("v3CapacityQuestion")}</h2>
        <Facts items={[
          [t("estimatedCapacity"), measure(health.capacityMedianKwh, "kWh", locale)],
          [t("confidence"), t(`batteryConfidence_${health.level}`), interpolate(t("v3BatteryEvidence"), { count: health.sampleCount })],
          [t("v3StaysInBattery"), measure(model.efficiency, "%", locale)],
        ]}/>
      </section>
    </div>
    <BatteryCapacityComparison vehicleProfile={data.ownership?.vehicleProfile} assessment={health} {...{ locale, t }} onConfigure={onConfigureVehicle}/>
    <section className="simple-card simple-parked">
      <h2>{t("v3ParkedQuestion")}</h2>
      {model.parkedLossPerDay !== null
        ? <p>{interpolate(t("v3ParkedTypical"), { loss: measure(model.parkedLossPerDay, "%", locale, 2), count: model.parkedSamples })}</p>
        : <p>{t("v3ParkedInsufficient")}</p>}
      {model.parkedEnergy !== null && <p>{interpolate(t("v3ParkedEnergy"), { energy: measure(model.parkedEnergy, "kWh", locale) })}</p>}
    </section>
    <section className="simple-card">
      <h2>{t("v3BatteryChange")}</h2>
      {health.sampleCount > 1 && hasValue(health.relativeChangePct)
        ? <p>{interpolate(t("v3CapacityChange"), { value: measure(health.relativeChangePct, "%", locale), days: health.spanDays })}</p>
        : <p>{t("v3NoBatteryTrend")}</p>}
      {health.sampleCount > 1 && renderCapacityHistory(battery)}
      {temperatures.length > 0 && <>
        <h3>{t("v3Temperature")}</h3>
        <p>{interpolate(t("v3TemperatureRange"), { min: measure(temperatureValue(temperatures.reduce((a, b) => Math.min(a, b)), system), temperatureUnit(system), locale),
          max: measure(temperatureValue(temperatures.reduce((a, b) => Math.max(a, b)), system), temperatureUnit(system), locale) })}</p>
        {low != null && high != null && <Facts items={[
          [interpolate(t("v3BelowTemp"), { temp: measure(temperatureValue(25, system), temperatureUnit(system), locale) }), measure(low, "%", locale)],
          [interpolate(t("v3AboveTemp"), { temp: measure(temperatureValue(25, system), temperatureUnit(system), locale) }), measure(high, "%", locale)],
        ]}/>}
      </>}
      <div className="simple-actions">{renderBatteryReport(battery, health)}<Action onClick={() => openAdvanced("battery")}>{t("v3AdvancedDetails")}</Action><Action onClick={() => openAdvanced("battery", null, "range")}>{t("rangeSimulator")}</Action></div>
    </section>
  </>;
}

function MyCar({ showQuality, data, locale, t, drive, persistence, openAdvanced, openSettings, onConfigureVehicle, tools, renderVehicle }) {
  const profile = vehicleProfileLabel(data.ownership?.vehicleProfile);
  return <>
    <div className="simple-lead-grid">
      <section className="simple-card simple-lead">
        {renderVehicle?.()}
        <h2>{t("productVehicleConfiguration")}</h2>
        {!profile && <p>{t("v3ChooseVehicle")}</p>}
        <div className="simple-actions">
          <Action onClick={onConfigureVehicle}>{t("productChangeVehicle")}</Action>
          <Action onClick={openSettings}>{t("settings")}</Action>
        </div>
      </section>
      <DataStatus {...{ data, drive, persistence, locale, t }}/>
      <Action onClick={showQuality}>{locale==="pt-PT"?"Qualidade dos dados":"Data quality center"}</Action>
    </div>
    <Disclosure className="simple-card simple-fold" label={t("v3ImportAndBackup")} open>{tools.data}
      <Action onClick={() => openAdvanced("data")}>{t("v3FullDataTools")}</Action>
    </Disclosure>
    <Disclosure className="simple-card simple-fold" label={t("reminders")}>{tools.reminders}</Disclosure>
    <Disclosure className="simple-card simple-fold" label={t("tariffProfiles")}>{tools.tariffs}</Disclosure>
    <section className="simple-card">
      <h2>{t("v3Explore")}</h2>
      <div className="simple-actions">{["highlights", "replay", "report", "mycharts"].map((page) =>
        <Action key={page} onClick={(event) => openAdvanced(page, null, null, event.currentTarget)}>{t(`nav_${page}`)}</Action>)}</div>
    </section>
  </>;
}

export default function SimpleDashboard(props) {
  const { section, data, period, maxDate, customRange } = props;
  const model = useMemo(() => simplePeriodModel(data, period, maxDate, customRange),
    [data.daily, data.charges, data.battery, period, maxDate, customRange]);
  const ownership = useMemo(() => ownershipMaps(data.ownership), [data.ownership]);
  const costs = useMemo(() => chargingCosts(model.charges, ownership), [model.charges, ownership]);
  const Page = { overview: Overview, journeys: Journeys, charging: Charging, battery: Battery, myCar: MyCar }[section] || Overview;
  return <div className="simple-experience"><Page {...props} {...{ model, ownership, costs }}/></div>;
}
