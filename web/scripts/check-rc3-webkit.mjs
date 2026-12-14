import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {ownerFixture} from './owner-fixture.mjs';

import {isolatedPage,url} from './rc2-browser.mjs';
import assert from 'node:assert/strict';
const {webkit}=createRequire(import.meta.url)(process.env.XPENG_PLAYWRIGHT);
const sample=Buffer.from(await (await ownerFixture()).history.arrayBuffer());
for (const persistent of [true,false]){
 const browser=persistent?{newContext:options=>webkit.launchPersistentContext("",options)}:await webkit.launch();
 const p=await isolatedPage(browser,{viewport:{width:1440,height:960}},resolve(process.env.XPENG_DIST || 'web/dist'));
 const c=p.context();c.setDefaultTimeout(13000);
 const errors=[];
 c.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,100))});
 try{
 await p.addInitScript(()=>{localStorage.setItem('xpeng-analytics-tutorial-v1','complete');localStorage.setItem('xpeng-analytics.remember-history','1');localStorage.setItem('xpeng-analytics-theme','light')});
 await p.goto(url);await p.waitForFunction(()=>document.querySelector('#xpeng-files')?.disabled===false);
 const input=p.locator('#xpeng-files');
 await input.setInputFiles({name:'test.xpeng',mimeType:'application/octet-stream',buffer:sample});await p.locator('.dashboard-shell').waitFor();
 await p.getByRole('button',{name:'Add more data',exact:true}).click();
 await p.locator('.persistent-history-panel .danger-link:enabled').waitFor();
 const probe=async page=>page.evaluate(async()=>{
  const db=await new Promise(ok=>{const a=indexedDB.open('xpeng-analytics-local');a.onsuccess=()=>ok(a.result)});
  const v=await new Promise(ok=>{const a=db.transaction('history').objectStore('history').get('active');a.onsuccess=()=>ok(a.result)});db.close();
  const data=v.parts?new Blob(v.parts):v.blob;
  const raw=await new Blob([data]).arrayBuffer();
  const sha=async buf=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf))).join('.');
  const blob=new Blob([raw]);
  const rawFile=new File([data],"history.xpeng");
  const parts=async b=>[b.size,await sha(await b.arrayBuffer()),await sha(await b.slice(12,300).arrayBuffer())];
  return {type:data.constructor.name,pristine:await parts(blob),saved:await parts(rawFile)};
 });
 const first=await probe(p);assert.deepEqual(first.saved,first.pristine);
 const r=await c.newPage(); await p.close();await r.goto(url);
 const last=await probe(r);assert.deepEqual(last,first);
 await r.locator(".dashboard-shell").waitFor();
 assert.deepEqual(errors,[]);
 console.log("WebKit restored",persistent?"persistent":"ephemeral",first.saved[0],"bytes, full and range hashes equal");
 }finally{await c.close();await browser.close?.()}
}
