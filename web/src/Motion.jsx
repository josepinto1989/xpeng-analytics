import React, { useEffect, useMemo, useRef, useState } from "react";
import { Modal, Button } from "./product-design/Primitives.jsx";
import { staging, storageKey } from "./environment.js";
import { APP_VERSION } from "./version.js";
import SupportLink from "./SupportLink.jsx";
import { readPreference, savePreference } from "./dashboard-preferences.js";
import { fuelComparison, motionIndex, recap, previousMonth, sameMonthLastYear, achievements, onThisDay, calendarDate } from "./motion.js";
import { language, recordsFor, storyCards, exportMotion, milestoneCards, memoriesFor } from "./motion-story.js";
import "./motion.css";

const modes = ["year","month","all","records","quality"];
const preference = (key,values) => readPreference(key,values,null);
export const hasNews = () => preference("whats-new",[APP_VERSION]) !== APP_VERSION;

export function StoryStrip({index,fmt,open,hidden,hide}) {
  const {say,date}=fmt;
  const [offset,setOffset]=useState(0);
  const recent=useMemo(()=>recap(index,"recent"),[index]);
  const [today,setToday]=useState(()=>calendarDate());
  useEffect(()=>{
    const refresh=()=>setToday(calendarDate());
    const timer=setInterval(refresh,60000);
    window.addEventListener("focus",refresh);
    return ()=>{clearInterval(timer);window.removeEventListener("focus",refresh);};
  },[]);
  const memories=hidden?[]:memoriesFor(onThisDay(index,today),fmt);
  const recentCards=hidden || (recent.journeys<2 && recent.charges<2)?[]:
    storyCards(recent,null,fmt).filter(c=>!c.summary && !c.private);
  const start=Math.floor(Date.parse(today)/86400000)%Math.max(1,recentCards.length);
  const cards=[...memories,...recentCards.slice(start),...recentCards.slice(0,start)];
  const card=cards[offset%cards.length];
  const visible=!!card;
  return <section className="motion-strip">
    <div>{visible ? <>
      <small>{card.memory?say("Neste dia","On this day"):say("História do dia · 30 dias até ","Story of the day · 30 days to ")+date(recent.dates.at(-1))}</small>
      <div aria-live="polite"><strong>{card.title} · {card.value}</strong><span>{card.note}</span></div>
    </> : <strong>{say("A tua história ao volante","Your driving story")}</strong>}</div>
    <div className="motion-actions">
      {visible && cards.length>1 && <Button variant="quiet" onClick={()=>setOffset(i=>i+1)}>{say("Outra história","Another story")}</Button>}
      {visible && <Button variant="quiet" onClick={hide}>{say("Ocultar","Hide")}</Button>}
      <Button variant="primary" onClick={()=>open("year")}>{say("Explorar","Explore")} ↗</Button>
    </div>
  </section>;
}

function Quality({index,fmt,advanced,tools}) {
  const {quality:q,trips,journeys,dates}=index;
  const {say,date,n}=fmt;
  const stamp=v=>new Date(v).toISOString().slice(0,16).replace("T"," ");
  const metrics=[
    [say("Dias com condução","Driving days"),q.active],
    [say("Dias com imobilidade confirmada","Confirmed stationary days"),q.stopped],
    [say("Intervalos sem observações","Gaps in observations"),q.gaps.length],
    [say("Segmentos com telemetria incompleta ou suspeita","Incomplete or suspect segments"),q.incomplete+" / "+trips.length],
    [say("Segmentos com energia medida","Segments with measured energy"),q.energy+" / "+trips.length],
    [say("Viagens com GPS","Journeys with GPS"),q.gps+" / "+journeys.length],
    [say("Originais com datas conhecidas","Originals with known dates"),q.ranges.length+" / "+q.sources],
    [say("Ficheiros com datas sobrepostas","Files with overlapping dates"),q.overlaps],
    [say("Hashes RAW repetidos no registo ativo","Repeated RAW hashes in active registry"),q.duplicates],
    [say("Índices analíticos","Analytical indices"),q.current?say("Atuais","Current"):say("A verificar","Check needed")]
  ];
  return <div className="motion-copy">
    <h3>{dates.length ? date(dates[0])+" — "+date(dates.at(-1)) : say("Sem leituras","No readings")}</h3>
    <p>{say("Uma lacuna indica que não há observações suficientes. Só confirmamos imobilidade com velocidade e odómetro estáveis. Dias com outras leituras podem ficar por classificar.","A gap means insufficient observations. Only stable speed and odometer readings confirm inactivity. Days with other readings can remain unclassified.")}</p>
    <dl>{metrics.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    {!!q.gaps.length && <details><summary>{say("Ver lacunas","Inspect gaps")}</summary>{q.gaps.map(([a,b])=><p key={a}>{date(a)} — {date(b)}</p>)}</details>}
    {!!q.ranges.length && <details><summary>{say("Cobertura dos originais","Original file spans")} · UTC</summary>{q.ranges.map(([a,b],i)=><p key={i}>{i+1} · {stamp(a)} — {stamp(b)}</p>)}</details>}
    {advanced && <p>{say("Versão dos índices","Index version")} {q.version ?? "—"} · {say("Meses pendentes","Pending months")} {q.pending.join(", ") || n(0)}. {say("Os intervalos são limites dos ficheiros. Sobreposição não prova duplicação. A importação já filtra cópias idênticas.","Spans are file boundaries. Overlap does not prove duplication. Import already filters identical copies.")}</p>}
    <p>{say("Para recuperar lacunas, exporta uma cópia .xpeng e importa os ZIP ou GPX originais em Dados. Confere a cobertura antes de guardar uma nova versão. Os índices antigos são recalculados ao abrir uma cópia compatível.","To recover gaps, export a .xpeng copy and add original ZIP or GPX files in Data. Check coverage before saving another version. Older indices are rebuilt when opening a compatible copy.")}</p>
    <p><a href={import.meta.env.BASE_URL+"recovery.html"} target="_blank" rel="noreferrer">{say("Procurar cópias locais em modo de leitura","Find local copies in read-only mode")} ↗</a></p>
    <Button onClick={tools}>{say("Abrir ferramentas de dados","Open data tools")} →</Button>
  </div>;
}

function readFuel() {
  try {return JSON.parse(localStorage.getItem(storageKey("xpeng-analytics-fuel")) || "{}") || {};} catch {return {};}
}
function fuelFor(saved,currency) {
  return {litres:saved.litres??7,price:saved.prices?.[currency]??(currency==="EUR"?(saved.price??1.8):"")};
}

function Achievements({index,result,fmt}) {
  const {say}=fmt;
  const items=milestoneCards(achievements(index,result,fuelFor(readFuel(),result.currency)),fmt);
  if(!result.dates.length) return null;
  const unlocked=items.filter(m=>m.when).sort((a,b)=>b.when.localeCompare(a.when));
  const pending=items.filter(m=>!m.when).sort((a,b)=>b.progress-a.progress);
  return <details className="motion-awards">
    <summary>{say("Conquistas pessoais","Achievements")} · {unlocked.length}/{items.length}</summary>
    <p>{say("Contamos apenas registos válidos. A data indica a primeira confirmação no histórico. O ano mede o intervalo entre leituras.","Only valid records count. Dates show the first confirmation in your history. A year measures the span between readings.")}</p>
    {[...unlocked,...pending].map(m=><div className="motion-award" key={m.title+m.value}>
      <span aria-hidden="true" className={m.when?"earned":""}>{m.when?"✓":"○"}</span>
      <div><b>{m.title}</b><small>{m.note}</small>
        {!m.when && <progress aria-label={m.title+" "+m.value} max="1" value={m.progress}/>}</div>
      <strong>{m.value}</strong>
    </div>)}
  </details>;
}

function Reel({index,period,fmt,go,locale}) {
  const {say,date}=fmt;
  const [pos,setPos]=useState(0),[playing,play]=useState(false);
  const gesture=useRef(null);
  const [saved,setFuel]=useState(readFuel);
  const result=useMemo(()=>recap(index,period),[index,period]);
  const previous=useMemo(()=>previousMonth(index,result),[index,result]);
  const priorYear=useMemo(()=>sameMonthLastYear(index,result),[index,result]);
  const currency=result.currency;
  const fuel=fuelFor(saved,currency);
  const comparison=fuelComparison(result,Number(fuel.litres),Number(fuel.price));
  const reasons={
    mixed:say("Há várias moedas neste período. Escolhe um período com uma só moeda.","Multiple currencies in this period. Choose a single-currency period."),
    period:say("É preciso um período terminado, com cobertura diária e distância registada.","Choose a finished period with daily coverage and recorded distance."),
    trips:say("Falta uma medição completa da energia de condução.","Complete driving energy measurements are required."),
    prices:say("É preciso pelo menos uma carga e um preço com moeda para cada sessão.","At least one charge and a price with currency for every session are required."),
    energy:say("Faltam medições completas da energia recebida pela bateria.","Complete battery energy measurements are required for every charge."),
    inputs:say("Verifica o consumo (0,1–100) e o preço por litro (0,01–1000).","Check consumption (0.1–100) and price per litre (0.01–1000)."),
  };
  const cards=storyCards(result,previous,fmt,fuel);
  if(priorYear) cards.splice(1,0,{
    title:say("No mesmo mês do ano anterior","In this month last year"),
    value:fmt.distance(priorYear.distance),
    note:date(priorYear.period)+" → "+date(period)+" · "+fmt.distance(priorYear.distance/priorYear.days.length)+" → "+
      fmt.distance(result.distance/result.days.length)+say(" por dia de condução"," per driving day")
  });
  const all=period==="all";

  const lifetime=useMemo(()=>all?result.records:recap(index).records,[index,all,result]);
  const earned=useMemo(()=>all?achievements(index,result,fuel):[],[all,index,result,fuel.litres,fuel.price]);
  if(all && cards.length) {
    const unlocked=milestoneCards(earned,fmt)
      .filter(m=>m.when && !m.private).sort((a,b)=>b.when.localeCompare(a.when));
    if(unlocked.length) {
      const latest=unlocked[0];
      cards.splice(cards.length-1,0,{...latest,title:say("Última conquista","Latest achievement")+" · "+latest.title});
    }
  }
  const last=cards.length-1, i=Math.min(pos,last), card=cards[i];
  const jump=value=>{play(false);setPos(Math.max(0,Math.min(last,value)));};
  useEffect(()=>{
    if(!playing) return;
    if(i>=last){play(false);return;}
    const timer=setTimeout(()=>setPos(i+1),6500);
    const stop=()=>{if(document.hidden)play(false);};
    document.addEventListener("visibilitychange",stop);
    return ()=>{clearTimeout(timer);document.removeEventListener("visibilitychange",stop);};
  },[playing,i,last]);
  const {dates,complete,expected,costs}=result;
  const status=complete?say("Todos os dias observados","All days observed"):say("Período parcial","Partial period");
  if (!card) return <p>{say("Ainda não há viagens ou cargas para contar esta história.","No journeys or charges to tell this story yet.")}</p>;
  const month=period.length===7;
  const firstYear=dates[0].slice(0,4),lastYear=dates.at(-1).slice(0,4);
  const span=firstYear===lastYear?firstYear:firstYear+"–"+lastYear;
  const caption=all?say("Todo o histórico","All history")+" · "+span:period;
  return <>
    <p className="motion-span">{date(dates[0])} — {date(dates.at(-1))} · {status} ({dates.length}/{expected})</p>
    <div className="motion-reel" tabIndex={0} role="group" aria-describedby="gesture-help"
      onKeyDown={e=>{
        if(["ArrowLeft","ArrowRight","Home","End"," ","Enter"].includes(e.key)) e.preventDefault();
        if(e.key==="ArrowLeft" || e.key==="ArrowRight") jump(i+(e.key==="ArrowRight"?1:-1));
        if(e.key==="End" || e.key==="Home") jump(e.key==="End"?last:0);
        if(e.key===" " || e.key==="Enter") {if(i===last)setPos(0);play(!playing);}
      }}
      onPointerDown={e=>{
        if(!e.isPrimary || e.button!==0)return;
        gesture.current={x:e.clientX,y:e.clientY};
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerCancel={()=>{gesture.current=null;}}
      onPointerUp={e=>{
        const start=gesture.current;
        if(!start || !e.isPrimary)return;
        gesture.current=null;
        const dx=e.clientX-start.x,dy=e.clientY-start.y;
        if(Math.abs(dx)>32 && Math.abs(dx)>Math.abs(dy))return jump(i+(dx<0?1:-1));
        if(Math.hypot(dx,dy)>12)return;
        const rect=e.currentTarget.getBoundingClientRect();
        const point=(start.x-rect.left)/rect.width;
        if(point<.34 || point>.66)jump(i+(point>.66?1:-1));
        else {if(i===last)setPos(0);play(!playing);}
      }}>
      <div className={"motion-scene tone-"+i%4} key={i} aria-live={playing?"off":"polite"}>
        <div className="motion-track" aria-hidden="true">{cards.map((c,k)=><i key={k} className={k<=i?"filled":""}/>)}</div>
        <div className="motion-kicker">XPENG ANALYTICS　/　{all?span:period}<span>{i+1} / {last+1}</span></div>
        {card.key && lifetime[card.key]?.date===card.source.date && lifetime[card.key]?.journeyId===card.source.journeyId && lifetime[card.key]?.chargeId===card.source.chargeId && <small className="motion-best">{say("Recorde pessoal","Personal best")}</small>}
        <h3>{card.title}</h3><strong>{card.value}</strong>
        <p>{card.note}</p>
        {card.weekdays ? <div className="motion-bars" aria-hidden="true">{card.weekdays.map((km,k)=>
          <div key={k}><i style={{height:Math.round(68*km/Math.max(...card.weekdays))+"%"}}/>{say("STQQSSD","MTWTFSS")[k]}</div>)}</div> :
        <svg viewBox="0 0 640 160" preserveAspectRatio="none" aria-hidden="true">
          {Array.from({length:30},(_,k)=><path key={k} d={`M-12 ${88+k*3} C180 ${-120+k*11+i%3*25} 445 ${280-k*8} 665 ${6+k*4}`} stroke="currentColor" opacity={.17+k*.024} fill="none"/>)}
        </svg>}
      </div>
    </div>
    <p id="gesture-help" className="motion-span">{say("Desliza ou toca nos lados. Centro para ","Swipe or tap the sides. Tap the centre to ")}
      {playing?say("pausar.","pause."):say("reproduzir.","play.")}</p>
    {card.source && (card.source.journeyId||card.source.chargeId) && <Button variant="quiet" onClick={()=>go(card.source)}>{say("Abrir registo","Open record")} →</Button>}
    <div className="motion-actions">
      {!card.private && <Button variant="primary" onClick={()=>{play(false);exportMotion(card,all?span:period,all?caption+" · "+status:status);}}>{say("Guardar","Save")}</Button>}
    </div>
    <p className="motion-span">{say("A imagem omite datas exatas, custos, locais e identificadores.","Images omit exact dates, costs, locations and identifiers.")}</p>
    {month && !previous && <p className="motion-span">{say("Para comparar, ambos os meses precisam de cobertura diária e distância registada.","Comparison requires daily coverage and recorded distance in both months.")}</p>}
    {result.charges>costs.priced && <p className="motion-span">{say("Preços disponíveis","Prices available")} {costs.priced}/{result.charges} · {say("Define tarifas em O meu XPENG.","Set tariffs in My XPENG.")}</p>}
    <details className="motion-copy" onToggle={e=>{if(e.currentTarget.open)play(false);}}>
      <summary>{say("Comparar com combustível","Compare with fuel")}</summary>
      <p>{say("O custo de condução usa a energia líquida das viagens e o custo médio por kWh recebido pela bateria. Os preços por litro ficam guardados neste navegador por moeda.","Driving cost uses net trip energy and the average cost per kWh delivered to the battery. Fuel prices are stored in this browser by currency.")}</p>
      {comparison.reason!=="mixed" && ["litres","price"].map(k=><label key={k}>{k==="litres"?"L/100 km":say("Preço por litro","Price per litre")+" ("+currency+")"}
        <input type="number" step="0.01" min={k==="litres"?0.1:0.01} max={k==="litres"?100:1000} value={fuel[k]??""} onChange={e=>{
          const next=k==="litres"?{...saved,litres:e.target.value}:{...saved,prices:{...saved.prices,[currency]:e.target.value}};setFuel(next);savePreference("fuel",JSON.stringify(next));setPos(0);
        }}/></label>)}
      <p aria-live="polite">{comparison.reason ? reasons[comparison.reason] : <>
        {say("Combustível","Fuel")} {fmt.money(comparison.fuelCost,currency)} · {say("Condução elétrica","Electric driving")} {fmt.money(comparison.drivingCost,currency)}<br/>
        <strong>{comparison.amount<0 ? say("Custo adicional estimado","Estimated extra cost") : say("Poupança estimada","Estimated savings")} {fmt.money(Math.abs(comparison.amount),currency)}</strong>
      </>}</p>
    </details>
  </>;
}

export function MotionDialog({mode,open,index,fmt,advanced,tools,go,t,locale}) {
  const {say,date,distance}=fmt;
  const [year,setYear]=useState(index?.years[0]),[month,setMonth]=useState(index?.months[0]);
  const labels={year:say("O teu ano em movimento","Your Year in Motion"),month:say("Resumo mensal","Monthly recap"),
    all:say("Todo o histórico","Your Lifetime in Motion"),records:say("Recordes pessoais","Personal records"),quality:say("Qualidade dos dados","Data quality center"),news:say("Novidades","What’s new")};
  const monthly=mode==="month";
  const period=mode==="all"?"all":monthly?(month||index?.months[0]):(year||index?.years[0]);
  const full=useMemo(()=>mode==="records"?recap(index,"all"):null,[mode,index]);
  const records=full?recordsFor(full,fmt):[];
  return <Modal id="motion" open onClose={()=>open(null)} title={labels[mode]} closeLabel={t("close")} className="motion-dialog" closeOnBackdrop>
    {mode==="news" ? <div className="motion-copy">
      <h3>XPENG Analytics · {APP_VERSION}</h3>
      <p>{say("Escolhe Todo o histórico para reveres o percurso desde a primeira leitura. Em Recordes pessoais, abre Conquistas para veres os marcos atingidos e os próximos objetivos.","Choose Your Lifetime in Motion to revisit your history from the first reading. Open Achievements in Personal records to see milestones and progress.")}</p>
      <p>{say("Na Visão geral, Neste dia recorda viagens e carregamentos da mesma data em anos anteriores.","On this day in Overview brings back journeys and charges from this date in previous years.")}</p>
      <p>{staging ? say("Sem migração manual. Usa uma cópia do teu histórico. O Google Drive está desativado nesta beta.","No manual migration. Use a copy of your history. Google Drive is disabled in this beta.") : say("Seleciona uma vez as opções do Google Drive e guarda o histórico. Ao voltar a ligar, confirma a conta para retomar as opções guardadas.","Select your Google Drive options once and save the history. Confirm the account when reconnecting to resume your saved choices.")}</p>
      <div className="motion-actions"><a href={staging ? "https://github.com/josepinto1989/xpeng-analytics-staging/blob/main/docs/3.1/RELEASE.md" : "https://github.com/josepinto1989/xpeng-analytics/blob/main/docs/RELEASE_NOTES_3.1.1.md"} target="_blank" rel="noreferrer">{say("Notas da versão","Release notes")}</a><SupportLink t={t}/></div>
      <Button variant="primary" onClick={()=>open("all")}>{say("Explorar","Explore")} →</Button>
    </div> : <>
      <div className="motion-select">
        <select aria-label={say("Explorar","Explore")} value={mode} onChange={e=>open(e.target.value)}>{modes.map(k=><option key={k} value={k}>{k==="year"?say("Ano","Year"):k==="month"?say("Mês","Month"):labels[k]}</option>)}</select>
        {(monthly||mode==="year") && period && <select aria-label={t("period")} value={period} onChange={e=>(monthly?setMonth:setYear)(e.target.value)}>
          {(monthly?index.months:index.years).map(k=><option key={k} value={k}>{monthly?date(k):k}</option>)}</select>}
      </div>
      {mode==="quality" ? <Quality {...{index,fmt,advanced,tools}}/> : mode==="records" ?
        <div className="motion-copy">
          <Achievements index={index} result={full} fmt={fmt}/>
          <p>{say("Todo o histórico. Eficiência a partir de duas viagens de "+distance(10)+" e 8 min, com pelo menos 95% de energia observada. Carga rápida compara o intervalo de SOC mais frequente do mesmo tipo.","Full history. Efficiency requires two journeys of "+distance(10)+" and 8 min with at least 95% energy coverage. Fastest charging compares the most frequent matching SOC interval and type.")}</p>
          {records.map(r=>{
            const link=r.source.chargeId||r.source.journeyId;
            const Tag=link?"button":"div";
            return <Tag key={r.key} className="motion-record" onClick={link?()=>go(r.source):undefined}><span>{r.title}<small>{r.note}</small>{r.comparison && <small>{r.comparison}</small>}</span><strong>{r.value}{link?" ↗":""}</strong></Tag>;
          })}
          {records.some(r=>r.key==="sprint") && <p>{say("0–100 km/h estimado a partir de uma leitura até 5 km/h. A amostragem e as condições podem alterar a comparação.","0–100 km/h estimated from a reading of up to 5 km/h. Sampling and conditions can affect the comparison.")} {index.ownership.ownership.vehicleProfile?.variantId && records.some(r=>r.comparison) ?
            <a href={full.variant.sourceUrl} target="_blank" rel="noreferrer">{say("Ficha XPENG","XPENG specifications")}</a> :
            say("Seleciona a versão exata nas definições para comparar.","Select the exact variant in settings to compare.")}</p>}
          {!records.length && <p>{say("Ainda não há registos elegíveis.","No qualifying records yet.")}</p>}
        </div> : period ? <Reel key={period} {...{index,period,fmt,go,locale}}/> : <p>{say("Importa viagens ou cargas para começar.","Import journeys or charges to start.")}</p>}
    </>}
  </Modal>;
}

export function useMotion(data,locale,system,enabled) {
  const [mode,open]=useState(null);
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    if(ready || !enabled) return;
    const load=()=>setReady(true);
    if(window.requestIdleCallback) {
      const job=window.requestIdleCallback(load,{timeout:750});
      return ()=>window.cancelIdleCallback(job);
    }
    const job=window.setTimeout(load,80);
    return ()=>window.clearTimeout(job);
  },[enabled,ready]);
  const [hidden,setHidden]=useState(()=>preference("story-hidden",["yes"])==="yes");
  const needed=(enabled && ready) || (!!mode && mode!=="news");
  const index=useMemo(()=>needed?motionIndex(data):null,[data,needed]);
  const fmt=language(locale,system);
  const toggle=()=>{savePreference("story-hidden",hidden?"no":"yes");setHidden(!hidden);};
  return {mode,open,index,fmt,hidden,toggle};
}
