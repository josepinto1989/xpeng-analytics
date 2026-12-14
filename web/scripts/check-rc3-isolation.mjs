import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
import {existsSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {fixture} from './synthetic-vehicle-fixture.mjs';
import {ownerFixture} from './owner-fixture.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.XPENG_PLAYWRIGHT);
import { readFile, mkdtemp } from "node:fs/promises";
import { importHistory, exportHistory, setOwnershipMetadata } from "../src/engine/native-engine.js";
const profile = await mkdtemp(resolve("tmp/rc3-isolated-"));
const origin='http://127.0.0.1:4141', other='http://127.0.0.1:4142', requests=new Set(), external=new Set();
let ctx;
async function boot() {
ctx=await chromium.launchPersistentContext(profile,{executablePath:process.env.XPENG_CHROME_PATH,viewport:{width:1440,height:950}});
ctx.setDefaultTimeout(11000);
await ctx.route('**/*',r=>{
 const u=new URL(r.request().url()), parts=u.pathname.split('/');
 if(![origin,other].includes(u.origin)) {external.add(u.host);return r.abort()}
 requests.add(r.request().method()+' '+u.host);
 const root=resolve(parts[1]==='prod'?process.env.XPENG_STABLE_DIST || 'tmp/prod/web/dist':parts[1]==='stage'?process.env.XPENG_STAGE_DIST || 'tmp/staging3':process.env.XPENG_DIST || 'web/dist');
 const path=resolve(root,parts.slice(2).join('/')||'index.html');
 return path.startsWith(root+sep)&&existsSync(path)?r.fulfill({path}):r.fulfill({status:404,body:''});
});
}
const read=async (p,stage=false)=>p.evaluate(async stage=>{
 const db=await new Promise((ok,no)=>{const a=indexedDB.open((stage?'staging.':'')+'xpeng-analytics-local');a.onsuccess=()=>ok(a.result);a.onerror=no;});
 const v=await new Promise((ok,no)=>{const a=db.transaction('history').objectStore('history').get('active');a.onsuccess=()=>ok(a.result);a.onerror=no;});db.close();
 if(!v)return null;
 const buf=await v.blob.arrayBuffer(),m=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,12,new DataView(buf).getUint32(8,false))));
 return {n:m.imports.length,x:m.ownership?.softwareUpdates?.length,g:m.gpsImports?.length,model:m.model,hash:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf))).join('.')};
},stage);
const dashboard=async(p,path)=>{await p.goto(origin+path);await p.locator('.dashboard-shell').waitFor();await idle(p);};
const idle=p=>p.locator('.dashboard-progress').waitFor({state:'hidden'});
const data=p=>p.getByRole('button',{name:'Add more data',exact:true}).click();
const add=async(p,day)=>{
 p.once('dialog',d=>d.accept());
 await p.locator('.dashboard-upload input').setInputFiles({name:'day'+day+'.zip',mimeType:'application/zip',buffer:fixture(53,42,Date.UTC(2026,11,day,8)/1000)});
 await p.locator('.import-history strong').filter({hasText:'day'+day+'.zip'}).waitFor();await idle(p);
};
const input = async(p, name, bytes)=>{
 await p.waitForFunction(()=>document.querySelector("#xpeng-files")?.disabled===false);
 await p.locator("#xpeng-files").setInputFiles({name,mimeType:"application/octet-stream",buffer:bytes});
 await p.locator(".dashboard-shell").waitFor();
 await data(p);
 await p.locator(".persistent-history-panel .danger-link:enabled").waitFor();
};
const download=async (page,button)=>{
 const pending=page.waitForEvent("download");
 await button.click();
 return readFile(await (await pending).path());
};
const backup=page=>download(page,page.getByRole("button",{name:"Export current history",exact:true}));
const prefs=p=>p.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>!k.startsWith("staging."))));
try{
 await boot();
 let prod=await ctx.newPage(), stage=await ctx.newPage();
 await prod.addInitScript(()=>{
   localStorage.setItem("xpeng-analytics-tutorial-v1","complete");
   localStorage.setItem("xpeng-analytics-view-mode","advanced");
   localStorage.setItem("xpeng-analytics-locale","en");
   localStorage.setItem("xpeng-analytics.remember-history","1");
 });
 const {history}=await ownerFixture();
 await prod.goto(origin+"/prod/");
 await input(prod,"stable.xpeng",Buffer.from(await history.arrayBuffer()));
 const baseline=await read(prod);
 assert.equal(baseline.g,2);
 const initial=await prefs(prod);
 await stage.goto(origin+"/stage/");
 await stage.locator(".beta-channel-banner").first().waitFor();
 await stage.waitForFunction(()=>document.querySelector("#xpeng-files")?.disabled===false);
 assert.equal(await stage.locator(".dashboard-shell").count(),0);
 assert.deepEqual(await prefs(prod),initial);
 assert.deepEqual(await read(prod),baseline);
 assert.equal(await stage.locator(".drive-landing-card button").isDisabled(),true);
 console.log("2.8 and empty staging, disabled Drive, no initial migration");
 await stage.evaluate(()=>{
   localStorage.setItem("staging.xpeng-analytics-tutorial-v1","complete");
   localStorage.setItem("staging.xpeng-analytics-view-mode","advanced");
   localStorage.setItem("staging.xpeng-analytics.remember-history","1");
 });
 await stage.reload();
 await input(stage,"stage.zip",fixture(45,42,Date.UTC(2026,1,1,8)/1000));
 await stage.getByRole("checkbox",{name:/Remind me to add new data/}).check();
 const savedStage=await read(stage,true);
 assert.equal(savedStage.n,1);
 assert.equal(savedStage.g,0);
 const portable=await backup(stage);
 assert.equal((await importHistory(new Blob([portable]))).imports.length,1);
 assert.deepEqual(await prefs(prod),initial);
 assert.deepEqual(await read(prod),baseline);
 await dashboard(prod,"/new/"); await data(prod);
 assert.deepEqual(await read(prod),baseline);
 const stable=await importHistory(new Blob([await backup(prod)]));
 const date="2026-12-10";
 const updated=setOwnershipMetadata(stable,{
   softwareUpdates:[{id:"s",date,version:"Synthetic"}],
   vehicleProfile:{variantId:"g6-2024-long"},
   configurations:[{id:"winter",kind:"tyres",name:"Snow",start:date}],
   ownershipCosts:[{id:"cost",kind:"insurance",amount:25,currency:"EUR",date}],
   tariffs:[{id:"home",pricePerKwh:.2,model:"time",peakStartHour:0,peakEndHour:6}],
   journeyLabels:[{id:stable.snapshot.journeys[0].journeyId,kind:"business",comment:"Synthetic"}],
 });
 const richer=Buffer.from(await (await exportHistory(updated)).arrayBuffer());
 prod.once("dialog", d=>d.accept());
 await prod.locator(".data-actions .secondary-action input").first().setInputFiles({name:"rich.xpeng",mimeType:"application/octet-stream",buffer:richer});
 await prod.waitForFunction(async()=>{
   const db=await new Promise(ok=>{const r=indexedDB.open("xpeng-analytics-local");r.onsuccess=()=>ok(r.result)});
   const record=await new Promise(ok=>{const r=db.transaction("history").objectStore("history").get("active");r.onsuccess=()=>ok(r.result)});
   db.close();return !!record.revision;
 });
 await idle(prod);
 assert.equal((await read(prod)).x,1);
 const stale=await ctx.newPage();await dashboard(stale,"/new/");await data(stale);
 await add(prod,13);
 const after=await read(prod);
 assert.equal(after.n,3);
 await add(stale,14);
 await stale.getByText(/Another tab changed/).first().waitFor();
 assert.deepEqual(await read(prod),after);
 const conflicting=await importHistory(new Blob([await backup(stale)]));
 assert.equal(conflicting.imports.length,3);
 console.log("CAS protected newer increment, stale tab retained export");
 const rescue=await ctx.newPage();
 await rescue.goto(origin+"/new/recovery.html");
 await rescue.getByRole("button").click();
 const restored=await download(rescue,rescue.getByRole("button",{name:/active|Atual/}));
 const prior=await download(rescue,rescue.getByRole("button",{name:/previous|Anterior/}));
 for(const [bytes,n] of [[restored,3],[prior,2]]) {
   const state=await importHistory(new Blob([bytes]));
   assert.equal(state.imports.length,n);
   assert.deepEqual(state.ownership,updated.ownership);
   assert.equal(state.snapshot.gps.matchedTripCount,2);
 }
 assert.deepEqual(await read(prod),after);
 assert.deepEqual(await read(stage,true),savedStage);
 console.log("Read-only recovery of current and previous, all metadata and GPS");
 await ctx.close();await boot();
 prod=await ctx.newPage();stage=await ctx.newPage();
 await dashboard(prod,"/new/");await data(prod);
 await dashboard(stage,"/stage/");await data(stage);
 assert.deepEqual(await read(prod),after);
 assert.deepEqual(await read(stage,true),savedStage);
 const settings=await prefs(prod);
 stage.once("dialog",d=>d.accept());
 await stage.locator(".persistent-history-panel .danger-link:enabled").click();
 await stage.waitForFunction(()=>localStorage.getItem("staging.xpeng-analytics.remember-history")==="0");
 assert.equal(await read(stage,true),null);
 assert.deepEqual(await read(prod),after);
 await stage.evaluate(()=>{for(const key of Object.keys(localStorage))if(key.startsWith("staging."))localStorage.removeItem(key)});
 assert.deepEqual(await prefs(prod),settings);
 assert.deepEqual(await read(prod),after);
 await stage.evaluate(()=>{
   localStorage.setItem("staging.xpeng-analytics-tutorial-v1","complete");
   localStorage.setItem("staging.xpeng-analytics.remember-history","1");
   localStorage.setItem("staging.xpeng-analytics-view-mode","advanced");
 });
 await stage.reload();
 await input(stage,"restored.xpeng",portable);
 assert.equal((await read(stage,true)).n,1);
 assert.deepEqual(await read(prod),after);
 assert.deepEqual(await prefs(prod),settings);
 assert.deepEqual(await stage.evaluate(async()=>[sessionStorage.length,(await caches.keys()).length,(await navigator.serviceWorker.getRegistrations()).length]),[0,0,0]);
 assert.equal(external.size,0);
 console.log("Process restart, staging forget, scoped cleanup and restore passed. Production SHA-256 and preferences unchanged. No external traffic.");
}finally{await ctx?.close()}
