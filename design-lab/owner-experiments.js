import { getPeriod, sessions, trips } from "./demo-data.js";
import { buildMonthlySummaries } from "../web/src/monthly-summary.js";

const locale = "pt-PT";
const energy = (value) => `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)} kWh`;
const day = (value) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`));
const monthName = (value) => new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}-15T12:00:00Z`));
const number = (value) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value);
const euro = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });
const list = (items) => `<dl>${items.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>`;

const period = getPeriod(30);
document.querySelector("#energy-period").textContent = `${day(period.start)} – ${day(period.end)}`;
document.querySelector("#energy").innerHTML = `
  <section class="flow-section"><h3>Carregamentos</h3>
    ${list([["Energia da rede", energy(period.wallEnergyKwh)], ["Adicionada à bateria", energy(period.batteryEnergyKwh)], ["Perdas estimadas", energy(period.wallEnergyKwh - period.batteryEnergyKwh)]])}
    <meter min="0" max="${period.wallEnergyKwh}" value="${period.batteryEnergyKwh}" aria-label="Energia adicionada à bateria em relação à energia da rede"></meter>
  </section>
  <section class="flow-section"><h3>Condução</h3>
    ${list([["Consumo líquido", energy(period.energyKwh)], ["Energia regenerada", energy(period.regenKwh)]])}
  </section>
  <section class="flow-section"><h3>Estacionamento</h3><p>Sem cobertura suficiente neste período.</p></section>`;

const dailyByDate = new Map();
for (const trip of trips) {
  const row = dailyByDate.get(trip.date) ?? { date: trip.date, distanceKm: 0, netEnergyKwh: 0, regeneratedKwh: 0 };
  row.distanceKm += trip.distanceKm;
  row.netEnergyKwh += trip.netEnergyKwh;
  row.regeneratedKwh += trip.regenKwh;
  dailyByDate.set(trip.date, row);
}
const summaries = buildMonthlySummaries({ daily: [...dailyByDate.values()], journeys: trips, charges: sessions });
const comparisonLabels = {
  distance: "distância por dia com dados", journeys: "número de viagens por dia com dados",
  consumption: "consumo médio", charging: "energia da rede por dia com dados",
  efficiency: "eficiência de carregamento", parkedLoss: "perda de carga em estacionamento",
};
const picker = document.querySelector("#month");
for (const { month } of summaries.slice().reverse()) picker.add(new Option(monthName(month), month));
function showStory() {
  const summary = summaries.find(({ month }) => month === picker.value);
  const driving = trips.filter(({ date }) => date.startsWith(summary.month));
  const charging = sessions.filter(({ date }) => date.startsWith(summary.month));
  const longest = driving.reduce((best, trip) => !best || trip.distanceKm > best.distanceKm ? trip : best, null);
  const costs = charging.reduce((total, charge) => total + charge.cost, 0);
  const { comparable, changes } = summary.comparison;
  const change = changes[0];
  let comparison = "A cobertura disponível não permite comparar com o mês anterior.";
  if (comparable) comparison = change
    ? `A maior variação face ao mês anterior foi de ${number(Math.abs(change.value))}% (${comparisonLabels[change.metric]}, ${change.value > 0 ? "subida" : "descida"}).`
    : "Os indicadores comparáveis variaram menos de 10% face ao mês anterior.";
  document.querySelector("#story").innerHTML = `
    <p>${summary.observedDays} dias com registos</p>
    <p class="story-lead">${number(summary.distanceKm)} km em ${summary.journeys} viagens</p>
    <p class="story-reading">${comparison}</p>
    ${list([["Viagem mais longa", longest ? `${number(longest.distanceKm)} km` : "—"],
      ["Consumo médio", `${number(summary.consumptionKwh100)} kWh/100 km`], ["Energia regenerada", energy(summary.regeneratedKwh)],
      ["Carregamentos", summary.charges], ["Custo estimado", euro.format(costs)]])}`;
}
picker.addEventListener("change", showStory);
document.querySelector("#theme").addEventListener("change", (event) => { document.documentElement.dataset.theme = event.currentTarget.value; });
showStory();
