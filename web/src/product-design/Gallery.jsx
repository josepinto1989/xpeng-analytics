import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button, Disclosure, Metric, Modal, StatusNotice, Surface, Tabs } from "./Primitives.jsx";
import "./design-system.css";
import "./gallery.css";

const curve = [
  { charge: "20%", measured: 148, comparison: 118 },
  { charge: "35%", measured: 167, comparison: 139 },
  { charge: "50%", measured: 154, comparison: 124 },
  { charge: "65%", measured: 135, comparison: 84 },
  { charge: "80%", measured: 90, comparison: 57 },
];

const dictionary = {
  pt: {
    name: "Galeria de componentes", help: "Dados sintéticos para experimentar o sistema visual do XPENG Analytics.",
    skip: "Ir para o conteúdo", theme: "Tema", light: "Claro", dark: "Escuro", language: "Idioma",
    hierarchy: "Hierarquia e indicadores", finding: "O consumo manteve-se estável.", context: "+0,4% face ao período anterior",
    distance: "Distância", energy: "Consumo médio", cost: "Custo", units: ["km", "kWh/100 km", "€"],
    controls: "Controlos de viagem", search: "Pesquisar por data", dateExample: "Por exemplo, 10/12/2026",
    details: "Detalhes da viagem", summary: "Resumo", history: "Histórico", temperatures: "Bateria no percurso",
    extra: "Como esta leitura foi calculada", explanation: "Média ponderada pela distância das viagens no período selecionado.",
    overview: "A viagem de 10 de dezembro teve 48,6 km. O percurso e a análise técnica podem ser consultados no seu detalhe.",
    empty: "Ainda não há uma viagem selecionada.", error: "Data inválida", recovery: "Escolhe uma data no formato dia, mês e ano.",
    loading: "A ler o histórico", task: "Importar dados", cancel: "Cancelar", close: "Fechar", sheet: "Abrir detalhe",
    modal: "Termina a consulta para voltar ao controlo que a abriu.", filters: "Indicadores do período",
    period: "Período", day: "Data", ac: "Energia AC", dc: "Energia DC", sum: "Energia no período",
    chart: "Curva de carregamento", measured: "Sessão observada", comparison: "Sessão de comparação",
    chartDescription: "Potência em kW por nível da bateria. A linha tracejada corresponde à sessão de comparação.",
    chartValues: "Valores da curva", invalid: "Mostrar estado de erro", working: "Mostrar estado de carregamento",
  },
  en: {
    name: "Component gallery", help: "Synthetic data for trying the XPENG Analytics design system.",
    skip: "Skip to content", theme: "Theme", light: "Light", dark: "Dark", language: "Language",
    hierarchy: "Hierarchy and metrics", finding: "Consumption held steady.", context: "+0.4% from the previous period",
    distance: "Distance", energy: "Average consumption", cost: "Cost", units: ["km", "kWh/100 km", "€"],
    controls: "Journey controls", search: "Search by date", dateExample: "For example, 10/12/2026",
    details: "Journey details", summary: "Summary", history: "History", temperatures: "Battery on the journey",
    extra: "How this figure was calculated", explanation: "Weighted average based on the distance of each journey in the selected period.",
    overview: "The journey on 10 December was 48.6 km. Its details include the route and technical analysis.",
    empty: "Select a journey to see its details.", error: "Invalid date", recovery: "Choose a date in day, month, year format.",
    loading: "Reading history", task: "Import data", cancel: "Cancel", close: "Close", sheet: "Open details",
    modal: "Close the details to return to the control that opened them.", filters: "Period metrics",
    period: "Period", day: "Date", ac: "AC energy", dc: "DC energy", sum: "Energy in the period",
    chart: "Charging curve", measured: "Observed session", comparison: "Comparison session",
    chartDescription: "Power in kW by battery level. The dashed line marks the comparison session.",
    chartValues: "Curve values", invalid: "Show error state", working: "Show loading state",
  },
};

function Gallery() {
  const [theme, setTheme] = useState("light");
  const [language, setLanguage] = useState("pt");
  const [selected, setSelected] = useState("summary");
  const [open, setOpen] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [loading, setLoading] = useState(false);
  const t = dictionary[language];
  const format = new Intl.NumberFormat(language === "pt" ? "pt-PT" : "en-GB", { maximumFractionDigits: 2 });
  useEffect(() => { document.documentElement.lang = language === "pt" ? "pt-PT" : "en"; }, [language]);
  return <div className="product-theme pd-gallery" data-theme={theme}>
    <a className="gallery-skip" href="#gallery-main">{t.skip}</a>
    <header className="gallery-header">
      <a className="gallery-brand" href="./index.html"><img src="./assets/xpeng-analytics-mark-96.png" width="32" height="32" alt="" />XPENG Analytics</a>
      <div className="gallery-preferences">
        <label>{t.theme}<select className="pd-input" value={theme} onChange={(event) => setTheme(event.target.value)}><option value="light">{t.light}</option><option value="dark">{t.dark}</option></select></label>
        <label>{t.language}<select className="pd-input" value={language} onChange={(event) => setLanguage(event.target.value)}><option value="pt">Português</option><option value="en">English</option></select></label>
      </div>
    </header>
    <main id="gallery-main" tabIndex="-1">
      <header className="gallery-heading"><h1>{t.name}</h1><p className="pd-context">{t.help}</p></header>
      <div className="gallery-grid">
        <Surface aria-labelledby="gallery-metrics">
          <h2 id="gallery-metrics">{t.hierarchy}</h2>
          <div className="gallery-observation"><h3>{t.finding}</h3><p className="pd-context">{t.context}</p></div>
          <dl className="gallery-metrics" aria-label={t.filters}>
            {[t.distance, t.energy, t.cost].map((label, index) => <Metric key={label} label={label}
              value={format.format([1558.3, 16.9, 122.59][index])} unit={t.units[index]} />)}
          </dl>
          <Disclosure label={t.extra}><p className="pd-context">{t.explanation}</p></Disclosure>
        </Surface>
        <Surface aria-labelledby="gallery-controls">
          <h2 id="gallery-controls">{t.controls}</h2>
          <label className="gallery-field" htmlFor="gallery-date">{t.search}</label>
          <input id="gallery-date" className="pd-input" aria-invalid={invalid} aria-describedby={invalid ? "gallery-error" : "gallery-date-help"} placeholder={t.dateExample} />
          {invalid ? <StatusNotice id="gallery-error" tone="danger" title={t.error} role="alert">{t.recovery}</StatusNotice>
            : <p id="gallery-date-help" className="pd-context">{t.dateExample}</p>}
          <div className="gallery-actions">
            <Button variant="primary" onClick={() => setOpen(true)}>{t.sheet}</Button>
            <Button aria-pressed={invalid} onClick={() => setInvalid(!invalid)}>{t.invalid}</Button>
            <Button variant="quiet" aria-pressed={loading} onClick={() => setLoading(!loading)}>{t.working}</Button>
          </div>
          {loading && <StatusNotice role="status" tone="info" title={t.loading}><progress aria-label={t.loading} /></StatusNotice>}
          <Tabs label={t.details} selected={selected} onSelect={setSelected} items={[
            { key: "summary", label: t.summary, content: <p className="pd-context">{t.overview}</p> },
            { key: "history", label: t.history, content: <StatusNotice>{t.empty}</StatusNotice> },
            { key: "battery", label: t.temperatures, content: <dl><Metric label={t.temperatures} value={format.format(27)} unit="°C" /></dl> },
          ]}/>
        </Surface>
        <Surface className="gallery-series" aria-labelledby="gallery-curve">
          <h2 id="gallery-curve">{t.chart}</h2>
          <p className="pd-context">{t.chartDescription}</p>
          <div className="gallery-chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={curve} margin={{ top: 12, right: 12, bottom: 8, left: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--pd-border)" />
                <XAxis dataKey="charge" stroke="var(--pd-muted)" />
                <YAxis unit=" kW" stroke="var(--pd-muted)" />
                <Tooltip contentStyle={{ background: "var(--pd-surface)", color: "var(--pd-ink)", borderColor: "var(--pd-border)" }} />
                <Line type="linear" dataKey="measured" name={t.measured} stroke="var(--pd-series-primary)" strokeWidth={2} isAnimationActive={false} />
                <Line type="linear" dataKey="comparison" name={t.comparison} stroke="var(--pd-series-secondary)" strokeWidth={2} strokeDasharray="5 3" isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <Disclosure label={t.chartValues}>
            <div className="pd-table-scroll" role="region" aria-label={t.chartValues} tabIndex={0}>
              <table className="pd-table">
                <thead><tr><th scope="col">SOC</th><th className="pd-numeric" scope="col">{t.measured}</th><th className="pd-numeric" scope="col">{t.comparison}</th></tr></thead>
                <tbody>{curve.map(({ charge, measured, comparison }) => <tr key={charge}><th scope="row">{charge}</th><td className="pd-numeric">{measured} kW</td><td className="pd-numeric">{comparison} kW</td></tr>)}</tbody>
              </table>
            </div>
          </Disclosure>
        </Surface>
      </div>
    </main>
    <Modal open={open} onClose={() => setOpen(false)} title={t.details} closeLabel={t.close} presentation="sheet">
      <p className="pd-context">{t.modal}</p>
    </Modal>
  </div>;
}

createRoot(document.getElementById("root")).render(<Gallery />);
