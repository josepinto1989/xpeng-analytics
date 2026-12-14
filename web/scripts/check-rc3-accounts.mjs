import { privateFixture } from "./drive-private-fixture.mjs";
import assert from "node:assert/strict";
import {launchBrowser,isolatedPage,url} from './rc2-browser.mjs';
import {fixture} from './synthetic-vehicle-fixture.mjs';
const b=await launchBrowser(), p=await isolatedPage(b,{viewport:{width:1440,height:940}});
p.setDefaultTimeout(9000);
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))});
try{
await p.addInitScript({ content: "window.privateFixture = " + privateFixture.toString() });
await p.addInitScript(()=>{
 localStorage.setItem('xpeng-analytics-tutorial-v1','complete');localStorage.setItem('xpeng-analytics-view-mode','advanced');
 localStorage.setItem('xpeng-analytics.google-drive.v1',JSON.stringify({autoSync:true,archiveOriginals:true,archiveGps:true,fileId:'first-account'}));
 window.events=[];
 window.google={accounts:{oauth2:{initTokenClient:({callback,scope})=>({requestAccessToken(){window.events.push(['connect',scope]);callback({access_token:'synthetic',expires_in:3600})}})}}};
 const local=window.fetch;
 window.fetch=async (u,o={})=>{
  const v=new URL(u,location.href);if(v.origin===location.origin)return local(u,o);
  const json=(obj,status=200,headers={})=>new Response(JSON.stringify(obj),{status,headers:{'Content-Type':'application/json',...headers}});
  if(o.cache==="no-store")return window.privateFixture(u,"account-b","folder-b",null,null,window.shared);
  const path=v.pathname;
  if(path.includes('/about'))return json({user:{permissionId:"account-b",displayName:'Second test account',emailAddress:'account-b'}});
  if(path.endsWith('/first-account'))return json({error:{message:'not found'}},404);
  if(path.includes('/upload/drive/')){const meta=JSON.parse(o.body);events.push(['session',meta.name]);return json({},200,{Location:'https://mock.invalid/'+meta.name})}
  if(v.hostname==='mock.invalid'){events.push(['bytes',path,o.body.size]);return json({id:'new-b',name:path.slice(1),size:String(o.body.size)})}
  if(path.endsWith('/files')&&o.method==='POST'){const {name,mimeType}=JSON.parse(o.body);return json({id:'folder-b',name,mimeType})}
  if(path.endsWith('/folder-b'))return json({id:'folder-b',name:'XPENG Analytics',mimeType:'application/vnd.google-apps.folder'});
  return json({files:[]});
 };
});
await p.goto(url);await p.waitForFunction(()=>document.querySelector('#xpeng-files')?.disabled===false);
await p.locator('#xpeng-files').setInputFiles({name:'demo.zip',mimeType:'application/zip',buffer:fixture()});
await p.getByRole('button',{name:'Add more data',exact:true}).click();
console.log('before connection',await p.evaluate(()=>events));
await p.getByRole('button',{name:'Connect Google Drive',exact:true}).first().click();
const automatic=p.getByRole("checkbox",{name:/Update automatically while connected/});
await automatic.waitFor();
assert(!await automatic.isChecked());
await p.evaluate(()=>{window.shared=true});
p.once("dialog", dialog=>dialog.accept());
await automatic.check();
p.once("dialog", dialog=>dialog.accept());
await p.getByRole("button",{name:"Save to Drive",exact:true}).first().click();
await p.getByRole("alert").filter({hasText:/Sync paused/}).first().waitFor();
assert(!await automatic.isChecked());
await p.evaluate(()=>{window.shared=false});
assert.deepEqual(await p.evaluate(()=>events),[["connect","https://www.googleapis.com/auth/drive.file"]]);
p.once("dialog", dialog=>dialog.dismiss());
await p.getByRole("button",{name:"Save to Drive",exact:true}).first().click();
assert.equal(await p.evaluate(()=>events.length),1);
p.once("dialog", dialog=>dialog.accept());
await p.getByRole("button",{name:"Save to Drive",exact:true}).first().click();
await p.waitForFunction(()=>events.some(e=>e[0]==="bytes"));
assert.deepEqual(await p.evaluate(()=>events.filter(e=>e[0]==="bytes").map(e=>e[1])),["/xpeng-analytics-history.xpeng"]);
console.log("Inherited A preferences, B connection and cancellation: zero uploads. Manual consent: history only.");
}finally{await b.close()}
