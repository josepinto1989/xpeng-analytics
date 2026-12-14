import { downloadBlob } from "./ownership-export.js";

const schema = "xpeng-analytics-curve/v1";
const escapeXml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[char]);
const round = (value, places = 4) => Number(value.toFixed(places));

export function curveDataFile(format, kind, rows, selection) {
  if (format === "json") return new Blob([JSON.stringify({ schema, kind, selection, rows }, null, 2)], { type: "application/json" });
  const keys = [...new Set(rows.flatMap(Object.keys))];
  const lines = rows.map((row) => keys.map((key) => {
    const value = row[key];
    return typeof value === "number" && Number.isFinite(value) ? round(value) : typeof value === "string" && /^[a-z]+$/i.test(value) ? value : "";
  }).join(","));
  return new Blob(["\ufeff", [keys.join(","), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
}

export function curveSvg({ title, xLabel, yLabel, points, note, number }) {
  const width = 900, height = 480, left = 96, top = 108, plotWidth = 740, plotHeight = 276;
  const usable = points.filter(({ x, y }) => Number.isFinite(x) && Number.isFinite(y));
  if (!usable.length) throw new Error("curve_empty");
  const xs = usable.map(({ x }) => x), ys = usable.map(({ y }) => y);
  const lowX = Math.min(...xs) - 5, highX = Math.max(...xs) + 5;
  const lowY = Math.min(0, ...ys), highY = Math.max(1, ...ys);
  const xAt = (value) => left + (value - lowX) / (highX - lowX) * plotWidth;
  const yAt = (value) => top + (highY - value) / (highY - lowY) * plotHeight;
  const grid = Array.from({ length: 5 }, (_, i) => {
    const value = lowY + (highY - lowY) * i / 4, y = yAt(value);
    return `<path d="M${left},${y}h${plotWidth}" stroke="#d5e3e1"/><text x="${left - 12}" y="${y + 4}" text-anchor="end">${escapeXml(number(value))}</text>`;
  }).join("");
  const sampling = Math.ceil(usable.length / 9);
  const markers = usable.map(({ x, y, estimated }, i) => {
    const px = xAt(x), py = yAt(y);
    const tick = i % sampling === 0 ? `<text x="${px}" y="410" text-anchor="middle">${escapeXml(number(x))}</text>` : "";
    return `${tick}<circle cx="${px}" cy="${py}" r="5" fill="${estimated ? "white" : "#127c6b"}" stroke="#127c6b" stroke-width="2"/>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><title>${escapeXml(title)}</title><rect width="100%" height="100%" fill="#f7faf9"/><g fill="#173833" font-family="Arial, sans-serif" font-size="14"><text x="36" y="32" font-size="12" font-weight="bold">XPENG ANALYTICS</text><text x="36" y="64" font-size="25" font-weight="bold">${escapeXml(title)}</text><text x="${left}" y="92">${escapeXml(yLabel)}</text>${grid}${markers}<text x="${left + plotWidth / 2}" y="436" text-anchor="middle">${escapeXml(xLabel)}</text><text x="36" y="462" font-size="12">${escapeXml(note)}</text></g></svg>`;
}

export async function downloadCurveFile(format, kind, rows, selection, chart) {
  const filename = `xpeng-${kind}.${format}`;
  if (format === "csv" || format === "json") {
    downloadBlob(curveDataFile(format, kind, rows, selection), filename);
    return;
  }
  const svg = curveSvg(chart);
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  if (format === "svg") { downloadBlob(blob, filename); return; }
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = url; });
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth * 2;
    canvas.height = image.naturalHeight * 2;
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    const png = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!png) throw new Error("curve_export_failed");
    downloadBlob(png, filename);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const validBand = (row) => Number.isFinite(row?.consumptionKwh100) && row.consumptionKwh100 > 0;

function routingTables(usable) {
  const points = usable.map((row) => [(row.lower + row.upper) / 2, row.consumptionKwh100]);
  const here = points.length >= 2 ? points.flatMap(([speed, kwh100]) => [speed, round(kwh100 / 100, 6)]).join(",") : null;
  const tomtomPoints = points.map(([speed, value]) => [speed, round(value)]);
  const first = tomtomPoints[0], second = tomtomPoints[1], last = tomtomPoints.at(-1), previous = tomtomPoints.at(-2);
  const validTomTom = second && tomtomPoints.length <= 25 && last[0] <= 255 && tomtomPoints.every(([, value]) => value >= .01 && value <= 100000)
    && last[1] >= previous[1] && first[1] - first[0] * (second[1] - first[1]) / (second[0] - first[0]) >= .01;
  return { here, tomtom: validTomTom ? tomtomPoints.map((pair) => pair.join(",")).join(":") : null };
}

export function routingProfile(flatBands, referenceBand) {
  const bands = flatBands.filter(validBand);
  const tables = routingTables(bands);
  // Do not discard a previously valid TomTom table if an extra point breaks its constraints.
  const prior = tables.tomtom ? bands : bands.filter(row => row.confidence !== "low");
  const tomtom = tables.tomtom ?? routingTables(prior).tomtom;
  const reference = validBand(referenceBand) ? round(referenceBand.consumptionKwh100, 1) || null : null;
  return {
    reference: { value: reference, samples: reference ? [referenceBand] : [] },
    here: { value: tables.here, samples: tables.here ? bands : [] },
    tomtom: { value: tomtom, samples: tomtom ? prior : [] },
  };
}

export function routingParameters(flatBands, referenceBand) {
  const profile = routingProfile(flatBands, referenceBand);
  return Object.fromEntries(Object.entries(profile).map(([key, item]) => [key, item.value]));
}
