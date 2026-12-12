import { createViewState, renderView, bindView, unbindView } from "./views.js";
import { periods } from "./demo-data.js";

const root = document.querySelector("#lab");
const dialog = document.querySelector("#settings");
const state = { ...createViewState(), direction: "", theme: "light", themeChosen: false, units: "metric" };
const directions = {
  a: ["Automotive Premium", "Veículo, bateria e autonomia num cockpit de leitura rápida.", "Vehicle, battery and range in a cockpit built for a quick glance."],
  b: ["Personal Intelligence", "Uma conclusão do período, com os dados que a explicam logo a seguir.", "A period observation, followed by the data that explains it."],
  c: ["Professional Analytics", "Dados e comparações lado a lado, com ferramentas junto aos registos.", "Data and comparisons side by side, with tools next to the records."],
};
const pages = { overview: ["Visão geral", "Overview"], journeys: ["Viagens", "Journeys"], charging: ["Carregamentos", "Charging"], battery: ["Bateria", "Battery"] };
const txt = (pt, en) => state.lang === "en" ? en : pt;
const image = '<img src="../web/public/assets/xpeng-analytics-mark-96.png" width="30" height="30" alt="">';
const attr = (current, value) => `aria-pressed="${current === value}"`;
let lastPage;

function fromUrl() {
  const [direction, page] = location.hash.slice(1).split("/");
  state.direction = Object.hasOwn(directions, direction) ? direction : "";
  if (Object.hasOwn(pages, page)) state.page = page;
  applyDefaultTheme();
}

function applyDefaultTheme() {
  if (!state.themeChosen) state.theme = state.direction === "a" ? "dark" : "light";
}

function updateUrl() {
  const hash = state.direction ? `#${state.direction}/${state.page}` : "";
  if (location.hash !== hash) history.replaceState(null, "", hash || location.pathname);
}

function navigation() {
  const pageLink = (key) => `<button type="button" data-page="${key}" ${state.page === key ? 'aria-current="page"' : ""}>${txt(...pages[key])}</button>`;
  const shortlist = state.direction === "c"
    ? `${pageLink("overview")}<details class="nav-subgroup" ${state.page === "journeys" ? "open" : ""}><summary>${txt("Condução", "Driving")}</summary>${pageLink("journeys")}</details><details class="nav-subgroup" ${["charging", "battery"].includes(state.page) ? "open" : ""}><summary>${txt("Energia", "Energy")}</summary>${pageLink("charging")}${pageLink("battery")}</details>`
    : Object.keys(pages).map(pageLink).join("");
  return `<nav class="product-nav" aria-label="${txt("Navegação", "Navigation")}">${shortlist}</nav>`;
}

function comparePage() {
  return `<main id="content" class="comparison" tabindex="-1"><div class="comparison-heading"><p class="comparison-brand">${image} XPENG Analytics</p><h1>${txt("Três formas de explorar o teu XPENG", "Three ways to explore your XPENG")}</h1><p>${txt("Compara as propostas com o mesmo veículo, histórico e período. Usa o seletor de propostas para trocar de direção sem sair do ecrã que estás a avaliar.", "Compare the same vehicle, history and period. Switch concepts without leaving the screen you are reviewing.")}</p></div><div class="concept-list">${Object.entries(directions).map(([key, info]) => `
      <article class="concept concept-${key}"><div class="concept-preview"><img src="./evidence/${key}-desktop.jpg" width="1440" height="900" alt="" /><span class="preview-type">${key.toUpperCase()}</span></div><div class="concept-description"><h2>${info[0]}</h2><p>${txt(info[1], info[2])}</p><a href="#${key}/${state.page}">${txt("Abrir protótipo", "Open prototype")} <span aria-hidden="true">↗</span></a></div></article>`).join("")}</div><details class="review-guide"><summary>${txt("Como comparar", "How to compare")}</summary><ol><li>${txt("Vê o resumo de 30 dias e identifica o consumo e o custo.", "Find consumption and cost in the 30-day overview.")}</li><li>${txt("Abre uma viagem, escolhe Percurso e explora o gráfico com o cursor.", "Open a journey, view its route and move through the chart.")}</li><li>${txt("Filtra os carregamentos por DC e altera o limite do posto no simulador.", "Filter charging to DC and change the station limit in the simulator.")}</li><li>${txt("Em Bateria, procura a evidência da estimativa e alterna o tema.", "Find the battery estimate evidence and switch themes.")}</li></ol></details></main>`;
}

function devicePage() {
  return `<div class="product-shell" data-design="${state.direction}" data-mode="${state.mode}"><div class="product-identity">${image}<strong>XPENG <span>Analytics</span></strong></div>${navigation()}<div class="workspace-toolbar"><fieldset class="mode-switch"><legend class="sr-only">${txt("Modo de visualização", "View mode")}</legend><button data-mode="simple" ${attr(state.mode,"simple")}>${txt("Simples", "Simple")}</button><button data-mode="advanced" ${attr(state.mode,"advanced")}>${txt("Avançado", "Advanced")}</button></fieldset><label class="period-select">${txt("Período", "Period")} <select data-pref="period">${periods.map((days) => `<option value="${days}" ${Number(state.period) === days ? "selected" : ""}>${days} ${txt("dias", "days")}</option>`).join("")}</select></label><button class="settings-button" data-settings>${txt("Definições", "Settings")}</button></div><main id="content" tabindex="-1"></main></div>`;
}

function render(keepFocus = true) {
  const focused = document.activeElement;
  const selector = keepFocus && focused ? ["data-page", "data-mode", "data-pref", "data-depth-toggle", "data-view-action", "data-settings", "data-compare", "type"].find((key) => focused.hasAttribute(key) && (key !== "type" || focused.type === "submit")) : null;
  const value = selector ? focused.getAttribute(selector) : null;
  unbindView(root.querySelector("#content"));
  document.documentElement.lang = state.lang === "en" ? "en" : "pt-PT";
  document.documentElement.dataset.theme = state.theme;
  document.documentElement.dataset.direction = state.direction;
  const skip = document.querySelector(".skip-link");
  skip.textContent = txt("Ir para o conteúdo", "Skip to content");
  skip.onclick = (event) => { event.preventDefault(); document.querySelector("#content").focus(); };
  root.innerHTML = `<header class="lab-bar"><a href="#" class="compare-link">${txt("Estudo de design", "Design study")}</a><span class="demo-label">${txt("Dados de demonstração", "Demo data")}</span>${state.direction ? `<label>${txt("Proposta", "Concept")} <select data-pref="direction">${Object.entries(directions).map(([key,info])=>`<option value="${key}" ${key===state.direction?"selected":""}>${info[0]}</option>`).join("")}</select></label>` : ""}<button data-settings>${txt("Preferências", "Preferences")}</button></header>${state.direction ? devicePage() : comparePage()}`;
  if (state.direction) {
    const content = root.querySelector("#content");
    content.innerHTML = renderView(state);
    bindView(content, state, render);
  }
  if (lastPage && lastPage !== state.page) { window.scrollTo(0, 0); if (keepFocus) root.querySelector("#content")?.focus({ preventScroll: true }); }
  else if (selector) {
    const items = [...root.querySelectorAll(`[${selector}]`)].filter((element) => element.getAttribute(selector) === value);
    const match = selector === "data-depth-toggle" ? items.find((element) => element.dataset.value === focused.dataset.value) : selector === "data-view-action" ? items.find((element) => element.dataset.id === focused.dataset.id) : items.find((element) => !element.closest(".lab-bar")) ?? items[0];
    match?.focus({ preventScroll: true });
  }
  lastPage = state.page;
  updateUrl();
}

function settings() {
  dialog.innerHTML = `<form method="dialog"><header><h2 id="settings-title">${txt("Definições", "Settings")}</h2><button aria-label="${txt("Fechar", "Close")}">×</button></header></form><div class="preference-fields">
  <label>${txt("Tema", "Theme")}<select data-pref="theme"><option value="light" ${state.theme === "light" ? "selected" : ""}>${txt("Claro", "Light")}</option><option value="dark" ${state.theme === "dark" ? "selected" : ""}>${txt("Escuro", "Dark")}</option></select></label>
  <label>${txt("Idioma", "Language")}<select data-pref="lang"><option value="pt" ${state.lang === "pt" ? "selected" : ""}>Português</option><option value="en" ${state.lang === "en" ? "selected" : ""}>English</option></select></label>
  <label>${txt("Unidades", "Units")}<select data-pref="units"><option value="metric" ${state.units === "metric" ? "selected" : ""}>${txt("Métricas", "Metric")}</option><option value="imperial" ${state.units === "imperial" ? "selected" : ""}>${txt("Imperiais", "Imperial")}</option></select></label></div>`;
}

let returnFocus;
root.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.hasAttribute("data-settings")) {
    returnFocus = button.closest(".lab-bar") ? ".lab-bar [data-settings]" : ".workspace-toolbar [data-settings]";
    settings(); dialog.showModal(); return;
  }
  if (button.dataset.page) { state.page = button.dataset.page; render(); }
  if (button.dataset.mode) { state.mode = button.dataset.mode; render(); }
});

function preference(event) {
  const key = event.target.dataset.pref;
  if (!key) return;
  state[key] = key === "period" ? Number(event.target.value) : event.target.value;
  if (key === "theme") state.themeChosen = true;
  if (key === "direction") applyDefaultTheme();
  const inDialog = event.target.closest("dialog");
  render(!inDialog);
  if (inDialog) { settings(); dialog.querySelector(`[data-pref="${key}"]`)?.focus(); }
}
root.addEventListener("change", preference);
dialog.addEventListener("change", preference);
dialog.addEventListener("close", () => root.querySelector(returnFocus)?.focus());
window.addEventListener("hashchange", () => { fromUrl(); render(false); window.scrollTo(0, 0); root.querySelector("#content")?.focus({ preventScroll: true }); });
fromUrl(); render(false);
