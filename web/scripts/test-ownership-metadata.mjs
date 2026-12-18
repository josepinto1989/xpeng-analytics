import assert from "node:assert/strict";
import { chargeCostBreakdown, chargeEstimatedCost, ownershipMaps, upsertChargeCategory, upsertChargeCost, upsertJourneyDetails, upsertJourneyLabel, upsertReminder, validateOwnershipMetadata } from "../src/ownership-metadata.js";
import { journeySuggestions, reminderState } from "../src/ownership-intelligence.js";
import { buildChargingCsv, buildJourneysCsv, buildOwnershipCsv } from "../src/ownership-export.js";
import { resolvedVehicleProfile } from "../src/vehicle-catalog.js";

let ownership=validateOwnershipMetadata();
ownership=validateOwnershipMetadata({...ownership,vehicleProfile:{variantId:"g6-2025-long"}});
assert.equal(resolvedVehicleProfile(ownership.vehicleProfile).usableCapacityKwh,80);
ownership=upsertJourneyLabel(ownership,"journey-1","business");
ownership=upsertJourneyDetails(ownership,"journey-1",{origin:"Home",destination:"Office",purpose:"Client meeting",comment:"Parking included"});
ownership=upsertChargeCategory(ownership,"charge-1","home");
ownership=validateOwnershipMetadata({...ownership,tariffs:[{id:"home",name:"Home time of use",pricePerKwh:.28,offPeakPricePerKwh:.14,model:"time",peakStartHour:17,peakEndHour:22,category:"home",currency:"EUR"}],activeTariffId:"home"});
const maps=ownershipMaps(ownership);
assert.equal(maps.journeys.get("journey-1").kind,"business");
assert.equal(maps.charges.get("charge-1").category,"home");
assert.equal(maps.journeys.get("journey-1").origin,"Home");
const localTimestamp=(hour)=>new Date(2026,9,2,hour,0,0).toISOString();
assert.ok(Math.abs(chargeEstimatedCost({wallEnergyKwh:20,startedAtUtc:localTimestamp(20)},maps.activeTariff)-5.6)<1e-9,"time-of-use pricing must use the same local hour shown in the interface");
assert.ok(Math.abs(chargeEstimatedCost({wallEnergyKwh:20,startedAtUtc:localTimestamp(23)},maps.activeTariff)-2.8)<1e-9,"off-peak pricing must use the browser-local session hour");
ownership=upsertChargeCost(ownership,"charge-1",{manualCost:4.25});
assert.equal(chargeCostBreakdown({chargeId:"charge-1",wallEnergyKwh:20},ownership).cost,4.25);
ownership=upsertReminder(ownership,{id:"service",type:"maintenance",title:"Annual service",dueDate:"2026-11-20",dueOdometerKm:20000});
assert.equal(reminderState(ownership.reminders[0],{today:"2026-11-02",odometerKm:19500}),"soon");
const suggestions=journeySuggestions({journeyId:"journey-2",distanceKm:42,durationMinutes:35,startedAtUtc:"2026-10-08T08:15:00Z"},[{journeyId:"journey-1",distanceKm:42,durationMinutes:35,startedAtUtc:"2026-10-01T08:12:00Z"}],ownership);
assert.equal(suggestions.origins[0]?.value,"Home");
const csv=buildOwnershipCsv({ownership,journeys:[{journeyId:"journey-1",date:"2026-10-01",distanceKm:42,durationMinutes:35}],charges:[{chargeId:"charge-1",date:"2026-10-02",chargeType:"AC",wallEnergyKwh:20,batteryEnergyKwh:18}]});
assert.match(csv,/business/);assert.match(csv,/home/);assert.match(csv,/Home/);assert.match(csv,/Office/);assert.match(csv,/4\.25/);assert.match(csv,/manual/);
const journeysCsv=buildJourneysCsv([{journeyId:"journey-1",date:"2026-10-01",startedAtUtc:"2026-10-01T08:00:00Z",endedAtUtc:"2026-10-01T08:35:00Z",distanceKm:42,durationMinutes:35,drivingMinutes:35,netEnergyKwh:6.3,energyUsedKwh:7,regeneratedKwh:.7,consumptionKwh100:15,maxSpeedKmh:112,tripIds:["trip-1"],gps:{points:20}}],ownership);
assert.match(journeysCsv,/average_speed_kmh/);assert.match(journeysCsv,/business/);assert.match(journeysCsv,/Client meeting/);assert.match(journeysCsv,/"true"/);
const chargingCsv=buildChargingCsv([{chargeId:"charge-1",date:"2026-10-02",startedAtUtc:"2026-10-02T21:00:00Z",endedAtUtc:"2026-10-02T23:00:00Z",chargeType:"AC",durationMinutes:120,socStartPct:30,socEndPct:70,wallEnergyKwh:20,batteryEnergyKwh:18,lossKwh:2,efficiencyPct:90,maxPowerKw:11,avgPowerKw:9}],ownership);
assert.match(chargingCsv,/soc_gain_pct/);assert.match(chargingCsv,/home/);assert.match(chargingCsv,/4\.25/);assert.match(chargingCsv,/manual/);
const safeCsv=buildJourneysCsv([{journeyId:"=HYPERLINK(\"bad\")",date:"2026-10-01"}],ownership);
assert.match(safeCsv,/"'=HYPERLINK/);
console.log("ownership metadata and CSV: ok");

const { chargeEstimatedCost: price, validateOwnershipMetadata: normalize } = await import("../src/ownership-metadata.js");
for (const [start, end, hours] of [[0, 6, [0,5]], [18,0,[18,23]]]) {
  const tariff = { id: "midnight", model: "time", peakStartHour: start, peakEndHour: end, pricePerKwh: 0.3, offPeakPricePerKwh: 0.1 };
  const saved = normalize(JSON.parse(JSON.stringify(normalize({ tariffs: [tariff] })))).tariffs[0];
  for (const hour of [start, end, ...hours, 12, 20]) {
    const expected = hours.includes(hour) || hour === start || (start === 18 && hour === 20) ? 3 : 1;
    if (price({ wallEnergyKwh: 10, startedAtUtc: new Date(2026, 5, 1, hour).toISOString() }, saved) !== expected) throw Error("Midnight tariff");
  }
}

const sampleCharge = {chargeId:"sample",wallEnergyKwh:10};
const rates = {
  tariffs:[
    {id:"old",category:"home",pricePerKwh:.2},
    {id:"new",category:"home",pricePerKwh:.3},
    {id:"work",category:"work",pricePerKwh:.12}
  ],
  activeTariffId:"new",
  chargeCategories:[{id:"sample",category:"home"}]
};
const amount = prefs => chargeCostBreakdown(sampleCharge,prefs).cost;
assert.equal(amount(rates),3);
assert.equal(amount({...rates,activeTariffId:"old"}),2);
assert.equal(amount({...rates,activeTariffId:"work"}),3);
assert.equal(amount(upsertChargeCategory(rates,"sample","work")),1.2);
assert.equal(amount(upsertChargeCost(rates,"sample",{tariffId:"old"})),2);
const override = upsertChargeCost(rates,"sample",{manualCost:" 8,50 "});
assert.equal(amount(override),8.5);
for (const invalid of ["8,50.1","-1","100001","abc"]) {
  assert.equal(amount(upsertChargeCost(override,"sample",{manualCost:invalid})),8.5);
}
assert.equal(amount(upsertChargeCost(override,"sample",{manualCost:"0,00"})),0);
assert.equal(amount(upsertChargeCost(override,"sample",{manualCost:""})),3);
console.log("Tariff priority, manual overrides and decimal separators passed.");
