import { speedUnit, speedValue, consumptionUnit, consumptionValue, distanceUnit, distanceValue } from "./units.js";
import { savings } from "./motion.js";

export function language(locale, system) {
  const say = (pt,en) => locale === "pt-PT" ? pt : en;
  const n = (v, digits=1) => v.toLocaleString(locale,{maximumFractionDigits:digits});
  const date = d => new Date(d.length === 7 ? d+"-01" : d).toLocaleDateString(say("pt-PT","en-GB"),
    {timeZone:"UTC", month:"short", year:"numeric", day:d.length === 7 ? undefined : "numeric"});
  const distance = v => n(distanceValue(v,system))+" "+distanceUnit(system);
  const consumption = v => consumptionValue(v,system) == null ? null : n(consumptionValue(v,system),2)+" "+consumptionUnit(system);
  const minutes = v => v < 60 ? n(v,1)+" min" : Math.floor(Math.round(v)/60)+" h"+
    (Math.round(v)%60 ? " "+Math.round(v)%60+" min" : "");
  const money = (v,c) => v.toLocaleString(locale,{style:"currency",currency:c});
  return {say,n,date,distance,consumption,minutes,money,system};
}

export function recordsFor(s, fmt) {
  const {say,n,date,distance,consumption,minutes} = fmt;
  const labels = {
    speed:say("Velocidade máxima","Top speed"),
    sprint:say("0–100 km/h estimado","Estimated 0–100 km/h"),
    force:say("Força G máxima por eixo","Peak G-force by axis"),
    day:say("O dia mais longo","Biggest driving day"), month:say("O mês com mais estrada","Busiest month"),
    longest:say("A viagem mais longa","Longest journey"), duration:say("Mais tempo em viagem","Longest duration"),
    efficient:say("A viagem mais eficiente","Most efficient journey"), regen:say("Mais energia recuperada","Most recovered energy"),
    range:say("Distância entre cargas","Distance between charges"), peak:say("Pico de carregamento","Peak charging power"),
    fast:say("Carga mais rápida no mesmo intervalo","Fastest charge over the same interval")
  };
  return Object.entries(s.records).flatMap(([key,r]) => {
    if (!r) return [];
    const value = () => {
      switch(key) {
        case "speed": return n(speedValue(r.maxSpeedKmh,fmt.system))+" "+speedUnit(fmt.system);
        case "sprint": return n(r.zeroToHundredSeconds,2)+" s";
        case "force": return n(r.g,3)+" g";
        case "duration": case "fast": return minutes(r.durationMinutes);
        case "efficient": return consumption(r.consumptionKwh100);
        case "regen": return n(r.regeneratedKwh,2)+" kWh";
        case "peak": return n(r.maxPowerKw)+" kW";
        case "range": return distance(r.distance);
        default: return distance(r.distanceKm);
      }
    };
    const soc = Number.isFinite(r.socStartPct) && Number.isFinite(r.socEndPct) ? " · "+n(r.socStartPct)+" → "+n(r.socEndPct)+"%" : "";
    const axis = {maxAccelerationG:say("aceleração","acceleration"),maxBrakingG:say("travagem","braking"),maxLateralG:say("lateral","cornering")};
    const context = r.tripId ? date(r.date)+" · "+(axis[r.axis] || distance(r.distanceKm)) : key==="range" ? date(r.from)+" → "+date(r.date)+" · "+n(r.initial)+" → "+n(r.socStartPct)+"%"
      : date(r.date)+(r.chargeId ? " · "+r.chargeType+soc : r.journeyId ? " · "+(key==="longest" ? minutes(r.durationMinutes) : distance(r.distanceKm))
      : key==="day" ? " · "+minutes(r.drivingSeconds/60) : " · "+say("distância observada","observed distance"));
    let comparison;
    if (key==="sprint" && s.variant?.sprintSeconds) {
      const ref=s.variant.sprintSeconds;
      const delta=Math.round((r.zeroToHundredSeconds-ref)*100)/100;
      const difference=delta===0 ? say("igual","equal") : n(Math.abs(delta),2)+" s "+
        (delta<0?say("mais rápido","faster"):say("mais lento","slower"));
      comparison="XPENG "+s.variant.model+" "+s.variant.generation+" "+s.variant.variant+" (DE) · "+n(ref)+" s · "+difference;
    }
    return [{key, title:labels[key],value:value(),note:context,source:r,comparison}];
  });
}

export function storyCards(s, previous, fmt, fuel = {}) {
  const {say,n,date,distance,consumption,minutes,money} = fmt;
  const cards = [];
  const add = (title,value,note,extra={}) => cards.push({title,value,note,...extra});
  const driving = s.distance > 0;
  const duration = s.seconds != null ? minutes(s.seconds/60) : "";
  const count = say("Viagens","Journeys")+" · "+n(s.journeys);
  const efficiency = s.consumption != null && consumption(s.consumption);
  if (driving) {
    add(s.period==="all"?say("Desde a primeira leitura","Since your first reading"):say("O teu caminho","Your road so far"),distance(s.distance),count+"   /   "+duration);
    if (s.distance >= 400) add(say("Do equador terrestre","Of Earth’s equator"),n(100*s.distance/40075,2)+"%",
      say("Uma volta tem cerca de ","One lap is about ")+distance(40075));
    if (s.days.length >= 5) add(say("Dias de condução ao fim de semana","Weekend share of driving days"),n(100*s.weekend/s.days.length,0)+"%",
      say("dos dias ao volante foram ao fim de semana.","of your driving days fell on weekends.")+" "+say("Dias de condução","Driving days")+" · "+n(s.days.length));
  }
  if (previous) {
    const delta = (s.distance/s.days.length)/(previous.distance/previous.days.length)*100-100;
    add(say("Distância diária vs. mês anterior","Daily distance vs. last month"),(delta>0?"+":"")+n(delta)+"%",
      say("Por dia de condução · ","Per driving day · ")+date(previous.period)+" → "+date(s.period)+" · "+distance(previous.distance/previous.days.length)+" → "+distance(s.distance/s.days.length));
  }
  const highlights = recordsFor(s,fmt);
  if (s.days.length >= 7 && s.distance>0) {
    const weekdays=Array(7).fill(0);
    for(const d of s.days) weekdays[(new Date(d.date).getUTCDay()+6)%7]+=d.distanceKm;
    const peak=Math.max(...weekdays);
    if(weekdays.filter(km=>km===peak).length===1) {
      const label=new Date(Date.UTC(2024,0,1+weekdays.indexOf(peak))).toLocaleDateString(say("pt-PT","en"),{timeZone:"UTC",weekday:"long"});
      add(say("Mais distância à semana","Your busiest weekday"),label,distance(peak)+say(" no total"," in total"),{weekdays});
    }
  }
  cards.push(...highlights.filter(r => ["longest","day","month","efficient","peak","fast","range"].includes(r.key)));
  if (efficiency) add(say("O teu consumo","Driving efficiency"),efficiency,previous?.consumption > 0 ?
    date(previous.period)+" · "+consumption(previous.consumption) : say("Energia líquida por distância percorrida","Based on net energy and distance"));
  if (s.used != null) add(say("Energia em movimento","Energy in motion"),n(s.used)+" kWh",say("Consumo bruto em viagem","Gross energy while driving"));
  if (s.regen != null) add(say("De volta à bateria","Back to the battery"),n(s.regen,2)+" kWh",
    s.regen>0 && s.consumption>0 ? "≈ "+distance(100*s.regen/s.consumption)+say(" ao teu consumo médio"," at your average consumption") : say("Regeneração medida","Measured regeneration"));
  if (s.charges) {
    add(say("Carregamentos","Charging sessions"),n(s.charges),"AC · "+n(s.ac)+"     DC · "+n(s.dc)+say("  (tipo estimado)","  (estimated type)"));
    for (const [currency,cost] of s.costs.totals)
      add(say("Custo estimado de carga","Estimated charging cost"),money(cost,currency),
        say("Sessões com preço","Priced sessions")+" · "+[...s.costs.costs.values()].filter(c => c.currency===currency).length+"/"+s.charges,{private:true});
    const saving = savings(s, Number(fuel.litres), Number(fuel.price));
    if (saving) add(saving.amount<0 ? say("Custo adicional estimado","Estimated extra cost") : say("Poupança estimada","Estimated savings"),money(Math.abs(saving.amount),saving.currency),
      say("Comparação com combustível ao custo médio por kWh entregue.","Fuel comparison at the mean cost per delivered kWh."),{private:true});
  }
  if (driving && s.costs.totals.size<=1 && fuel.litres>=.1 && fuel.litres<=100 && fuel.price>=.01 && fuel.price<=1000) {
    add(say("Combustível equivalente","Equivalent fuel cost"),money(s.distance*fuel.litres*fuel.price/100,s.currency),
      n(Number(fuel.litres),2)+" L/100 km · "+money(Number(fuel.price),s.currency)+"/L",{private:true});
  }
  if (s.capacity) {
    const [a,b] = s.capacity;
    add(say("Capacidade estimada","Estimated capacity"),n(a.rollingCapacityKwh)+" → "+n(b.rollingCapacityKwh)+" kWh",
      date(a.date)+" → "+date(b.date)+say(" · Mediana de três cargas"," · Three-charge median"));
  }
  if (cards.length) add(say("A tua história","Your driving story"),driving ? distance(s.distance) : n(s.charges)+" "+say("cargas","charges"),
    [count,duration,efficiency,s.charges ? say("Cargas","Charges")+" · "+n(s.charges) : ""].filter(Boolean).join("   /   "),{summary:true});
  return cards;
}

// Only the period, metric and translated labels reach the canvas. Never capture the page.
export function exportMotion(card, period, partial) {
  const height=1350;
  if (card.private || !/^\d{4}([-–]\d{2}|–\d{4})?$/.test(period)) return;
  const canvas = document.createElement("canvas");
  canvas.width=3240; canvas.height=height*3;
  const ctx=canvas.getContext("2d");
  ctx.scale(3,3);
  const gradient=ctx.createLinearGradient(0,0,1080,height);
  gradient.addColorStop(0,"#071f23"); gradient.addColorStop(1,"#135c56");
  ctx.fillStyle=gradient; ctx.fillRect(0,0,1080,height);
  const line=(str,y,size,color="#f7fffc")=>{
    ctx.font="600 "+size+"px system-ui";
    ctx.fillStyle=color; ctx.fillText(str,80,y,920);
  };
  line("XPENG Analytics   /   "+period,130,44,"#81f1c2");
  line(card.title,height*.32,61);
  line(card.value,height*.47,132);
  if (card.summary) card.note.split("   /   ").forEach((v,i)=>line(v,height*.54+i*height*.056,44));
  for(let i=0;i<34;i++){
    ctx.beginPath(); ctx.moveTo(-20,height*.86+i*7);
    ctx.bezierCurveTo(340,height*.73+i*8,720,height*1.08-i*8,1120,height*.77+i*6);
    ctx.strokeStyle="rgba(129,241,194,"+(.2+i*.018)+")";ctx.lineWidth=2;ctx.stroke();
  }
  line(partial,190,34);
  canvas.toBlob(blob=>{
    if(!blob) return;
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob); a.download="XPENG-"+period+".png"; a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  });
}

export function memoriesFor(rows,fmt) {
  const {say,date,distance,n}=fmt;
  return rows.map(r=>({
    memory:true, title:date(r.date),
    value:r.distance!=null?distance(r.distance):say("Cargas","Charges")+" · "+n(r.charges),
    note:[r.journeys>0 && say("Viagens","Journeys")+" · "+n(r.journeys),
      r.net!=null && n(r.net,2)+" kWh "+say("líquidos","net"),
      r.distance!=null && r.charges>0 && say("Cargas","Charges")+" · "+n(r.charges)]
      .filter(Boolean).join("   /   ")
  }));
}

export function milestoneCards(items,fmt) {
  const {say,n,distance,date,money}=fmt;
  const titles={
    distance:say("Distância percorrida","Distance driven"),
    journeys:say("Viagens concluídas","Journeys completed"),
    energy:say("Energia regenerada","Energy recovered"),
    year:say("Um ano de histórico","One year of history"),
    saving:say("Poupança estimada","Estimated savings")
  };
  return items.map(({kind,target,total,date:when})=>{
    const format=v=>kind==="distance"?distance(v):kind==="energy"?n(v)+" kWh":kind==="year"?n(v)+say(" dias"," days"):
      kind==="saving"?money(v,"EUR"):n(v);
    return {title:target===40075?say("Uma volta ao equador","Once around the equator"):titles[kind],
      value:format(target),progress:Math.max(0,Math.min(1,total/target)),when,private:kind==="saving",
      note:when?(kind==="saving"?say("Estimativa até ","Estimate through "):say("Alcançado em ","Reached on "))+date(when):
        format(total)+" / "+format(target)};
  });
}
