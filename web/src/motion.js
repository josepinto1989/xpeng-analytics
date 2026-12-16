import { vehicleVariant } from "./vehicle-catalog.js";
import { ownershipMaps } from "./ownership-metadata.js";
import { chargingCosts } from "./simple-dashboard-model.js";
import { buildCoverageCalendar } from "./data-coverage.js";
import { shiftDay } from "./dashboard-metrics.js";
import { ANALYSIS_VERSION } from "./history-version.js";

const day = 86400000;
const valid = d => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
const between = (x, a, b) => Number.isFinite(x) && x >= a && x <= b;
const sum = (rows, key) => rows.length && rows.every(r => Number.isFinite(r[key]))
  ? rows.reduce((n, r) => n + r[key], 0) : null;
const reliable = r => between(r.energyCoveragePct, 95, 100) && !r.gapCount && Number.isFinite(r.netEnergyKwh);
function best(rows, field, sign = 1) {
  return rows.reduce((a, b) => !a || sign * b[field] > sign * a[field] ? b : a, null);
}
function plausible(r) {
  return between(r.distanceKm, .1, 1500) && between(r.durationMinutes, .1, 1440)
    && r.distanceKm * 60 / r.durationMinutes <= 200 && !(r.maxSpeedKmh > 220);
}
function measuredRange(charges, trips) {
  const ranges = [];
  const chronological = [...charges].sort((a,b) => String(a.startedAtUtc).localeCompare(String(b.startedAtUtc)));
  const ordered = [...trips].sort((a,b) => String(a.startedAtUtc).localeCompare(String(b.startedAtUtc)));
  let j = 0;
  for (let i = 1; i < chronological.length; i++) {
    const a = chronological[i-1], b = chronological[i];
    const distance = b.odometerKm - a.odometerKm;
    const rows = [];
    while (j < ordered.length && ordered[j].startedAtUtc < b.startedAtUtc) {
      const t = ordered[j++];
      if (t.startedAtUtc >= a.endedAtUtc && t.endedAtUtc <= b.startedAtUtc) rows.push(t);
    }
    if (!between(a.odometerKm, 0, 2e6) || !between(distance, 10, 950) || !rows.length ||
        !between(a.socEndPct, 0, 100) || !between(b.socStartPct, 0, a.socEndPct - 10) ||
        !rows.every(r => plausible(r) && !r.gapCount) ||
        Math.abs(sum(rows,"distanceKm") - distance) > Math.max(2, distance * .03)) continue;
    ranges.push({ ...b, distance, from: a.date, initial: a.socEndPct });
  }
  return best(ranges, "distance");
}

export function motionIndex(data) {
  const calendar = buildCoverageCalendar(data);
  const stopped = new Set(data.quality?.stationaryDays || []);
  const days = (data.daily || []).filter(r => valid(r.date)).sort((a,b) => a.date.localeCompare(b.date));
  const active = new Set(days.filter(d => d.trips > 0 || d.distanceKm > 0).map(d => d.date));
  for (const date of active) stopped.delete(date);
  const dates = [...new Set([...calendar.days.keys(), ...stopped, ...days.map(d => d.date),
    ...(data.battery?.daily || []).map(d => d.date)])].filter(valid).sort();
  const trips = (data.trips || []).filter(t => valid(t.date));
  const parts = new Map(trips.map(t => [t.tripId, t]));
  const journeys = (data.journeys || []).filter(j => valid(j.date));
  const charges = (data.charges || []).filter(c => valid(c.date));
  const eligible = journeys.filter(j => plausible(j) && j.tripIds?.length &&
    j.tripIds.every(id => parts.has(id) && !parts.get(id).gapCount && plausible(parts.get(id))));
  const measured = eligible.filter(j => j.tripIds.every(id => reliable(parts.get(id))));
  const sources = (data.rawArchives?.length ? data.rawArchives : data.imports || []).filter(r => !r.replacedBySha256);
  const seen = new Set(), ranges = [];
  let duplicates = 0, overlaps = 0, end = -Infinity;
  for (const s of sources) {
    if (s.sha256 && seen.has(s.sha256)) { duplicates++; continue; }
    if (s.sha256) seen.add(s.sha256);
    const start = Date.parse(s.sourceStartUtc), last = Date.parse(s.sourceEndUtc);
    if (Number.isFinite(start) && last >= start) ranges.push([start,last]);
  }
  ranges.sort((a,b) => a[0]-b[0]);
  for (const [a,b] of ranges) { if (a <= end) overlaps++; end = Math.max(end,b); }
  const gaps = [];
  const boundaries = [...new Set([calendar.firstDate, ...dates, calendar.lastDate].filter(valid))].sort();
  for (let i = 1; i < boundaries.length; i++) {
    const a = boundaries[i-1], b = boundaries[i];
    if (Date.parse(b) - Date.parse(a) > day) gaps.push([shiftDay(a,1),shiftDay(b,-1)]);
  }
  const pending = new Set([...(data.quality?.pendingExposureMonths || []), ...(data.driving?.pendingConsumptionMonths || [])]);
  const quality = { stopped: stopped.size, active: active.size, gaps, ranges, overlaps, duplicates, sources: sources.length,
    incomplete: trips.filter(t => t.gapCount || !reliable(t) || !plausible(t)).length,
    energy: trips.filter(t => Number.isFinite(t.netEnergyKwh) && t.energyObservedSeconds > 0).length,
    gps: journeys.filter(j => j.gps?.available || j.gps?.segments?.length).length, pending: [...pending],
    version: data.quality?.analysisVersion, current: data.quality?.analysisVersion === ANALYSIS_VERSION && !pending.size };
  return { dates, days, trips, journeys, charges, measured, eligible, quality, stopped,
    ownership: ownershipMaps(data.ownership), health: (data.battery?.history || []).filter(r=>valid(r.date)),
    years: [...new Set(dates.map(d => d.slice(0,4)))].reverse(), months: [...new Set(dates.map(d => d.slice(0,7)))].reverse() };
}

export function recap(index, period = "") {
  const recent = period === "recent", month = period.length === 7 && !recent;
  const start = recent && index.dates.length ? shiftDay(index.dates.at(-1),-29) : null;
  const match = d => period==="all" ? true : recent ? start && d >= start : d.startsWith(period);
  const select = rows => rows.filter(r => match(r.date));
  const dates = index.dates.filter(match), days = select(index.days).filter(d => d.trips || d.distanceKm > 0);
  const trips = select(index.trips), journeys = select(index.journeys), charges = select(index.charges);
  const eligible = select(index.eligible), measured = select(index.measured);
  const efficient = measured.filter(j => j.distanceKm >= 10 && j.durationMinutes >= 8 && between(j.consumptionKwh100, 5, 50));
  const goodCharges = charges.filter(c => between(c.maxPowerKw, .5, 600) && between(c.durationMinutes,2,1440)
    && between(c.wallEnergyKwh, .5, 180) && between(c.avgPowerKw,.1,c.maxPowerKw + .1) && c.maxPowerKw <= 5*c.avgPowerKw);
  const socGroups = new Map();
  for (const c of goodCharges) {
    if (!between(c.socStartPct,0,80) || !between(c.socEndPct,c.socStartPct+20,100) || c.energyCoveragePct < 95 || !c.energyCoveragePct) continue;
    const key = [c.chargeType, c.socStartPct, c.socEndPct].join("/");
    if (!socGroups.has(key)) socGroups.set(key,[]);
    socGroups.get(key).push(c);
  }
  const group = [...socGroups.values()].filter(g => g.length >= 2).sort((a,b) => b.length-a.length)[0];
  const byMonth = new Map();
  const suspect = new Set(trips.filter(t => !plausible(t) || t.gapCount).map(t => t.date));
  const reliableDays = days.filter(d => !suspect.has(d.date) && between(d.distanceKm,.1,2000));
  for (const d of reliableDays) {
    const key = d.date.slice(0,7);
    byMonth.set(key, {date:key,distanceKm:(byMonth.get(key)?.distanceKm || 0)+d.distanceKm});
  }
  // Use measured segment peaks, never combine extrema recorded at different times.
  const journeyByTrip = new Map(journeys.flatMap(j => (j.tripIds || []).map(id => [id,j])));
  const samples = trips.filter(t => plausible(t) && !t.gapCount && t.durationMinutes >= .5)
    .map(t => {
      const parent = journeyByTrip.get(t.tripId);
      return {...t, journeyId:parent?.journeyId, journeyDate:parent?.date};
    });
  const forces = samples.flatMap(t => ["maxAccelerationG","maxBrakingG","maxLateralG"]
    .filter(axis=>between(t[axis],.001,1.6)).map(axis=>({...t,axis,g:t[axis]})));
  const records = {
    speed: best(samples.filter(t=>between(t.maxSpeedKmh,1,220)),"maxSpeedKmh"),
    sprint: best(samples.filter(t=>t.maxSpeedKmh>=100 && between(t.zeroToHundredSeconds,2,30)),"zeroToHundredSeconds",-1),
    force: best(forces,"g"),
    day: best(reliableDays,"distanceKm"),
    longest: best(eligible,"distanceKm"),
    duration: best(eligible,"durationMinutes"),
    efficient: efficient.length >= 2 ? best(efficient,"consumptionKwh100",-1) : null,
    peak: best(goodCharges,"maxPowerKw"),
    fast: group && best(group,"durationMinutes",-1),
    regen: best(measured.filter(j => between(j.regeneratedKwh,.01,100) && j.regeneratedKwh <= j.distanceKm),"regeneratedKwh"),
    range: measuredRange(charges, trips),
    month: !month && byMonth.size > 1 ? best([...byMonth.values()],"distanceKm") : null,
  };
  const expected = period==="all" && dates.length ? 1+(Date.parse(dates.at(-1))-Date.parse(dates[0]))/day
    : month ? new Date(Date.UTC(+period.slice(0,4), +period.slice(5), 0)).getUTCDate()
    : period.length === 4 ? (Date.UTC(+period+1,0,1)-Date.UTC(+period,0,1))/day : null;
  const byDate = new Set(reliableDays.map(d => d.date));
  const complete = dates.length === expected && dates.at(-1) < new Date().toLocaleDateString("sv-SE") && dates.every(d => index.stopped.has(d) || byDate.has(d));
  const distance = sum(days,"distanceKm"), seconds = sum(days,"drivingSeconds");
  // Totals use complete paired intervals. The looser threshold only ranks individual records.
  const allEnergy = trips.length && trips.every(r => reliable(r) && r.energyCoveragePct === 100)
    && trips.length === sum(days,"trips");
  const net = allEnergy ? sum(trips,"netEnergyKwh") : null;
  const capacity = select(index.health).filter(h => between(h.rollingCapacityKwh,45,100)).sort((a,b) => a.date.localeCompare(b.date));
  const costs = chargingCosts(charges,index.ownership);
  if (charges.some(row => row.energyCoveragePct !== 100)) costs.unitRate = null;
  return { period, dates, days, expected, complete, journeys:journeys.length, charges:charges.length, distance, seconds,
    variant:vehicleVariant(index.ownership.ownership.vehicleProfile?.variantId),
    currency:costs.unitRate?.currency || (costs.totals.size===1 ? [...costs.totals.keys()][0] : index.ownership.activeTariff?.currency) || "EUR",
    records, costs, ac:charges.filter(c=>c.chargeType==="AC").length, dc:charges.filter(c=>c.chargeType==="DC").length,
    used:allEnergy ? sum(trips,"energyUsedKwh") : null, regen:allEnergy ? sum(trips,"regeneratedKwh") : null,
    net, consumption:net != null && distance > 0 ? 100*net/distance : null,
    capacity:capacity.length >= 4 && capacity[2].date !== capacity.at(-1).date ? [capacity[2],capacity.at(-1)] : null,
    weekend:days.filter(d => [0,6].includes(new Date(d.date).getUTCDay())).length };
}

export function previousMonth(index, current) {
  if (!current.complete || current.period.length !== 7) return null;
  const before = recap(index,shiftDay(current.period+"-01",-1).slice(0,7));
  return before.complete && before.distance > 0 && current.distance > 0 ? before : null;
}

export function sameMonthLastYear(index, current) {
  if (!current.complete || current.period.length !== 7 || !(current.distance>0)) return null;
  const previous = recap(index, (Number(current.period.slice(0,4))-1)+current.period.slice(4));
  return previous.complete && previous.distance > 0 ? previous : null;
}

export function fuelComparison(summary, litres, price) {
  const rate = summary.costs.unitRate;
  if (summary.costs.totals.size > 1) return {reason:"mixed"};
  if (!summary.complete || !(summary.distance > 0)) return {reason:"period"};
  if (!between(summary.net,0,1e7)) return {reason:"trips"};
  if (!summary.charges || summary.costs.priced !== summary.charges) return {reason:"prices"};
  if (!rate) return {reason:"energy"};
  if (!between(litres,.1,100) || !between(price,.01,1000)) return {reason:"inputs"};
  const fuelCost = summary.distance * litres * price / 100;
  const drivingCost = summary.net * rate.amount;
  const delta = fuelCost - drivingCost;
  return {currency:rate.currency, fuelCost, drivingCost, amount:Math.abs(delta)<.005 ? 0 : delta};
}

export function savings(summary, litres, price) {
  const result = fuelComparison(summary, litres, price);
  return result.reason ? null : {currency:result.currency, amount:result.amount};
}

// Use the device calendar rather than UTC or the most recent import.
export function calendarDate(now = new Date()) {
  const pad = x => String(x).padStart(2,"0");
  return now.getFullYear()+"-"+pad(now.getMonth()+1)+"-"+pad(now.getDate());
}

export function onThisDay(index, today = calendarDate()) {
  if (!valid(today)) return [];
  return index.days.filter(d => d.date < today && d.date.slice(4)===today.slice(4)
    && !d.gapCount && (between(d.distanceKm,.1,2000) || d.charges>0))
    .reverse().map(d => ({
      date:d.date, distance:between(d.distanceKm,.1,2000)?d.distanceKm:null,
      journeys:d.journeys, charges:d.charges,
      net:d.trips>0 && Number.isFinite(d.netEnergyKwh) ? d.netEnergyKwh : null
    }));
}

export function achievements(index, summary, fuel) {
  const result = [];
  function track(kind, rows, targets, amount) {
    let total=0;
    const start=result.length;
    for(const target of targets) result.push({kind,target});
    let next=start;
    for (const row of rows) {
      total+=amount(row);
      while(next<result.length && total>=result[next].target) result[next++].date=row.date;
    }
    for (const item of result.slice(start)) item.total=total;
  }
  const ordered=rows=>[...rows].sort((a,b)=>a.date.localeCompare(b.date));
  const trips=ordered(index.trips.filter(t=>!t.gapCount && plausible(t)));
  track("distance",trips,[1000,10000,25000,40075,50000],t=>t.distanceKm);
  track("journeys",ordered(index.eligible),[100,1000],()=>1);
  const energy=trips.filter(t=>t.energyCoveragePct===100 && between(t.regeneratedKwh,0,Math.min(100,t.distanceKm)));
  if (energy.length) track("energy",energy,[1000],t=>t.regeneratedKwh);
  const first=index.dates[0], last=index.dates.at(-1);
  if(first){
    const year=Number(first.slice(0,4))+1;
    const anniversary=year+(first.endsWith("-02-29")?"-03-01":first.slice(4));
    result.push({kind:"year",target:(Date.parse(anniversary)-Date.parse(first))/day,
      total:(Date.parse(last)-Date.parse(first))/day,date:index.dates.find(d=>d>=anniversary)});
  }
  const estimate=savings(summary,Number(fuel.litres),Number(fuel.price));
  if(estimate?.currency==="EUR") result.push({kind:"saving",target:1000,total:estimate.amount,
    date:estimate.amount>=1000?last:null});
  return result;
}
