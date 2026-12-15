import assert from "node:assert/strict";
import { fixture } from "./synthetic-vehicle-fixture.mjs";
import { ExportFileBuilder, createStoredZip } from "../src/engine/csv-export.js";
import * as E from "../src/engine/native-engine.js";
import { summarisePeriod } from "../src/period-comparison.js";
import { softwareImpact } from "../src/personal-ev-analytics.js";
import { chargeEstimatedCost } from "../src/ownership-metadata.js";

function csv(name,lines){const b=new ExportFileBuilder('driving_'+name+'.csv');b.appendText(lines.join('\n'));return b.finish()}
function archive({missing=false, model='G6',base=Date.UTC(2026,2,29,0,50)/1000}={}){
 const op=['timer,vmodel,esp_vehspd,cdcu_totalodometer'],en=['timer,vmodel,bms_battvolt,bms_battcurr,ldcu_chrgpwr,ldcu_bms_soc_disp,bms_batttempmax_gb'],status=['timer,vmodel,ldcu_tpmsprfl'];
 for (const [offset,duration,speed,amps,charge,soc,temp] of [[0,1200,60,30,0,10,0],[5400,600,90,-10,0,90,40],[10800,1800,0,-225,100,20,20],[18000,1800,0,-25,11,45,20]]){
  for(let i=0;i<=duration;i++){
   const k=`${base+i+offset},${model},`;
   op.push(k+speed+','+(1000+speed*i/3600));en.push(k+`400,${missing===true || (missing==='partial' && i===60)?'':missing==='zero'?0:amps},${charge},${soc+(charge===100?i/30:0)},${temp}`);status.push(k+'250')
  }
 }
 return createStoredZip([csv('operation',op),csv('power_energy',en),csv('status',status)])
}

const add = async (state, speed, stamp) => (await E.importArchive(state,
  fixture(speed,42,Date.parse(stamp)/1000,{chargeSeconds:300}), "only-test.zip")).state;
const reopen = async state => E.importHistory(await E.exportHistory(state));
for (const zone of ["Europe/Lisbon", "UTC", "Asia/Kathmandu", "America/St_Johns"]) {
  process.env.TZ = zone;
  const state = await add(await add(E.emptyState(),60,"2026-04-30T23:10:00Z"),80,"2026-05-01T10:00:00Z");
  const data = (await reopen(state)).snapshot;
  assert.equal(data.daily.reduce((sum,row) => sum + row.distanceKm, 0),7);
  assert.equal(data.overview.distanceKm,7);
  assert.equal(softwareImpact(data,"2026-04-29",7,80).after.distanceKm,7);
  if (zone === "Europe/Lisbon") assert.deepEqual(data.daily.map(d=>[d.date,d.distanceKm]),[["2026-05-01",7]]);
  for (const date of ["2026-04-30","2026-12-31","2026-03-28","2026-10-24"]) {
    const restored = await reopen(await add(E.emptyState(),60,date+"T23:57:30Z"));
    const { trips, journeys, daily } = restored.snapshot;
    assert.equal(trips.length,1);
    assert.equal(trips[0].distanceKm,3);
    assert.equal(trips[0].durationMinutes,3);
    assert.equal(daily[0].drivingHours,.05);
    const details = await E.loadRecordDetails(restored,{ journeyIds:[journeys[0].journeyId] });
    assert.equal(details.trips[0].tripId,trips[0].tripId);
    assert(details.trips[0].series.length);
    const charge = await reopen(await add(E.emptyState(),60,date+"T23:53:00Z"));
    const { charges } = charge.snapshot;
    assert.equal(charges.length,1);
    assert.equal(charges[0].durationMinutes,5);
    assert.equal((await E.loadRecordDetails(charge,{ chargeIds:[charges[0].chargeId] })).charges.length,1);
  }
  console.log(zone,"month, year, record details and charging passed");
}
process.env.TZ = "Europe/Lisbon";
for (const missing of [true, "partial", "zero", false]) {
  const state = await reopen((await E.importArchive(E.emptyState(),archive({ missing }), "test.zip")).state);
  const { trips, charges, daily, overview, journeys } = state.snapshot;
  const incomplete = missing === true || missing === "partial";
  for (const row of [...trips,...charges]) {
    assert.equal(row.energyCoveragePct < 100,incomplete);
    if (missing === "partial") assert(row.energyCoveragePct > 0);
  }
  for (const row of [...trips,...daily,...journeys,overview]) {
    if (incomplete || missing === "zero") assert.equal(row.netEnergyKwh,incomplete ? null : 0);
  }
  for (const row of charges) {
    assert(row.wallEnergyKwh > 0);
    if (incomplete || missing === "zero") assert.equal(row.efficiencyPct,incomplete ? null : 0);
  }
  assert.equal(overview.chargeEfficiencyPct === null,incomplete);
  assert.equal(overview.consumptionKwh100 === null,incomplete);
  if (missing === false) {
    const t = { id:"t", pricePerKwh:.3, model:"time", peakStartHour:0, peakEndHour:6, offPeakPricePerKwh:.1 };
    const rt = await reopen(E.setOwnershipMetadata(state,{ tariffs:[t] }));
    assert.equal(chargeEstimatedCost({wallEnergyKwh:10,startedAtUtc:new Date(2026,1,1,20).toISOString()},rt.ownership.tariffs[0]),1);
  }
}
const op=["timer,vmodel,esp_vehspd"], en=["timer,vmodel,bms_battvolt,bms_battcurr,ldcu_chrgpwr"], status=["timer,vmodel,ldcu_tpmsprfl"];
for(let day=1;day<=30;day++) for(const hour of [8,17]) for(let i=0;i<=1200;i+=10) {
  const key = Date.UTC(2026,5,day,hour)/1000+i+",G6,";
  op.push(key+"60");en.push(key+"400,10,0");status.push(key+"250");
}
const June = createStoredZip([csv("operation",op),csv("power_energy",en),csv("status",status)]);
const restoredJune = await reopen((await E.importArchive(E.emptyState(),June,"month.zip")).state);
const { daily: days, trips: juneTrips, telemetry } = restoredJune.snapshot;
const replay = await E.loadRecordDetails(restoredJune, { tripIds: juneTrips.map(t => t.tripId) });
const byId = new Map(replay.trips.map(t => [t.tripId, t.series]));
const detailed = juneTrips.flatMap(t => byId.get(t.tripId));
assert(detailed.length > 1200);
const step = (detailed.length - 1) / 1199;
assert.deepEqual(telemetry, Array.from({ length: 1200 }, (_, i) => detailed[Math.round(i * step)]));
assert.equal(days.length,30);
assert(days.every(day => day.drivingSeconds===2400));
assert.equal(summarisePeriod({daily:days}).drivingHours,20);
assert.equal(summarisePeriod({daily:days},"2026-06-07","2026-06-09").drivingHours,2);
console.log("Missing, partial, measured zero, DST, 20 h/30 days, partial period and midnight round trip passed");

// Two measured minutes at 60 km/h, with a logging gap in between.
// The gap adds neither distance nor energy. A missing current inside
// either measured minute must still invalidate the energy.
for (const amps of [30, 0, -30, null]) {
  const operation = [op[0]], power = [en[0]], tyres = [status[0]];
  for (const offset of [0, 121]) for (let i = 0; i <= 60; i++) {
    const key = Date.UTC(2026, 0, 12, 12) / 1000 + offset + i + ",G6,";
    operation.push(key + "60");
    power.push(key + "400," + (amps ?? (i === 30 ? "" : 30)) + ",0");
    tyres.push(key + "250");
  }
  const zip = createStoredZip([csv("operation", operation), csv("power_energy", power), csv("status", tyres)]);
  const { state } = await E.importArchive(E.emptyState(), zip, "gap.zip");
  const expected = amps === null ? null : amps / 75;
  const check = ({ trips, daily, journeys, activity }) => {
    assert.equal(trips.length, 1);
    assert.equal(daily[0].gapCount, 1);
    assert(trips[0].energyCoveragePct < 100);
    for (const row of [trips[0], daily[0], journeys[0], activity.monthly[0]]) {
      assert.equal(row.distanceKm, 2);
      assert.equal(row.netEnergyKwh, expected);
    }
  };
  check(state.snapshot);
  check((await reopen(state)).snapshot);
  if (amps === 30) {
    const stale = state.shards[0].summary;
    delete stale.quality.intervalVersion;
    stale.trips[0].netEnergyKwh = stale.daily[0].netEnergyKwh = null;
    check((await reopen(state)).snapshot);
  }
}
console.log("Compact telemetry, measured intervals, missing current and old index migration passed");

// Two adjacent UTC months, less than 26 hours apart, with no shared day
// or active event. Count physical reads instead of timing a CI machine.
const winter = await add(await add(E.emptyState(), 60, "2026-01-31T16:00:00Z"), 80, "2026-02-01T04:00:00Z");
assert.equal(winter.shards.length, 2);
for (const shard of winter.shards) delete shard.summary.quality.intervalVersion;
let reads = 0;
class CountedBlob extends Blob {
  slice(...args) { return new CountedBlob([super.slice(...args)]); }
  arrayBuffer() { reads++; return super.arrayBuffer(); }
}
const migrated = await E.importHistory(new CountedBlob([await E.exportHistory(winter)]));
assert.equal(migrated.snapshot.daily.length, 2);
assert.equal(migrated.snapshot.overview.distanceKm, 7);
assert.equal(reads, 2 + 2 * winter.shards.length, "Header, manifest, and each summary and payload once");
console.log("Disjoint months reuse verified bytes without repeated file reads");
