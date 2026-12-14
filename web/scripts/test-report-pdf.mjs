import assert from "node:assert/strict";
import { mock } from "node:test";
import { PDFPage } from "pdf-lib";
import { translator } from "../src/i18n.js";
import { downloadReportPdf } from "../src/report-pdf.js";

const data={ownership:{journeyLabels:[{id:"j1",kind:"business",label:"Client"}],chargeCategories:[{id:"c1",category:"home",label:""}]},daily:[{date:"2026-10-01",distanceKm:50,netEnergyKwh:9,energyUsedKwh:10,wallEnergyKwh:12,drivingHours:1}],journeys:[{journeyId:"j1",date:"2026-10-01",distanceKm:50,durationMinutes:60}],trips:[{tripId:"t1",date:"2026-10-01",distanceKm:50,energyUsedKwh:10,regeneratedKwh:1,maxSpeedKmh:110}],charges:[{chargeId:"c1",date:"2026-10-01",startedAtUtc:"2026-10-01T20:00:00Z",chargeType:"AC",batteryEnergyKwh:10,wallEnergyKwh:12,durationMinutes:120,efficiencyPct:83}],customCharts:[{id:"distance",title:"Distance",description:"Daily distance",dataset:"daily",type:"bar",x:"date",y:["distanceKm"],period:"all",groupBy:"day"}]};
const bytes=await downloadReportPdf({data,locale:"en",t:(key)=>key,startDate:"2026-10-01",endDate:"2026-10-01",energyPrice:.2,currency:"EUR",includeMonthly:true,includeHighlights:true,selectedChartIds:["distance"],units:{system:"metric",pressure:"bar"}});
assert.ok(bytes.length>1000);assert.equal(String.fromCharCode(...bytes.slice(0,4)),"%PDF");

// Observe real PDF drawing calls, including both sides of a gap. In a PDF,
// increasing y means upward. The same source readings must produce opposite
// slopes in kWh/100 km and mi/kWh without inventing a value for the gap.
const chartData = {
  ...data,
  daily: [20, 15, null, 25].map((consumptionKwh100, index) => ({
    date: `2026-10-0${index + 1}`, distanceKm: 100, consumptionKwh100, netEnergyKwh: consumptionKwh100,
  })),
  customCharts: ["line", "bar"].map((type) => ({
    ...data.customCharts[0], type, title: `Example ${type}`, id: type, y: ["consumptionKwh100"],
  })),
};
for (const locale of ["en", "pt-PT"]) for (const system of ["metric", "imperial"]) {
  const t = translator(locale);
  const imperial = system === "imperial";
  const label = t(imperial ? "drivingEfficiency" : "averageConsumption");
  const unit = imperial ? "mi/kWh" : "kWh/100 km";
  const expected = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const calls = {};
  try {
    for (const op of ["drawText", "drawLine", "drawRectangle", "drawCircle"]) {
      calls[op] = mock.method(PDFPage.prototype, op).mock;
    }
    const report = await downloadReportPdf({
      data: chartData, locale, t, units: { system, pressure: "bar" },
      startDate: "2026-10-01", endDate: "2026-10-04", selectedChartIds: ["line", "bar"],
    });
    assert.equal(String.fromCharCode(...report.slice(0, 4)), "%PDF");
    const text = calls.drawText.calls.map(({ arguments: [content] }) => content);
    // The total is 400 km, but only 300 km have matching energy readings.
    const summary = text.indexOf(label.toUpperCase());
    assert.notEqual(summary, -1);
    assert.equal(text[summary + 1], `${expected.format(imperial ? 3.1 : 20)} ${unit}`);
    assert.ok(text.includes(imperial ? `${expected.format(68.4)} mph` : "110 km/h"));
    assert.equal(text.filter((s) => s === `${label} (${unit})`).length, 2);

    const onChart = (op, type) => {
      const page = calls.drawText.calls.find((call) => call.arguments[0] === `Example ${type}`).this;
      return calls[op].calls.filter((call) => call.this === page).map((call) => call.arguments[0]);
    };
    const segments = onChart("drawLine", "line").filter((line) => line.start.y !== line.end.y);
    assert.equal(segments.length, 1, "do not bridge the missing day");
    assert.equal(segments[0].end.y > segments[0].start.y, imperial);
    assert.equal(onChart("drawCircle", "line").length, 1, "show the isolated fourth value");
    const bars = onChart("drawRectangle", "bar").filter((bar) => !bar.borderWidth);
    assert.equal(bars.length, 3, "missing efficiency cannot become a zero or maximum bar");
    assert.equal(bars[1].height > bars[0].height, imperial);
    assert.ok(bars[2].x - bars[1].x > 1.9 * (bars[1].x - bars[0].x));
  } finally {
    mock.restoreAll();
  }
}
console.log("report PDF options: ok");
