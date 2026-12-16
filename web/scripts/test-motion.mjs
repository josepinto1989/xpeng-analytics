import assert from "node:assert/strict";
import {TARIFF_CURRENCIES, OWNERSHIP_COST_TYPES, validateOwnershipMetadata} from "../src/ownership-metadata.js";
import {ownershipCostSummary} from "../src/ownership-intelligence.js";
import {ownerFixture} from "./owner-fixture.mjs";
import {exportHistory, importHistory, setOwnershipMetadata} from "../src/engine/native-engine.js";
import {fuelComparison,achievements,onThisDay,calendarDate,sameMonthLastYear,motionIndex,recap,previousMonth,savings} from "../src/motion.js";
import {memoriesFor,milestoneCards,language,recordsFor,storyCards} from "../src/motion-story.js";
import {shiftDay} from "../src/dashboard-metrics.js";

const fmt=language("en","imperial");
const empty=recap(motionIndex({}));
assert.deepEqual(storyCards(empty,null,fmt),[]);
const days=Array.from({length:60},(_,i)=>shiftDay("2024-01-01",i));
const trips=days.map((date,i)=>({date,tripId:String(i),startedAtUtc:date+"T10:00:00Z",endedAtUtc:date+"T11:00:00Z",
  distanceKm:50, durationMinutes:60, energyCoveragePct:100, energyObservedSeconds:3600, netEnergyKwh:9,energyUsedKwh:10,regeneratedKwh:1}));
const journeys=trips.map(t=>({...t,journeyId:"j"+t.tripId,tripIds:[t.tripId],consumptionKwh100:18}));
const charges=days.map((date,i)=>({date,chargeId:"c"+i,chargeType:"AC",odometerKm:i*50,startedAtUtc:date+"T12:00:00Z",endedAtUtc:date+"T14:00:00Z",
  socStartPct:30,socEndPct:50,wallEnergyKwh:20,batteryEnergyKwh:18,durationMinutes:i===50?110:120,energyCoveragePct:100,maxPowerKw:11,avgPowerKw:10}));
const daily=trips.map(t=>({date:t.date,distanceKm:50,drivingSeconds:3600,trips:1}));
const data={daily,trips,journeys,charges,ownership:{activeTariffId:"a",tariffs:[{id:"a",name:"Free",currency:"EUR",pricePerKwh:0}]},
 imports:[{sha256:"x",sourceStartUtc:days[0],sourceEndUtc:days[1]},{sha256:"x"},{sha256:"y",sourceStartUtc:days[1],sourceEndUtc:days[4]}]};
const index=motionIndex(data), feb=recap(index,"2024-02");
assert.equal(index.quality.duplicates,1);
assert.equal(index.quality.overlaps,1);
assert.equal(feb.distance,1450);
assert.equal(feb.seconds,29*3600);
assert.equal(feb.regen,29);
assert.equal(feb.complete,true);
assert.equal(previousMonth(index,feb).distance,1550);
assert.equal(feb.records.fast.chargeId,"c50");
assert.equal(feb.records.range.distance,50);
assert.equal(savings(feb,6,2).amount,174);
assert.equal(savings(feb,0,2),null);
assert.equal(feb.costs.totals.get("EUR"),0);
assert.ok(recordsFor(feb,fmt).find(c=>c.key==="efficient").value.endsWith("mi/kWh"));
assert.ok(storyCards(feb,null,language("pt-PT","metric")).at(-1).summary);
assert.equal(recap(index,"recent").dates.length,30);
assert.equal(recap(index,"2024").complete,false);
const without=(rows)=>rows.filter(r=>r.date!==days[42]);
const missing={daily:without(daily),trips:without(trips),charges:without(charges),journeys:without(journeys)};
const gap=motionIndex(missing);
assert.equal(previousMonth(gap,recap(gap,"2024-02")),null);
assert.deepEqual(gap.quality.gaps,[[days[42],days[42]]]);
assert.ok(recap(motionIndex({...missing,quality:{stationaryDays:[days[42]]}}),"2024-02").complete);
const marchDays=[...Array(31)].flatMap((_,i)=>[2023,2024].map(y=>({date:shiftDay(y+"-03-01",i),distanceKm:40,trips:1})));
const march=motionIndex({daily:marchDays});
assert.equal(sameMonthLastYear(march,recap(march,"2024-03")).distance,1240);
assert.equal(sameMonthLastYear(motionIndex({daily:marchDays.slice(1)}),recap(march,"2024-03")),null);
const whole=recap(index,"all");
assert.equal(whole.expected,60);
assert.equal(whole.distance,3000);
assert.equal(whole.complete,true);
assert.equal(recap(gap,"all").complete,false);
assert.equal(recap(motionIndex({}),"all").complete,false);
const marks=achievements(index,whole,{litres:7,price:1.8});
assert.equal(marks.find(m=>m.target===1000 && m.kind==="distance").date,days[19]);
assert.equal(marks.find(m=>m.kind==="journeys").date,undefined);
assert.equal(marks.find(m=>m.kind==="saving").total,378);
assert.ok(milestoneCards(marks,fmt).find(c=>c.when).value.includes("mi"));
assert.deepEqual(achievements(motionIndex({}),empty,{}).filter(m=>m.date),[]);
const memoryIndex=motionIndex({daily:[
 {date:"2020-02-29",distanceKm:12,trips:1,journeys:1,netEnergyKwh:0},
 {date:"2024-02-29",charges:1},{date:"2028-02-29",charges:2},
 {date:"2023-02-28",distanceKm:50,gapCount:1}]});
assert.deepEqual(onThisDay(memoryIndex,"2028-02-29").map(r=>r.date),["2024-02-29","2020-02-29"]);
assert.deepEqual(onThisDay(memoryIndex,"2026-02-28"),[]);
assert.deepEqual(onThisDay(memoryIndex,"2025-02-29"),[]);
assert.equal(calendarDate(new Date(2026,0,1,0,1)),"2026-01-01");
assert.match(memoriesFor(onThisDay(memoryIndex,"2028-02-29"),fmt)[1].note,/0 kWh/);
assert.equal(achievements(memoryIndex,recap(memoryIndex,"all"),{}).find(m=>m.kind==="year").date,"2023-02-28");
console.log("Lifetime coverage, achievement dates, empty history, local anniversaries and leap days passed");

trips[0].netEnergyKwh=null;
journeys[1].distanceKm=1;
journeys[2].distanceKm=9999;
journeys[3].consumptionKwh100=-1;
charges[0].maxPowerKw=1200;
const bad=recap(motionIndex(data));
assert.equal(bad.net,null);
assert.equal(bad.records.efficient.journeyId,"j4");
assert.equal(bad.records.peak.maxPowerKw,11);
assert.equal(bad.records.longest.distanceKm,50);
console.log("Motion: periods, gaps, energy, range, pricing, outliers, units and export model passed");

const performanceTrip={...trips[5],maxSpeedKmh:145,maxAccelerationG:.42,maxLateralG:.53,maxBrakingG:.49,zeroToHundredSeconds:6.44};
for(const [variantId,expected] of [["g6-2025-long","0.26 s faster"],["g9-2024-performance","2.54 s slower"],["custom",undefined]]) {
  const snapshot={trips:[performanceTrip,{...trips[6],maxSpeedKmh:215,zeroToHundredSeconds:2,gapCount:1}],
    journeys:[journeys[5]],ownership:{vehicleProfile:{variantId}}};
  const cards=recordsFor(recap(motionIndex(snapshot)),fmt);
  const sprint=cards.find(c=>c.key==="sprint");
  assert.equal(sprint.source.journeyId,"j5");
  assert.equal(sprint.source.date,days[5]);
  if(expected) assert.ok(sprint.comparison.endsWith(expected));
  else assert.equal(sprint.comparison,undefined);
  assert.equal(cards.find(c=>c.key==="force").value,"0.53 g");
  assert.equal(cards.find(c=>c.key==="speed").value,"90.1 mph");
}
for(const currency of TARIFF_CURRENCIES) {
  const ownership={...data.ownership,tariffs:[{...data.ownership.tariffs[0],currency,pricePerKwh:2}]};
  const month=recap(motionIndex({...data,ownership}),"2024-02");
  assert.equal(month.currency,currency);
  assert.equal(month.costs.totals.get(currency),1160);
}
assert.ok(storyCards(feb,null,fmt,{litres:7,price:1.8}).some(c=>c.private && c.value.includes("182.70")));
console.log("Motion performance records, manufacturer deltas, currencies and fuel passed");

const tariffs=TARIFF_CURRENCIES.map(currency=>({id:currency,name:currency,currency,pricePerKwh:.2}));
const ownershipCosts=tariffs.map(({id,currency})=>({id,currency,date:days[0],amount:8.5,kind:OWNERSHIP_COST_TYPES[0]}));
const paid={tariffs,activeTariffId:"EUR",ownershipCosts};
const monthFor=(ownership,charges=data.charges)=>recap(motionIndex({...data,ownership,charges}),"2024-02");
const result=fuelComparison(monthFor(paid),7,1.8);
// 1450 km, 261 net kWh, 580 billed kWh, 522 delivered kWh.
assert.equal(result.fuelCost,182.7);
assert.equal(result.drivingCost,58);
assert.ok(Math.abs(result.amount-124.7)<1e-9);
assert.ok(savings(monthFor(paid),7,.1).amount<0);
for(const partial of [{energyCoveragePct:99},{energyCoveragePct:null},{batteryEnergyKwh:0},{wallEnergyKwh:-1},{wallEnergyKwh:0}])
  assert.equal(savings(monthFor(paid,charges.map(c=>({...c,...partial}))),7,1.8),null);
for(const pricePerKwh of [null,""," "])
  assert.equal(validateOwnershipMetadata({tariffs:[{id:"bad",pricePerKwh}]}).tariffs.length,0);
const mixed={...paid,chargeCategories:[{id:"c31",category:"home",tariffId:"THB"},{id:"c32",category:"home",tariffId:"EUR"}]};
assert.equal(fuelComparison(monthFor(mixed),7,1.8).reason,"mixed");
const grouped=ownershipCostSummary(charges.slice(31,33),mixed);
assert.equal(grouped.cost,null);
assert.deepEqual(grouped.categories.map(c=>[c.currency,c.cost]),[["THB",4],["EUR",4]]);

const {state}=await ownerFixture();
const reopened=await importHistory(await exportHistory(setOwnershipMetadata(state,mixed)));
const edited=setOwnershipMetadata(reopened,{...reopened.ownership,activeTariffId:"THB"});
const saved=await importHistory(await exportHistory(edited));
assert.equal(saved.ownership.activeTariffId,"THB");
assert.deepEqual(saved.ownership.tariffs.map(t=>t.currency),TARIFF_CURRENCIES);
assert.deepEqual(saved.ownership.ownershipCosts.map(c=>c.currency),TARIFF_CURRENCIES);
console.log("Weighted energy costs, incomplete sessions, mixed currencies and history round trip passed");
