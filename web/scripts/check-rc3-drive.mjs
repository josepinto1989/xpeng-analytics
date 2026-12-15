import { privateFixture } from "./drive-private-fixture.mjs";
// Synthetic end-to-end backup, incremental import and full browser restart.
// Run from repository root with XPENG_PLAYWRIGHT and XPENG_CHROME_PATH set.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtemp, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { isolatedPage, url } from "../scripts/rc2-browser.mjs";
import { ownerFixture } from "../scripts/owner-fixture.mjs";
import { fixture } from "../scripts/synthetic-vehicle-fixture.mjs";
import { importHistory } from "../src/engine/native-engine.js";
const { chromium } = createRequire(import.meta.url)(process.env.XPENG_PLAYWRIGHT || "playwright");
await mkdir("tmp",{recursive:true});
const profile = await mkdtemp(resolve("tmp/isolated-test-"));
const { history } = await ownerFixture();
const bytes = Buffer.from(await history.arrayBuffer());
let record = null, backup = null, uploads = 0, downloads = 0, context;
const boot = async (directory) => {
  const page = await isolatedPage({ newContext: options => chromium.launchPersistentContext(directory, {
    ...options, executablePath: process.env.XPENG_CHROME_PATH, args: ["--disable-sync","--disable-background-networking"],
  }) }, { viewport: { width: 1440, height: 980 } });
  context = page.context();
  context.setDefaultTimeout(11000);
  page.on("pageerror", e=>console.error(e.message.slice(0,120)));
  page.on("console", m=>{ if(m.type()==="error") console.log(m.text().slice(0,130)) });
  await page.exposeFunction("saveSynthetic", (data, meta) => {
    backup = Buffer.from(data, "base64"); uploads++;
    record = { id: "history-test", name: meta.name, parents: ["folder-test"], size: String(backup.length),
      modifiedTime: "2026-12-14T01:00:00Z", appProperties: meta.appProperties };
    return record;
  });
  await page.exposeFunction("syntheticInfo", () => record);
  await page.exposeFunction("syntheticDownload", () => { downloads++; return backup.toString("base64") });
  await page.addInitScript({ content: "window.privateFixture = " + privateFixture.toString() });
await page.addInitScript(()=>{
    localStorage.setItem("xpeng-analytics-tutorial-v1","complete");
    localStorage.setItem("xpeng-analytics-view-mode","advanced");
    localStorage.setItem("xpeng-analytics-locale","en");
    window.google = { accounts: { oauth2: { initTokenClient: ({callback})=>({
      requestAccessToken(){callback({access_token:"test-only", expires_in:3600})}
    }) } } };
    const local=window.fetch;
    let pending;
    window.fetch=async (target,options={})=>{
      const req=new URL(target,location.href);
      if(req.origin===location.origin) return local(target,options);
      const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json",...headers}});
      if(options.cache==="no-store") {
        if(req.pathname.endsWith("/root") || req.pathname.endsWith("/permissions"))
          return json({error:{message:"Private response must not be displayed"}},403);
        const item=await window.privateFixture(target,"account-a","folder-test").json();
        if(item.id==="folder-test") {
          delete item.owners;
          item.permissions=[{type:"user",role:"owner",id:"account-a",permissionDetails:[{role:"writer",inherited:true}]}];
          item.shared=Boolean(window.sharedDestination);
        }
        return json(item);
      }
      if(req.pathname.includes("/about"))return json({user:{permissionId:"account-a",displayName:"Synthetic account"}});
      if(req.pathname.includes("/upload/drive/")){
        pending=JSON.parse(options.body);
        return json({},200,{Location:"https://mock.invalid/sink"});
      }
      if(req.hostname==="mock.invalid"){
        const arr=new Uint8Array(await options.body.arrayBuffer());
        const str=Array.from(arr,b=>String.fromCharCode(b)).join("");
        return json(await window.saveSynthetic(btoa(str),pending));
      }
      const file=await window.syntheticInfo();
      if(req.pathname.endsWith("/history-test")){
        if(req.searchParams.get("alt")==="media")return new Response(Uint8Array.from(atob(await window.syntheticDownload()),c=>c.charCodeAt(0)));
        return json(file);
      }
      const folder={id:"folder-test",name:"XPENG Analytics",mimeType:"application/vnd.google-apps.folder"};
      if(req.pathname.endsWith("/folder-test"))return json(folder);
      const q=req.searchParams.get("q")||"";
      if(q.includes("XPENG Analytics"))return json({files:[folder]});
      if(q.includes("xpengAnalyticsHistory")||q.includes("xpeng-analytics-history.xpeng"))return json({files:file?[file]:[]});
      return json({files:[]});
    };
  });
  await page.goto(url);
  return page;
};
const button=(p,name)=>p.getByRole("button",{name,exact:true}).first();
const ready=async p=>{await p.locator(".dashboard-shell").waitFor();await idle(p)};
const idle=p=>p.locator(".dashboard-progress").waitFor({state:"hidden"});
const seed=async p=>{
  await p.waitForFunction(()=>document.querySelector("#xpeng-files")?.disabled===false);
  await p.locator("#xpeng-files").setInputFiles({name:"synthetic.xpeng",mimeType:"application/octet-stream",buffer:bytes});
  await ready(p);
};
const data=async p=>{await button(p,"Add more data").click();await idle(p)};
async function xos(p, trends=false){
  const menu=p.locator(".dashboard-sidebar nav");
  const head=menu.locator('[data-tutorial="'+(trends?"energy":"vehicle")+'"] .nav-group-toggle');
  if(await head.getAttribute("aria-expanded")==="false")await head.click();
  await button(menu,trends?"Trends":"My XPENG").click();
  if(trends)await p.getByRole("button",{name:/XOS update impact/}).click();
  else await p.getByRole("tab",{name:"XOS update impact"}).click();
  return p.getByRole("tabpanel",{name:"XOS update impact"});
}
const read=async panel=>({title:await panel.getByLabel("Selected update").locator("option:checked").textContent(),
  rows:await panel.locator("tbody tr").allTextContents()});
const uploadState=()=>importHistory(new Blob([backup]));
async function waitUpload(n,p){
  for(let i=0;i<80&&uploads<n;i++)await p.waitForTimeout(100);
  await idle(p);assert.equal(uploads,n);
}
try {
  let p=await boot(profile);
  console.log("Chrome",context.browser()?.version());
  await seed(p);await data(p);
  await p.getByRole("checkbox",{name:/Remember this history on this device/}).check();
  await p.waitForFunction(()=>document.querySelector(".persistent-history-panel .danger-link:enabled"));
  await button(p,"Connect Google Drive").click();
  await p.evaluate(()=>{window.sharedDestination=true});
  p.once("dialog", d=>d.accept());
  await button(p,"Save to Drive").click();
  await p.getByText(/D-MAIN-SHARED/).first().waitFor();
  assert.equal(uploads,0);
  assert(!await p.getByText(/Private response must not/).count());
  await p.evaluate(()=>{window.sharedDestination=false});
  console.log("Shared destination blocked. Retrying with private 2.8 folder and no owner metadata");
  p.once("dialog", d=>d.accept());
  await p.getByRole("checkbox",{name:/Update automatically while connected/}).check();
  let panel=await xos(p);
  await panel.getByLabel("XOS version").fill("Test-1");
  await panel.getByLabel("Update date").fill("2026-12-09");
  await button(panel,"Record update").click();
  await waitUpload(1,p);
  const old=(await uploadState()).ownership.softwareUpdates[0];
  assert.equal(old.version,"Test-1");
  await button(panel,"Edit update").click();
  await panel.getByLabel("XOS version").fill("Test-2");
  await panel.getByLabel("Update date").fill("2026-12-11");
  await button(panel,"Save update").click();
  await waitUpload(2,p);
  const expected={...old,version:"Test-2",date:"2026-12-11"};
  assert.deepEqual((await uploadState()).ownership.softwareUpdates,[expected]);
  console.log("Auto-sync through UI after add and edit, same ID and corrected date");
  await data(p);
  const more={name:"increment.zip",mimeType:"application/zip",buffer:fixture(50,42,Date.UTC(2026,11,13,9)/1000)};
  p.once("dialog", d=>d.accept());
  await p.locator(".dashboard-upload input").setInputFiles([more]);
  await waitUpload(3,p);
  const incremental=await uploadState();
  assert.equal(incremental.imports.length,3);
  assert.deepEqual(incremental.ownership.softwareUpdates,[expected]);
  panel=await xos(p);
  const before=await read(panel);
  assert.equal(before.title,"Test-2 · 2026-12-11");
  assert.equal(before.rows.length,12);
  assert.deepEqual(await read(await xos(p,true)),before);
  console.log("Incremental ZIP, 3 imports, Trends and My XPENG agree",before.rows.slice(0,3));
  await context.close(); context=null;
  p=await boot(profile);await ready(p);
  assert.deepEqual(await read(await xos(p)),before);
  console.log("Full Chrome process restart restored 12 identical rows");
  await context.close();context=null;
  p=await boot(await mkdtemp(resolve("tmp/isolated-restore-")));
  await seed(p);await data(p);
  await button(p,"Connect Google Drive").click();
  p.once("dialog", d=>d.accept());
  await button(p,"Open from Drive").click();
  await p.locator(".import-history strong").filter({hasText:"increment.zip"}).waitFor();
  await idle(p);
  assert.deepEqual(await read(await xos(p)),before);
  assert.equal(downloads,1);assert.equal(uploads,3);
  await data(p);
  assert(!await p.getByRole("checkbox",{name:/Update automatically while connected/}).isChecked());
  console.log("Fresh profile restored actual simulated Drive bytes. 3 uploads, 1 download, no re-upload.");
}finally{await context?.close()}
