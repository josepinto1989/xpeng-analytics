import { estimatedRangeFor, medianValue } from "../web/src/dashboard-metrics.js";

const DAY = 86_400_000;
const LAST_DAY = Date.UTC(2026, 11, 11, 12);
const date = (offset) => new Date(LAST_DAY - offset * DAY).toISOString().slice(0, 10);
const round = (value, digits = 1) => Number(value.toFixed(digits));
const sum = (records, field) => records.reduce((total, record) => total + record[field], 0);

export const vehicle = Object.freeze({ model: "XPENG G6", variant: "Long Range · RWD", ratedKwh: 80, capacityKwh: 77.4, socPct: 64 });
export const periods = [7, 30, 90];

const places = [
  ["Vale do Pinhal", "Lago da Serra", "Pine Valley", "Mountain Lake"],
  ["Bairro das Laranjeiras", "Praça do Mercado", "Orange Grove", "Market Square"],
  ["Jardim da Fonte", "Estação do Vale", "Fountain Gardens", "Valley Station"],
  ["Colina do Norte", "Praia do Farol", "North Hill", "Lighthouse Beach"],
  ["Praça do Mercado", "Vale do Pinhal", "Market Square", "Pine Valley"],
  ["Jardim da Fonte", "Parque do Moinho", "Fountain Gardens", "Mill Park"],
];

export const trips = Array.from({ length: 142 }, (_, index) => {
  const place = places[index % places.length];
  const offset = index < 3 ? Math.floor(index / 2) : Math.floor(index * .66) + 1;
  const distanceKm = index === 0 ? 48.6 : round(5.2 + ((index * 37 + 13) % 530) / 10 + (index % 11 === 0 ? 56 : 0));
  const consumption = index === 0 ? 16.8 : round(14.1 + ((index * 17) % 56) / 10);
  const avgSpeed = 35 + (index % 5) * 11 + (index < 1 ? 36 : 0);
  const startSoc = 54 + ((index * 17 + 21) % 44);
  const netEnergyKwh = round(distanceKm * consumption / 100, 2);
  return {
    id: `t-${index}`, date: date(offset), startTime: index % 2 ? "08:26" : "17:42", place, distanceKm, consumption,
    netEnergyKwh, regenKwh: round(.18 * netEnergyKwh, 2), minutes: Math.max(6, Math.round(distanceKm / avgSpeed * 60)),
    peakSpeed: 72 + (index % 5) * 12, peakPower: 95 + (index % 7) * 13, temperatureC: 19 + (index % 10),
    startSoc, endSoc: startSoc - Math.round(netEnergyKwh / vehicle.capacityKwh * 100), gps: index % 4 !== 2,
  };
});

export const sessions = Array.from({ length: 21 }, (_, index) => {
  const type = index % 4 === 1 || index % 4 === 2 ? "DC" : "AC";
  const startSoc = type === "DC" ? 13 + index % 4 * 3 : 32 + index % 6 * 5;
  const endSoc = type === "DC" ? 77 + index % 5 : 76 + index % 5 * 3;
  const batteryEnergyKwh = round(vehicle.capacityKwh * (endSoc - startSoc) / 100, 2);
  const efficiency = type === "DC" ? .94 - index % 4 / 100 : .91 - index % 4 / 100;
  const wallEnergyKwh = round(batteryEnergyKwh / efficiency, 2);
  const price = type === "DC" ? .42 + index % 4 * .04 : .17 + index % 2 * .02;
  const peakPower = type === "DC" ? 146 + index % 5 * 9 : index % 3 === 0 ? 11 : 7.2;
  return {
    id: `c-${index}`, date: date(index * 4 + 1), type, startSoc, endSoc, startedAtUtc: `${date(index * 4 + 1)}T${type === "DC" ? "14:36" : "21:16"}:00Z`,
    batteryEnergyKwh, wallEnergyKwh, price, cost: round(wallEnergyKwh * price, 2), peakPower, efficiency: round(efficiency * 100),
    temperatureC: type === "DC" ? 28 + index % 5 : 19 + index % 6,
    minutes: Math.round(wallEnergyKwh / (type === "DC" ? peakPower * .61 : peakPower * .92) * 60),
  };
});

const steps = [1, 5, 9, 14, 21, 29, 37, 45, 54, 63, 72, 81, 88];
export const chargeCurves = Object.fromEntries(["AC", "DC"].map((type) => [type, steps.slice(1).map((end, index) => {
  const dc = [102, 129, 151, 164, 170, 168, 158, 143, 125, 102, 77, 50];
  const kw = type === "DC" ? dc[index] : index < 10 ? 10.7 : 9.9 - (index - 10) * .6;
  return { socStart: steps[index], socEnd: end, medianKw: kw, p10Kw: kw * .83, p90Kw: kw * 1.12,
    sessions: Math.max(3, (type === "DC" ? 10 : 9) - Math.abs(index - 6)), source: "observed" };
})]));

export const batteryLog = [
  { date: "2026-09-17", capacity: 78.9 }, { date: "2026-10-02", capacity: 78.1 }, { date: "2026-10-19", capacity: 77.9 },
  { date: "2026-11-02", capacity: 78.5 }, { date: "2026-11-16", capacity: 76.8 }, { date: "2026-11-29", capacity: 77.4 },
  { date: "2026-12-10", capacity: 77.4 },
];

export function getPeriod(value) {
  const days = periods.includes(Number(value)) ? Number(value) : 30;
  const start = date(days - 1), end = date(0), previousStart = date(2 * days - 1);
  const driving = trips.filter((row) => row.date >= start);
  const charging = sessions.filter((row) => row.date >= start);
  const previous = trips.filter((row) => row.date < start && row.date >= previousStart);
  const distanceKm = sum(driving, "distanceKm"), energyKwh = sum(driving, "netEnergyKwh");
  const consumption = energyKwh * 100 / distanceKm;
  const previousConsumption = sum(previous, "netEnergyKwh") * 100 / sum(previous, "distanceKm");
  const activeDays = new Set([...driving, ...charging].map((row) => row.date)).size;
  const batteryEnergyKwh = sum(charging, "batteryEnergyKwh"), wallEnergyKwh = sum(charging, "wallEnergyKwh");
  const trend = Array.from({ length: days === 7 ? 7 : days / 5 }, (_, index) => {
    const bucket = days === 7 ? 1 : 5;
    const from = date(days - 1 - index * bucket), to = date(days - (index + 1) * bucket);
    const records = driving.filter(({ date: d }) => d >= from && d <= to);
    const km = sum(records, "distanceKm");
    return { date: from, km: round(km), consumption: km ? round(sum(records, "netEnergyKwh") * 100 / km) : null };
  });
  const capacityReadings = batteryLog.filter((row) => row.date >= start);
  const capacityKwh = medianValue(capacityReadings.map((row) => row.capacity));
  return {
    days, start, end, driving, charging, activeDays, distanceKm, energyKwh, consumption, capacityKwh,
    consumptionChangePct: previous.length && previousStart >= trips.at(-1).date ? (consumption / previousConsumption - 1) * 100 : null,
    estimatedKm: estimatedRangeFor(capacityKwh, consumption), costs: sum(charging, "cost"), batteryEnergyKwh, wallEnergyKwh,
    efficiency: batteryEnergyKwh * 100 / wallEnergyKwh, regenKwh: sum(driving, "regenKwh"), trend, capacityReadings,
    equivalentCycles: batteryEnergyKwh / capacityKwh, temperatureHours: round(activeDays * 1.9),
    hotHours: round(activeDays * .07), coldHours: round(activeDays * .004, 2),
    socHours: round(activeDays * 2.4), highSocHours: round(activeDays * .12), lowSocHours: round(activeDays * .03),
  };
}

export function tripTrace(trip) {
  return Array.from({ length: 29 }, (_, index) => {
    const progress = index / 28;
    const speed = index === 0 || index === 28 ? 0 : Math.max(0, Math.min(trip.peakSpeed, 40 + Math.sin(index / 4) * 25 + Math.sin(index * 1.4) * 13 + progress * 50));
    const power = speed ? 8 + speed * .23 + Math.sin(index * 1.65) * 16 : 0;
    return {
      minute: round(progress * trip.minutes), speed: round(speed, 0), power: round(power, 0),
      x: .09 + .81 * progress, y: .73 - .47 * progress + Math.sin(index / 4) * .105 + Math.sin(index / 2) * .025,
    };
  });
}
