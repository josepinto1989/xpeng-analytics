import { getPeriod, vehicle, tripTrace, chargeCurves } from "./demo-data.js";
import { estimateCharging } from "../web/src/charging-calculator.js";
import { consumptionUnit, consumptionValue, distanceUnit, distanceValue, speedUnit, speedValue, temperatureUnit, temperatureValue } from "../web/src/units.js";

const copy = {
  overview: ["Visão geral", "Overview"], journeys: ["Viagens", "Journeys"], charging: ["Carregamentos", "Charging"], battery: ["Bateria", "Battery"],
  owner: ["O meu XPENG", "My XPENG"], workspace: ["Análise do veículo", "Vehicle analysis"], period: ["Resumo do período", "Period summary"],
  distance: ["Distância", "Distance"], consumption: ["Consumo médio", "Average consumption"], energy: ["Energia em viagem", "Driving energy"], costs: ["Custo de carga", "Charging cost"],
  range: ["Autonomia estimada", "Estimated range"], soc: ["Bateria hoje", "Battery today"], capacity: ["Capacidade útil estimada", "Estimated usable capacity"],
  trend: ["Consumo ao longo do período", "Consumption over time"], activity: ["Distância ao longo do período", "Distance over time"], reading: ["Leitura do período", "Period observation"],
  coverage: ["Cobertura dos dados", "Data coverage"], observed: ["dias com registos", "days with records"], drives: ["viagens", "journeys"], charges: ["sessões", "sessions"],
  before: ["Comparação com o período anterior", "Comparison with the previous period"], recorded: ["Consumo líquido observado", "Observed net consumption"],
  recent: ["Atividade recente", "Recent activity"], allTrips: ["Histórico de viagens", "Journey history"], tripDetail: ["Resumo da viagem", "Journey summary"],
  openTrips: ["Ver viagens", "View journeys"], openCharge: ["Ver carregamentos", "View charging"], openBattery: ["Ver bateria", "View battery"],
  route: ["Percurso", "Route"], gps: ["Percurso registado", "Route recorded"], noGps: ["Sem percurso GPS", "GPS route unavailable"],
  syntheticMap: ["Percurso sintético · mapa esquemático", "Synthetic route · schematic map"], departure: ["Partida", "Start"], arrival: ["Chegada", "Finish"],
  minutes: ["Duração", "Duration"], power: ["Potência", "Power"], speed: ["Velocidade", "Speed"], maxSpeed: ["Velocidade máxima", "Peak speed"],
  maxPower: ["Potência máxima", "Peak power"], regeneration: ["Energia regenerada", "Regenerated energy"], temperature: ["Temperatura da bateria", "Battery temperature"],
  journeyTimeline: ["Velocidade e potência", "Speed and power"], details: ["Detalhes", "Details"], telemetry: ["Telemetria", "Telemetry"],
  sessionHistory: ["Histórico de carregamentos", "Charging history"], session: ["Sessão", "Session"], sessionSummary: ["Sessão selecionada", "Selected session"],
  filter: ["Tipo de carga", "Charge type"], all: ["Todos", "All"], added: ["Energia na bateria", "Battery energy"], grid: ["Energia da rede", "Grid energy"],
  efficiency: ["Eficiência", "Efficiency"], curve: ["Curva pessoal", "Personal curve"], chargeProfile: ["Potência e bateria", "Power and battery"],
  simulate: ["Simulador de carga", "Charging simulator"], compare: ["Comparar sessões", "Compare sessions"], compareWith: ["Comparar com", "Compare with"],
  startSoc: ["Bateria inicial", "Starting charge"], endSoc: ["Bateria final", "Target charge"], station: ["Limite do posto", "Station limit"], price: ["Preço por kWh", "Price per kWh"],
  hypothetical: ["Estimativa", "Estimate"], duration: ["Tempo estimado", "Estimated time"], lost: ["Perdas", "Losses"], invalid: ["Introduz um intervalo de carga válido.", "Enter a valid charging interval."],
  partial: ["Tempo parcial calculado apenas para as faixas observadas.", "Partial time calculated for the observed charge bands."],
  noTime: ["A curva não cobre este intervalo.", "The curve does not cover this interval."],
  method: ["Método", "Method"], fixed: ["Potência fixa", "Fixed power"], timeline: ["Hora da viagem", "Journey time"],
  simHelp: ["Usa a curva pessoal com um limite de potência ou simula a potência fixa que queres fornecer.", "Cap the personal curve at the charger limit, or estimate using the fixed power you can supply."],
  curveHelp: ["Mediana de potência por faixa de bateria. A última faixa observada termina a 88%.", "Median power by battery band. The last observed band ends at 88%."],
  capacityHistory: ["Histórico da capacidade", "Capacity history"], thermal: ["Exposição térmica", "Thermal exposure"], cycles: ["Ciclos equivalentes", "Equivalent cycles"],
  confidence: ["Confiança da estimativa", "Estimate confidence"], usually: ["Consumo recente", "Recent consumption"], observations: ["Cargas elegíveis", "Eligible charges"],
  evidence: ["Evidência", "Evidence"], exposure: ["Condições observadas", "Observed conditions"], above90: ["Acima de 90%", "Above 90%"], below10: ["Abaixo de 10%", "Below 10%"],
  hot: ["≥ 40 °C", "≥ 40 °C"], cold: ["≤ 0 °C", "≤ 0 °C"], exposureBasis: ["Horas com leituras", "Hours with readings"], rangeSimulation: ["Simular autonomia", "Simulate range"],
  rangeReserve: ["Reserva à chegada", "Arrival reserve"], chargingStop: ["Sessão de carga", "Charging session"], date: ["Data", "Date"], metric: ["Indicador", "Metric"],
  noData: ["Sem registos para este filtro.", "No records for this filter."], high: ["Alta", "High"], medium: ["Moderada", "Medium"], low: ["Baixa", "Low"],
  chartData: ["Valores do gráfico", "Chart values"], chartCursor: ["Posição no gráfico", "Position in the chart"], displayReserve: ["Energia até à reserva", "Energy above reserve"],
};

const escape = (text) => String(text ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const translator = (state) => (key) => copy[key]?.[String(state.lang).startsWith("en") ? 1 : 0] ?? key;
const locale = (state) => String(state.lang).startsWith("en") ? "en-GB" : "pt-PT";
const local = (state, pt, en) => locale(state) === "en-GB" ? en : pt;
const units = (state) => state.units?.system ?? state.units ?? state.system ?? "metric";
const number = (state, value, digits = 1) => Number.isFinite(value) ? new Intl.NumberFormat(locale(state), { maximumFractionDigits: digits }).format(value) : "—";
const money = (state, value) => Number.isFinite(value) ? new Intl.NumberFormat(locale(state), { style: "currency", currency: "EUR" }).format(value) : "—";
const dateLabel = (state, date) => new Intl.DateTimeFormat(locale(state), { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
const distance = (state, value) => `${number(state, distanceValue(value, units(state)))} ${distanceUnit(units(state))}`;
const consumption = (state, value) => `${number(state, consumptionValue(value, units(state)))} ${consumptionUnit(units(state))}`;
const temperature = (state, value) => `${number(state, temperatureValue(value, units(state)), 0)} ${temperatureUnit(units(state))}`;
const tripName = (state, trip) => `${trip.place[locale(state) === "en-GB" ? 2 : 0]} → ${trip.place[locale(state) === "en-GB" ? 3 : 1]}`;
const data = (value) => escape(JSON.stringify(value));

export const createViewState = () => ({ page: "overview", period: 30, direction: "b", mode: "simple", lang: "pt", tripId: null,
  chargeId: null, chargeType: "all", tripTab: "overview", chargeTab: "overview", batteryTab: "overview", compareId: null,
  chargeSimulation: { type: "DC", mode: "history", start: "20", target: "80", limit: "150", price: "0.42" }, rangeSimulation: { start: "80", reserve: "10" } });

const panel = (title, body, className = "", surface = "", hint = "") => `<section class="module ${className}"${surface ? ` data-surface="${surface}"` : ""}><header class="module-head"><h2>${escape(title)}</h2>${hint ? `<p>${escape(hint)}</p>` : ""}</header>${body}</section>`;
const fact = (label, value, detail = "") => `<div class="fact"><dt>${escape(label)}</dt><dd>${escape(value)}</dd>${detail ? `<dd class="fact-note">${escape(detail)}</dd>` : ""}</div>`;
const facts = (values) => `<dl class="facts">${values.map((entry) => fact(...entry)).join("")}</dl>`;
const note = (text) => `<p class="note">${escape(text)}</p>`;

function chart({ id, caption, labels, series, kind = "line", compact = false }) {
  return `<figure class="viz ${compact ? "viz-compact" : ""}" data-chart="${data({ labels, series, kind })}">
    <figcaption class="viz-caption" id="${id}-caption">${escape(caption)}</figcaption>
    ${series.length > 1 ? `<ul class="chart-key" aria-hidden="true">${series.map(({ name, unit }) => `<li>${escape(name)} (${escape(unit)})</li>`).join("")}</ul>` : ""}
    <canvas class="viz-canvas" width="720" height="230" aria-hidden="true"></canvas>
    <div class="viz-controls"><input class="viz-range" aria-labelledby="${id}-caption" type="range" min="0" max="${Math.max(0, labels.length - 1)}" value="${Math.max(0, labels.length - 1)}" step="1"/><output class="viz-meta" aria-live="off"></output></div>
  </figure>`;
}

function table(headings, rows) {
  return `<div class="table-wrap" tabindex="0"><table><thead><tr>${headings.map((label) => `<th scope="col">${escape(label)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell, index) => index ? `<td>${escape(cell)}</td>` : `<th scope="row">${escape(cell)}</th>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

function tabStrip(state, key, active, choices) {
  return `<nav class="tabstrip" aria-label="${escape(translator(state)("details"))}">${choices.map(([value, name]) => `<button type="button" class="${active === value ? "is-selected" : ""}" aria-pressed="${active === value}" data-depth-toggle="${key}" data-value="${value}">${escape(name)}</button>`).join("")}</nav>`;
}

function pageHead(state, mark, title, lead) {
  return `<header class="page-head">${mark ? `<p class="page-kicker">${escape(mark)}</p>` : ""}<h1>${escape(title)}</h1>${lead ? `<p class="lead">${escape(lead)}</p>` : ""}</header>`;
}

function overview(state, p, t) {
  const dateRange = `${dateLabel(state, p.start)} – ${dateLabel(state, p.end)} 2026`;
  const summaryMetrics = [
    [t("distance"), distance(state, p.distanceKm), `${p.driving.length} ${t("drives")}`], [t("consumption"), consumption(state, p.consumption), t("recorded")],
    [t("energy"), `${number(state, p.energyKwh)} kWh`, ""], [t("costs"), money(state, p.costs), `${p.charging.length} ${t("charges")}`],
    [t("range"), distance(state, p.estimatedKm), "100% → 0%"],
  ];
  const summary = `<section class="summary-block" data-surface="summary"><header class="module-head"><h2>${t("period")}</h2><p>${dateRange}</p></header><dl class="kpis">${summaryMetrics.map(([label, value, detail]) => `<div class="kpi"><dt>${escape(label)}</dt><dd>${escape(value)}</dd>${detail ? `<dd class="kpi-note">${escape(detail)}</dd>` : ""}</div>`).join("")}</dl></section>`;
  const change = p.consumptionChangePct;
  const absolute = number(state, Math.abs(change));
  const status = change === null ? local(state, "O histórico anterior ainda não é comparável.", "There is not enough earlier history to compare.") : Math.abs(change) < 2 ? local(state, "O consumo manteve-se estável.", "Consumption held steady.") : change < 0 ? local(state, `O consumo baixou ${absolute}%.`, `Consumption fell ${absolute}%.`) : local(state, `O consumo subiu ${absolute}%.`, `Consumption rose ${absolute}%.`);
  const comparison = change === null ? dateRange : `${t("before")} · ${change > 0 ? "+" : change < 0 ? "−" : ""}${absolute}%`;
  const vehicleHero = `<section class="vehicle-hero" data-surface="vehicle">${state.direction === "a" ? '<img class="vehicle-image" src="../web/public/assets/replay/generic-suv-body.png" width="1792" height="896" alt="">' : ""}<div class="vehicle-name"><span>${escape(vehicle.variant)}</span><strong>${vehicle.model}</strong></div><dl class="hero-readings">${fact(t("soc"), `${vehicle.socPct}%`)}${fact(t("range"), distance(state, p.estimatedKm * vehicle.socPct / 100), `${vehicle.socPct}% → 0%`)}</dl><button type="button" data-page="battery">${t("openBattery")} <span aria-hidden="true">↗</span></button></section>`;
  const insight = `<section class="observation" data-surface="insight"><div class="observation-label">${t("reading")}</div><h2>${escape(status)}</h2><p>${escape(comparison)}</p><button type="button" data-page="journeys">${t("openTrips")} <span aria-hidden="true">→</span></button></section>`;
  const trend = panel(t("trend"), chart({ id: "overview-trend", caption: t("recorded"), labels: p.trend.map((row) => dateLabel(state, row.date)), series: [{ name: consumptionUnit(units(state)), values: p.trend.map((row) => row.consumption === null ? null : consumptionValue(row.consumption, units(state))), unit: consumptionUnit(units(state)) }] }), "period-trend", "trend");
  const analysis = state.mode === "advanced" ? panel(t("activity"), chart({
    id: "overview-distance", caption: t("distance"), labels: p.trend.map((row) => dateLabel(state, row.date)),
    series: [{ name: t("distance"), unit: distanceUnit(units(state)), values: p.trend.map((row) => distanceValue(row.km, units(state))) }], kind: "bar",
  }) + facts([[t("regeneration"), `${number(state, p.regenKwh)} kWh`], [t("grid"), `${number(state, p.wallEnergyKwh)} kWh`], [t("efficiency"), `${number(state, p.efficiency)}%`]]), "period-analysis") : "";
  const quality = panel(t("coverage"), `<p><strong>${p.activeDays} / ${p.days}</strong> ${t("observed")}</p>${note(dateRange)}`, "coverage", "quality");
  const recent = panel(t("recent"), `<ul class="recent-list">${p.driving.slice(0, 3).map((trip) => `<li><button type="button" data-view-action="open-trip" data-id="${trip.id}"><span>${escape(tripName(state, trip))}<small>${dateLabel(state, trip.date)} · ${trip.startTime}</small></span><strong>${escape(distance(state, trip.distanceKm))}</strong></button></li>`).join("")}</ul>`, "recent", "activity");
  const head = pageHead(state, "", t("overview"), state.direction === "b" ? "" : dateRange);
  if (state.direction === "a") return `${head}<div class="overview-layout overview-premium">${vehicleHero}${summary}${trend}${insight}${quality}${analysis}${recent}</div>`;
  if (state.direction === "c") return `${head}<div class="overview-layout overview-analytics">${summary}${trend}<div class="overview-context">${vehicleHero}${quality}${insight}</div>${analysis}${recent}</div>`;
  return `${head}<div class="overview-layout overview-personal">${insight}${summary}${trend}<div class="overview-context">${vehicleHero}${quality}</div>${analysis}${recent}</div>`;
}

function tripTime(start, elapsed) {
  const [hours, minutes] = start.split(":").map(Number);
  const total = (hours * 60 + minutes + Math.round(elapsed)) % 1440;
  return [Math.floor(total / 60), total % 60].map((part) => String(part).padStart(2, "0")).join(":");
}

function journeys(state, p, t) {
  const selected = p.driving.find((row) => row.id === state.tripId) ?? p.driving[0];
  if (!selected) return `${pageHead(state, "", t("journeys"), "")}${note(t("noData"))}`;
  const trace = tripTrace(selected);
  const tab = state.tripTab || "overview";
  const series = trace.map((row) => row.speed);
  const chartSeries = [{ name: t("speed"), values: series.map((value) => speedValue(value, units(state))), unit: speedUnit(units(state)) }, { name: t("power"), values: trace.map((row) => row.power), unit: "kW", separate: true }];
  const route = selected.gps ? `<figure class="route-schematic" data-route="${data(trace.map(({ x, y }) => [x, y]))}"><figcaption>${t("syntheticMap")}</figcaption><canvas width="720" height="230" aria-label="${t("syntheticMap")}"></canvas><div class="route-legend"><span>${t("departure")}</span><span>${t("arrival")}</span></div></figure>` : `<p class="note">${t("noGps")}</p>`;
  const summary = facts([[t("distance"), distance(state, selected.distanceKm)], [t("minutes"), `${selected.minutes} min`], [t("consumption"), consumption(state, selected.consumption)], [t("energy"), `${number(state, selected.netEnergyKwh)} kWh`], [t("soc"), `${selected.startSoc}% → ${selected.endSoc}%`]]);
  const options = [["overview", t("tripDetail")], ["route", t("route")], ["technical", t("telemetry")]];
  const controls = tabStrip(state, "tripTab", tab, options.filter(([key]) => key !== "route" || selected.gps || tab === "route"));
  const details = facts([[t("maxSpeed"), `${number(state, speedValue(selected.peakSpeed, units(state)))} ${speedUnit(units(state))}`], [t("maxPower"), `${selected.peakPower} kW`], [t("regeneration"), `${number(state, selected.regenKwh)} kWh`], [t("temperature"), temperature(state, selected.temperatureC)]]);
  const snapshot = chart({ id: "trip-timeline", caption: t("journeyTimeline"), labels: trace.map((row) => tripTime(selected.startTime, row.minute)), series: chartSeries });
  const technical = `<div class="technical">${details}<details><summary>${t("chartData")}</summary>${table([t("timeline"), `${t("speed")} (${speedUnit(units(state))})`, `${t("power")} (kW)`], trace.map((row) => [tripTime(selected.startTime, row.minute), number(state, speedValue(row.speed, units(state))), `${row.power}`]))}</details></div>`;
  const context = (state.direction === "b" && state.mode === "simple" || !selected.gps) ? snapshot : route + snapshot;
  const content = tab === "route" ? route + snapshot : tab === "technical" ? snapshot + technical : context + (state.mode === "advanced" ? details : "");
  return `${pageHead(state, "", t("journeys"), `${p.driving.length} ${t("drives")} · ${distance(state, p.distanceKm)}`)}<div class="detail-layout"><section class="history" data-surface="history"><h2>${t("allTrips")}</h2><ul class="record-list">${p.driving.map((trip) => `<li><button type="button" class="record ${trip.id === selected.id ? "is-selected" : ""}" aria-pressed="${trip.id === selected.id}" data-view-action="trip" data-id="${trip.id}"><span><strong>${escape(tripName(state, trip))}</strong><small>${dateLabel(state, trip.date)} · ${trip.startTime}${trip.gps ? " · GPS" : ""}</small></span><b>${escape(distance(state, trip.distanceKm))}</b></button></li>`).join("")}</ul></section><section class="detail-main" data-surface="record"><div class="record-head"><h2>${escape(tripName(state, selected))}</h2><p>${dateLabel(state, selected.date)} · ${selected.startTime}</p></div>${summary}${controls}<div class="detail-content">${content}</div></section></div>`;
}

function chargeChart(state, type, t) {
  const curve = chargeCurves[type];
  return chart({ id: "charge-curve", caption: `${t("curve")} · ${type}`, labels: curve.map((row) => `${row.socStart}–${row.socEnd}%`),
    series: [{ name: t("power"), unit: "kW", values: curve.map((row) => row.medianKw) }] });
}

function chargingSimulator(state, t) {
  const form = state.chargeSimulation ?? createViewState().chargeSimulation;
  const curve = chargeCurves[form.type] ?? chargeCurves.DC;
  const result = estimateCharging({ start: form.start, target: form.target, chargerKw: form.limit, capacityKwh: vehicle.capacityKwh,
    efficiencyPct: form.type === "DC" ? 93 : 90, price: form.price, mode: form.mode, curve, coverage: curve.map(({ socStart, socEnd }) => [[socStart, socEnd]]) });
  const estimate = result ? facts([[t("duration"), Number.isFinite(result.coveredMinutes) ? `${number(state, result.coveredMinutes, 0)} min` : "—"],
    [t("added"), `${number(state, result.batteryKwh)} kWh`], [t("grid"), `${number(state, result.gridKwh)} kWh`], [t("lost"), `${number(state, result.lossKwh)} kWh`], [t("costs"), money(state, result.cost)]]) : note(t("invalid"));
  return `<div class="simulator"><h3>${t("simulate")}</h3>${note(t("simHelp"))}<form class="form-grid" data-simulation="chargeSimulation"><label>${t("filter")}<select name="type"><option ${form.type === "AC" ? "selected" : ""}>AC</option><option ${form.type === "DC" ? "selected" : ""}>DC</option></select></label>
    <label>${t("method")}<select name="mode"><option value="history" ${form.mode === "history" ? "selected" : ""}>${t("curve")}</option><option value="manual" ${form.mode === "manual" ? "selected" : ""}>${t("fixed")}</option></select></label>
    ${[["start", t("startSoc"), "%", 0, 100], ["target", t("endSoc"), "%", 0, 100], ["limit", t("station"), "kW", .1, 400], ["price", t("price"), "€", 0, 100]].map(([name, label, unit, min, max]) => `<label>${label} (${unit})<input type="number" name="${name}" min="${min}" max="${max}" step="any" value="${escape(form[name])}" required/></label>`).join("")}
    <button type="submit">${local(state, "Calcular", "Calculate")}</button></form><div class="sim-result" aria-live="polite">${estimate}${result && !result.complete ? note(t(result.coveredMinutes ? "partial" : "noTime")) : ""}</div></div>`;
}

function charging(state, p, t) {
  const type = state.chargeType || "all";
  const visible = p.charging.filter((row) => type === "all" || row.type === type);
  const selected = visible.find((row) => row.id === state.chargeId) ?? visible[0];
  const tab = state.chargeTab || "overview";
  const typeButtons = `<div class="segmented" role="group" aria-label="${t("filter")}">${["all", "AC", "DC"].map((key) => `<button type="button" data-view-action="charge-type" data-id="${key}" aria-pressed="${key === type}" class="${key === type ? "is-selected" : ""}">${key === "all" ? t("all") : key}</button>`).join("")}</div>`;
  const metric = (row) => [`${row.type} · ${dateLabel(state, row.date)}`, `${row.startSoc} → ${row.endSoc}%`, `${row.minutes} min`, `${number(state, row.batteryEnergyKwh)} kWh`, `${number(state, row.efficiency)}%`, money(state, row.cost)];
  const summary = facts([[t("added"), `${number(state, p.batteryEnergyKwh)} kWh`], [t("grid"), `${number(state, p.wallEnergyKwh)} kWh`], [t("efficiency"), `${number(state, p.efficiency)}%`], [t("costs"), money(state, p.costs)]]);
  if (!selected) return `${pageHead(state, "", t("charging"), "")}${summary}${typeButtons}${note(t("noData"))}`;
  const history = `<section class="history" data-surface="history"><h2>${t("sessionHistory")}</h2>${typeButtons}<ul class="record-list">${visible.map((row) => `<li><button type="button" class="record ${row.id === selected.id ? "is-selected" : ""}" aria-pressed="${row.id === selected.id}" data-view-action="charge" data-id="${row.id}"><span><strong>${row.type} · ${dateLabel(state, row.date)}</strong><small>${row.startSoc} → ${row.endSoc}% · ${row.minutes} min</small></span><b>${number(state, row.batteryEnergyKwh)} kWh</b></button></li>`).join("")}</ul></section>`;
  const controls = tabStrip(state, "chargeTab", tab, [["overview", t("sessionSummary")], ["curve", t("curve")], ["simulate", t("simulate")], ["compare", t("compare")]]);
  const choices = p.charging.filter((row) => row.id !== selected.id);
  const other = choices.find((row) => row.id === state.compareId) ?? choices.find((row) => row.type === selected.type) ?? choices[0];
  const comparison = other ? `<label class="compare-field">${t("compareWith")} <select data-compare>${choices.map((row) => `<option value="${row.id}" ${row.id === other.id ? "selected" : ""}>${row.type} · ${dateLabel(state, row.date)}</option>`).join("")}</select></label>${table([t("session"), "SOC", t("minutes"), t("added"), t("efficiency"), t("costs")], [metric(selected), metric(other)])}` : note(t("noData"));
  const sessionValues = [{ name: t("power"), unit: "kW", values: Array.from({ length: 10 }, (_, i) => Math.round(i === 0 ? 0 : selected.peakPower * (i < 5 ? .68 + i * .08 : 1.04 - (i - 5) * .17))) }, { name: t("soc"), unit: "%", separate: true, values: Array.from({ length: 10 }, (_, i) => Math.round(selected.startSoc + (selected.endSoc - selected.startSoc) * i / 9)) }];
  const sessionChart = chart({ id: "session-chart", caption: t("chargeProfile"), labels: sessionValues[0].values.map((_, i) => `${Math.round(i * selected.minutes / 9)} min`), series: sessionValues });
  const detail = facts([[t("added"), `${number(state, selected.batteryEnergyKwh)} kWh`], [t("minutes"), `${selected.minutes} min`], [t("efficiency"), `${number(state, selected.efficiency)}%`], [t("costs"), money(state, selected.cost)]]);
  const technical = `<details class="technical" ${state.mode === "advanced" ? "open" : ""}><summary>${t("telemetry")}</summary>${facts([[t("maxPower"), `${selected.peakPower} kW`], [t("temperature"), temperature(state, selected.temperatureC)], [t("grid"), `${number(state, selected.wallEnergyKwh)} kWh`]])}</details>`;
  const content = tab === "curve" ? chargeChart(state, selected.type, t) + note(t("curveHelp")) : tab === "simulate" ? chargingSimulator(state, t) : tab === "compare" ? comparison : sessionChart + technical;
  return `${pageHead(state, "", t("charging"), `${p.charging.length} ${t("charges")} · ${money(state, p.costs)}`)}<div class="period-facts">${summary}</div><div class="detail-layout">${history}<section class="detail-main" data-surface="record"><div class="record-head"><h2>${selected.type} · ${dateLabel(state, selected.date)}</h2><p>${selected.startSoc} → ${selected.endSoc}%</p></div>${detail}${controls}<div class="detail-content">${content}</div></section></div>`;
}

function battery(state, p, t) {
  const tab = state.batteryTab || "overview";
  const d = p.capacityReadings;
  const confidence = d.length >= 5 ? "high" : d.length >= 3 ? "medium" : "low";
  const history = chart({ id: "capacity-history", caption: t("capacityHistory"), labels: d.map((row) => dateLabel(state, row.date)), series: [{ name: t("capacity"), values: d.map((row) => row.capacity), unit: "kWh" }] });
  const readout = facts([[t("soc"), `${vehicle.socPct}%`], [t("range"), distance(state, p.estimatedKm), "100% → 0%"], [t("capacity"), `${number(state, p.capacityKwh)} kWh`], [t("confidence"), t(confidence), `${d.length} ${t("observations").toLowerCase()}`]]);
  const exposure = facts([[t("cycles"), number(state, p.equivalentCycles, 2)], [t("exposureBasis"), `${number(state, p.temperatureHours)} h`], [t("hot"), `${number(state, p.hotHours, 2)} h`], [t("cold"), `${number(state, p.coldHours, 2)} h`], [t("above90"), `${number(state, p.highSocHours, 2)} h`], [t("below10"), `${number(state, p.lowSocHours, 2)} h`]]);
  const range = state.rangeSimulation ?? createViewState().rangeSimulation;
  const start = Number(range.start), reserve = Number(range.reserve);
  const scenarioKwh = range.start === "" || range.reserve === "" || start <= reserve || start > 100 || reserve < 0 ? null : p.capacityKwh * (start - reserve) / 100;
  const simulator = `<div class="simulator"><form class="form-grid" data-simulation="rangeSimulation"><label>${t("startSoc")} (%)<input type="number" name="start" min="0" max="100" value="${escape(range.start)}" required/></label><label>${t("rangeReserve")} (%)<input type="number" name="reserve" min="0" max="100" value="${escape(range.reserve)}" required/></label><button type="submit">${local(state,"Calcular","Calculate")}</button></form>${scenarioKwh === null ? note(t("invalid")) : facts([[t("displayReserve"), `${number(state, scenarioKwh)} kWh`], [t("range"), distance(state, scenarioKwh / p.consumption * 100)], [t("usually"), consumption(state, p.consumption)]])}</div>`;
  const controls = tabStrip(state, "batteryTab", tab, [["overview", t("capacityHistory")], ["technical", t("exposure")], ["simulate", t("rangeSimulation")]]);
  const technical = `<div class="technical"><h3>${t("thermal")}</h3>${exposure}${note(local(state, "Ciclos equivalentes = energia carregada ÷ capacidade útil. A exposição usa apenas o tempo com leituras.", "Equivalent cycles = charged energy ÷ usable capacity. Exposure uses recorded hours only."))}</div>`;
  return `${pageHead(state, "", t("battery"), `${vehicle.model} · ${vehicle.variant}`)}<div class="battery-layout"><section class="battery-summary" data-surface="summary">${readout}</section><section class="battery-history" data-surface="trend">${controls}${tab === "simulate" ? simulator : tab === "technical" ? technical : history + `<details ${state.mode === "advanced" ? "open" : ""}><summary>${t("evidence")}</summary>${table([t("date"), t("capacity")], d.map((row) => [dateLabel(state, row.date), `${number(state, row.capacity)} kWh`]))}${note(local(state, "Valores estimados a partir de sessões registadas.", "Values estimated from recorded charging sessions."))}</details>`}</section></div>`;
}

const views = { overview, journeys, charging, battery };

export function renderView(state) {
  const page = Object.hasOwn(views, state.page) ? state.page : "overview";
  const t = translator(state);
  return `<article class="view view-${page}" data-view="${page}" data-density="${state.mode === "advanced" ? "advanced" : "simple"}">${views[page](state, getPeriod(state.period), t)}</article>`;
}

const chartObservers = new WeakMap();

export function unbindView(root) {
  chartObservers.get(root)?.disconnect();
  chartObservers.delete(root);
}

function prepareCanvas(canvas) {
  const width = Math.max(220, Math.round(canvas.clientWidth || 720));
  const height = Math.max(120, Math.round(canvas.clientHeight || 230));
  const scale = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== width * scale || canvas.height !== height * scale) {
    canvas.width = width * scale;
    canvas.height = height * scale;
  }
  const context = canvas.getContext("2d");
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.clearRect(0, 0, width, height);
  return { context, width, height };
}

function palette(element) {
  const css = getComputedStyle(element);
  const color = (name, fallback) => css.getPropertyValue(name).trim() || fallback;
  return { accent: color("--accent", "#0b6d59"), accent2: color("--accent2", "#8e4c15"), muted: color("--muted", "#626970"),
    ink: color("--ink", "#20262b"), line: color("--line", "#d8dcdf"), panel: color("--panel", "#fff") };
}

function graphScale(series, kind) {
  const active = series.values.filter(Number.isFinite);
  if (!active.length) return [0, 1];
  const smallest = Math.min(...active), largest = Math.max(...active);
  if (series.unit === "%") return [0, 100];
  if (kind === "bar") return [Math.min(0, smallest), largest * 1.12 || 1];
  const padding = Math.max((largest - smallest) / 5, Math.abs(largest) / 18, .2);
  return [Math.max(0, smallest - padding), largest + padding];
}

function graphPainter(figure, state) {
  const { labels, series, kind } = JSON.parse(figure.dataset.chart);
  const range = figure.querySelector(".viz-range");
  const output = figure.querySelector(".viz-meta");
  const canvas = figure.querySelector("canvas");
  const scales = series.map((line) => graphScale(line, kind));
  const labelsCount = labels.length;
  const draw = () => {
    const { context: ctx, width, height } = prepareCanvas(canvas);
    const colors = palette(canvas);
    const left = 44, right = series.length > 1 ? 46 : 14, top = 14, bottom = 25;
    const plotWidth = width - left - right, plotHeight = height - top - bottom;
    const xAt = (index) => labelsCount > 1 ? left + index / (labelsCount - 1) * plotWidth : left + plotWidth / 2;
    const yAt = (value, axis) => top + (scales[axis][1] - value) / (scales[axis][1] - scales[axis][0]) * plotHeight;
    const current = Number(range.value);
    ctx.font = "11px system-ui, sans-serif";
    ctx.textBaseline = "middle";
    for (let i = 0; i <= 4; i++) {
      const y = top + i * plotHeight / 4;
      ctx.strokeStyle = colors.line;
      ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(width - right, y); ctx.stroke();
      for (let axis = 0; axis < series.length; axis++) {
        const [low, high] = scales[axis];
        ctx.textAlign = axis ? "left" : "right";
        ctx.fillStyle = axis ? colors.accent2 : colors.muted;
        ctx.fillText(number(state, high - (high - low) * i / 4), axis ? width - right + 8 : left - 8, y);
      }
    }
    const labelStep = Math.max(1, Math.ceil(labelsCount / (width > 550 ? 6 : 3)));
    for (let i = 0; i < labelsCount; i++) {
      if (i !== 0 && i !== labelsCount - 1 && (i % labelStep !== 0 || labelsCount - i <= labelStep / 2)) continue;
      ctx.textAlign = i === labelsCount - 1 ? "right" : i === 0 ? "left" : "center";
      ctx.fillStyle = colors.muted;
      ctx.fillText(labels[i], xAt(i), height - 8);
    }
    series.forEach((line, axis) => {
      ctx.lineWidth = axis ? 1.8 : 2.5;
      ctx.lineJoin = "round";
      ctx.strokeStyle = axis ? colors.accent2 : colors.accent;
      ctx.fillStyle = ctx.strokeStyle;
      if (kind === "bar") {
        const barWidth = Math.max(3, Math.min(24, plotWidth / labelsCount * .45));
        line.values.forEach((value, i) => { if (Number.isFinite(value)) ctx.fillRect(xAt(i) - barWidth / 2, yAt(value, axis), barWidth, yAt(0, axis) - yAt(value, axis)); });
        return;
      }
      let contiguous = false;
      ctx.setLineDash(axis ? [5, 3] : []);
      ctx.beginPath();
      line.values.forEach((value, i) => {
        if (!Number.isFinite(value)) { contiguous = false; return; }
        if (contiguous) ctx.lineTo(xAt(i), yAt(value, axis));
        else ctx.moveTo(xAt(i), yAt(value, axis));
        contiguous = true;
      });
      ctx.stroke();
      ctx.setLineDash([]);
      if (Number.isFinite(line.values[current])) {
        ctx.beginPath(); ctx.arc(xAt(current), yAt(line.values[current], axis), 4, 0, Math.PI * 2); ctx.fill();
      }
    });
    output.textContent = [labels[current], ...series.map((line) => `${line.name} ${number(state, line.values[current])} ${line.unit === line.name ? "" : line.unit}`.trim())].filter(Boolean).join(" · ");
    range.setAttribute("aria-valuetext", output.textContent);
  };
  const pick = (event) => {
    const bounds = canvas.getBoundingClientRect();
    const fraction = Math.max(0, Math.min(1, (event.clientX - bounds.left - 44) / (bounds.width - 44 - (series.length > 1 ? 46 : 14))));
    range.value = Math.round(fraction * (labelsCount - 1));
    draw();
    range.dispatchEvent(new CustomEvent("chart-position", { bubbles: true }));
  };
  canvas.addEventListener("pointermove", (event) => { if (event.pointerType === "mouse") pick(event); });
  canvas.addEventListener("click", pick);
  range.addEventListener("input", () => { draw(); range.dispatchEvent(new CustomEvent("chart-position", { bubbles: true })); });
  return draw;
}

function routePainter(figure) {
  const points = JSON.parse(figure.dataset.route);
  const canvas = figure.querySelector("canvas");
  return (position = 0) => {
    const { context: ctx, width, height } = prepareCanvas(canvas);
    const paint = palette(canvas);
    const x = (n) => n * width, y = (n) => n * height;
    ctx.fillStyle = paint.panel; ctx.fillRect(0, 0, width, height);
    ctx.lineWidth = 1;
    ctx.strokeStyle = paint.line;
    for (let i = -4; i < 13; i++) {
      ctx.beginPath(); ctx.moveTo(x(i * .15), 0); ctx.lineTo(x(i * .15 + .22), height); ctx.stroke();
    }
    for (let i = -2; i < 9; i++) {
      ctx.beginPath(); ctx.moveTo(0, y(i * .18)); ctx.lineTo(width, y(i * .18 - .21)); ctx.stroke();
    }
    ctx.save();
    ctx.globalAlpha = .15;
    ctx.fillStyle = paint.accent2;
    ctx.beginPath(); ctx.moveTo(width, 0); ctx.lineTo(x(.67), 0); ctx.bezierCurveTo(x(.61), y(.17), x(.73), y(.24), x(.80), y(.32)); ctx.bezierCurveTo(x(.87), y(.39), x(.90), y(.56), width, y(.58)); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = paint.panel;
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath(); points.forEach(([px, py], index) => ctx[index ? "lineTo" : "moveTo"](x(px), y(py)));
    ctx.stroke();
    ctx.strokeStyle = paint.accent;
    ctx.lineWidth = 4;
    ctx.stroke();
    for (const [index, color, radius] of [[0, paint.ink, 4], [points.length - 1, paint.ink, 4], [position, paint.accent2, 6]]) {
      const [px, py] = points[index] ?? points[0];
      ctx.beginPath(); ctx.arc(x(px), y(py), radius + 2, 0, 2 * Math.PI); ctx.fillStyle = paint.panel; ctx.fill();
      ctx.beginPath(); ctx.arc(x(px), y(py), radius, 0, 2 * Math.PI); ctx.fillStyle = color; ctx.fill();
    }
  };
}

export function bindView(root, state, refresh) {
  const draws = new Map();
  root.querySelectorAll("[data-chart]").forEach((figure) => { draws.set(figure.querySelector("canvas"), graphPainter(figure, state)); });
  const route = root.querySelector("[data-route]");
  if (route) {
    const redraw = routePainter(route), slider = root.querySelector(".viz-range");
    const update = () => redraw(Number(slider?.value) || 0);
    slider?.addEventListener("chart-position", update);
    draws.set(route.querySelector("canvas"), update);
  }
  const resize = new ResizeObserver((entries) => entries.forEach(({ target }) => draws.get(target)?.()));
  chartObservers.set(root, resize);
  draws.forEach((draw, canvas) => { draw(); resize.observe(canvas); });

  for (const button of root.querySelectorAll("[data-depth-toggle]")) {
    button.addEventListener("click", () => { state[button.dataset.depthToggle] = button.dataset.value; refresh(); });
  }
  const stateKey = { trip: "tripId", charge: "chargeId", "charge-type": "chargeType", "open-trip": "tripId" };
  for (const button of root.querySelectorAll("[data-view-action]")) {
    button.addEventListener("click", () => {
      state[stateKey[button.dataset.viewAction]] = button.dataset.id;
      if (button.dataset.viewAction === "open-trip") { state.page = "journeys"; state.tripTab = "overview"; }
      refresh();
    });
  }
  root.querySelector("[data-compare]")?.addEventListener("change", (event) => { state.compareId = event.target.value; refresh(); });
  for (const form of root.querySelectorAll("[data-simulation]")) {
    form.addEventListener("submit", (event) => { event.preventDefault(); state[form.dataset.simulation] = Object.fromEntries(new FormData(form)); refresh(); });
  }
}
