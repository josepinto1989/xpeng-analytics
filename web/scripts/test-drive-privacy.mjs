import { driveWriteGuard } from "../src/drive-privacy.js";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { createGoogleDriveClient } from "../src/google-drive.js";
import { ownerFixture } from "./owner-fixture.mjs";

const synthetic = await ownerFixture();
const contents = await Promise.all(["A-30.xpeng", "A-original.zip", "A-GPS.gpx"].map(async (name, i) =>
  new File([process.env.XPENG_SYNTHETIC_KIT ? await readFile(join(process.env.XPENG_SYNTHETIC_KIT, name)) :
    [synthetic.history, synthetic.sources[0], synthetic.tracks[0]][i]], name)));
const digests = await Promise.all(contents.map(async file => createHash("sha256").update(new Uint8Array(await file.arrayBuffer())).digest("hex")));
const folderMime = "application/vnd.google-apps.folder";
const extra = type => ({ type, role: "reader", id: "another" });

async function scenario() {
  const memory = new Map(), writes = [], bytes = [], objects = new Map();
  const storage = { getItem: k => memory.get(k), setItem: (k,v) => memory.set(k,v) };
  const self = { type: "user", role: "owner", id: "A" };
  function add(id, name, parent, mimeType = folderMime, appProperties = {}) {
    const file = { id, name, parents: [parent], mimeType, appProperties, trashed: false, ownedByMe: true,
      owners: [{ permissionId: "A" }], shared: false, permissions: [{ ...self }] };
    objects.set(id, file);
    return file;
  }
  const main = add("base","XPENG Analytics","home");
  const raw = add("raw","Raw Files","base");
  const gps = add("gps","Original GPX files","base");
  const prior = add("old","xpeng-analytics-history.xpeng","base","application/octet-stream",{xpengAnalyticsHistory:"1",backupRole:"recovery"});
  const oldBytes = new Blob(["existing private backup"]);
  let pending, identity = "A";
  const env = { main, raw, gps, prior, objects, writes, bytes };
  const fetchImpl = async (url, opts) => {
    const { pathname, searchParams } = new URL(url);
    const id = pathname.split("/")[4];
    const json = Response.json;
    if (opts.method) writes.push(opts.method);
    if (opts.cache === "no-store") {
      env.reads ??= [];
      env.reads.push(pathname);
      const override = await env.onRead?.(id, searchParams);
      if (override) return override;
    }
    if (pathname.endsWith("/about")) return json({ user: { permissionId: identity } });
    if (pathname.endsWith("/root")) return env.rootStatus ? json({}, {status:env.rootStatus}) : json({ id:"home", mimeType:folderMime });
    if (pathname.endsWith("/permissions")) {
      const result = await env.permissions?.(id, searchParams.get("pageToken"));
      return result || json({ permissions: objects.get(id).permissions });
    }
    if (pathname.startsWith("/upload/")) {
      pending = JSON.parse(opts.body);
      env.afterStart?.();
      return new Response(null,{headers:{Location:"https://mock.invalid/sink"}});
    }
    if (pathname === "/sink") {
      if (opts.body) bytes.push(opts.body.size);
      const response = await env.chunk?.(opts);
      if (response) return response;
      const file = add("saved-"+bytes.length,pending.name,pending.parents[0],pending.mimeType,pending.appProperties);
      file.size = String(opts.body.size);
      env.afterSave?.(file);
      return json(file);
    }
    if (pathname.endsWith("/files")) {
      assert(!opts.method);
      if (searchParams.get("q")?.includes("'root' in parents")) {
        assert.equal(searchParams.get("q"), "trashed=false and 'root' in parents and name='XPENG Analytics'");
        return env.top?.() || json({ incompleteSearch:false, files:main.parents[0] === "home" ? [main] : [] });
      }
      if (opts.cache === "no-store") return env.inventory?.(searchParams.get("pageToken")) ||
        json({incompleteSearch:false,files:[...objects.values()]});
      const q = searchParams.get("q");
      if (q.includes("mimeType")) return json({files:[main,raw,gps].filter(f=>q.includes("'"+f.name+"'"))});
      const key = ["xpengAnalyticsHistory","xpengOriginalExport","xpengOriginalGps"].find(k=>q.includes(k));
      return json({files:[...objects.values()].filter(f=>f.appProperties[key])});
    }
    if (searchParams.has("alt")) return new Response(oldBytes);
    return objects.has(id) ? json(objects.get(id)) : json({}, {status:404});
  };
  const loadIdentity = async () => ({accounts:{oauth2:{initTokenClient:({callback,scope})=>{
    assert.equal(scope,"https://www.googleapis.com/auth/drive.file");
    return {requestAccessToken:()=>callback({access_token:identity,expires_in:3600})};
  }}}});
  const client = createGoogleDriveClient({clientId:"test",storage,loadIdentity,fetchImpl});
  await client.authorise();
  const allow = () => {client.setAutoSync(true);client.setArchiveOriginals(true);client.setArchiveGps(true);};
  allow();
  const send = i => [
    ()=>client.uploadHistory(contents[0]),
    ()=>client.uploadOriginalExport(contents[1],{sha256:digests[1]}),
    ()=>client.uploadGpsExport(contents[2],{sha256:digests[2]}),
  ][i]();
  // Existing-file operations retain the full tree and access-list checks.
  const removalGuard = driveWriteGuard({ api:"https://www.googleapis.com/drive/v3",
    owner:()=>identity, check:()=>{}, settings:()=>({}), persist:()=>{}, suspend:()=>client.clearConsent(),
    send:async (...args)=>{
      const response=await fetchImpl(...args);
      if(!response.ok) throw Object.assign(new Error("denied"), {status:response.status,
        code:response.status===404?"driveFileMissing":"drivePrivacy"});
      return response;
    } });
  const strict = i => removalGuard.run(["folderId","originalFolderId","gpsFolderId"][i],
    () => { throw Object.assign(new Error("Unexpected access"),{code:"unexpected"}); }, {create:false});
  return Object.assign(env,{client,allow,send,strict,switchAccount:async()=>{identity="B";await client.authorise();}});
}

for (const status of [403, 404]) {
  const legacy = await scenario();
  legacy.rootStatus = status;
  legacy.main.permissions[0].permissionDetails = [{ inherited:true, role:"writer" }];
  delete legacy.main.owners;
  legacy.prior.shared = true;
  legacy.permissions = () => Response.json({}, {status:403});
  for (const i of [0,1,2]) await legacy.send(i);
  assert.deepEqual(legacy.bytes, contents.map(f => f.size));
  assert(!legacy.reads.some(path=>path.endsWith("/permissions") || path.endsWith("/root") || path.endsWith("/old")));
  legacy.raw.shared = true;
  const writes = legacy.writes.length;
  await assert.rejects(legacy.send(1), { code:"drivePrivacy", detail:"D-ZIP-SHARED" });
  assert.equal(legacy.writes.length, writes);
}
console.log("2.8 folder lookup and three upload types passed without owner details, root reads or ACL requests.");
const restricted = (s, top) => { s.rootStatus=404; s.top=()=>Response.json(top); };
const negative = {
  movedRoot: s=>{ s.rootStatus=403; s.main.parents=["other"]; },
  unknownRoot: s=>restricted(s,{ incompleteSearch:false, files:[] }),
  differentRoot: s=>restricted(s,{ incompleteSearch:false, files:[{ ...s.main, id:"wrong" }] }),
  wrongParent: s=>restricted(s,{ incompleteSearch:false, files:[{ ...s.main, parents:["other"] }] }),
  multipleRoots: s=>restricted(s,{ incompleteSearch:false, files:[s.main,s.main] }),
  incompleteRoot: s=>restricted(s,{ incompleteSearch:true, files:[s.main] }),
  inaccessibleRoot: s=>{ s.rootStatus=403; s.top=()=>Response.json({}, {status:403}); },
  deniedAcl: s=>{ s.rootStatus=404; s.permissions=()=>Response.json({}, {status:403}); },
  failedRootRead: s=>{ s.rootStatus=500; },
  user: s=>s.main.permissions.push(extra("user")),
  link: s=>s.main.permissions.push(extra("anyone")),
  group: s=>s.main.permissions.push(extra("group")),
  domain: s=>s.main.permissions.push(extra("domain")),
  inherited: s=>s.raw.permissions.push({...extra("user"),permissionDetails:[{inherited:true,role:"reader"}]}),
  sharedFlag: s=>s.main.shared=true,
  sharedFile: s=>s.prior.permissions.push(extra("user")),
  sharedDrive: s=>s.main.driveId="team",
  moved: s=>s.main.parents=["elsewhere"],
  movedChild: s=>s.gps.parents=["elsewhere"],
  shortcut: s=>s.main.mimeType="application/vnd.google-apps.shortcut",
  ownerMismatch: s=>s.main.owners=[{permissionId:"B"}],
  ambiguous: s=>s.objects.set("other",{...s.main,id:"other"}),
  missingOwner: s=>delete s.main.owners,
  missingFlag: s=>delete s.raw.shared,
  incompleteList: s=>s.inventory=()=>Response.json({files:[],incompleteSearch:true}),
  missingACL: s=>s.permissions=()=>Response.json({}),
  nextPage: s=>s.permissions=(_,token)=>Response.json(token?{permissions:[extra("domain")]}:{permissions:s.main.permissions,nextPageToken:"more"}),
  repeatedPage: s=>s.permissions=()=>Response.json({permissions:[],nextPageToken:"loop"}),
  filePage: s=>s.inventory=token=>Response.json({incompleteSearch:false,...(token?{files:[{...s.prior,shared:true}]}:{files:[s.main],nextPageToken:"files"})}),
  forbidden: s=>s.permissions=()=>Response.json({},{status:403}),
  offline: s=>s.permissions=()=>{throw new TypeError("offline");},
};
for (const [label, change] of Object.entries(negative)) {
  const s = await scenario();
  change(s);
  for (let i=0;i<3;i++) {
    s.allow();
    await assert.rejects(s.strict(i),{code:"drivePrivacy"},label);
    const settings=s.client.settings();
    assert.deepEqual([settings.autoSync,settings.archiveOriginals,settings.archiveGps],[false,false,false]);
  }
  assert.deepEqual(s.writes,[],label);
  assert.deepEqual(s.bytes,[],label);
  assert.equal(await (await s.client.downloadHistory("old")).blob.text(),"existing private backup");
}
console.log("Existing file operations blocked before writes for all three folder types:",Object.keys(negative).join(", "));
for (const change of [
  s=>s.main.shared=true, s=>s.main.ownedByMe=false, s=>delete s.main.shared,
  s=>s.main.driveId="team", s=>s.main.shortcutDetails={}, negative.ambiguous, negative.incompleteList,
  s=>s.onRead=id=>id==="base"?Response.json({}, {status:403}):null,
]) {
  const s = await scenario();
  change(s);
  for(const i of [0,1,2]) {
    s.allow();
    await assert.rejects(s.send(i),{code:"drivePrivacy"});
  }
  assert.deepEqual(s.writes,[]);
}
const normal = await scenario();
normal.main.shared=true;
await assert.rejects(normal.send(0),{code:"drivePrivacy"});
normal.main.shared=false;
await assert.rejects(normal.send(0),{code:"driveReconnect"});
normal.allow();
for (const i of [0,1,2]) await normal.send(i);
assert.deepEqual(normal.bytes,contents.map(f=>f.size));
console.log("Private again after explicit consent, confirmed bytes",normal.bytes);
for (const label of ["start","chunk","resume","after"]) {
  const s = await scenario();
  const share=()=>{s.main.shared=true;};
  if(label==="start")s.afterStart=share;
  if(label==="chunk"||label==="resume")s.chunk=()=>{
    share();
    if(label==="resume")throw new TypeError("network interrupted");
    return new Response(null,{status:308,headers:{Range:"bytes=0-8388607"}});
  };
  if(label==="after")s.afterSave=file=>{file.shared=true;};
  const payload=label==="after"?contents[0]:new Blob([new Uint8Array(8388609)]);
  await assert.rejects(s.client.uploadHistory(payload),{code:"drivePrivacyChanged"});
  assert.deepEqual(s.bytes,label==="start"?[]:[Math.min(payload.size,8388608)]);
  assert.equal(s.client.settings().autoSync,false);
  assert.deepEqual(s.writes,label==="start"?["POST"]:["POST","PUT"]);
  console.log("Privacy changed",label,"bytes dispatched",s.bytes);
}
for (const label of ["switch","expires","revoked","lateShare","concurrent"]) {
  const s = await scenario(), started=Promise.withResolvers(), release=Promise.withResolvers();
  const now=Date.now;
  s.onRead=async id=>{
    if(id!=="base")return;
    started.resolve();
    await release.promise;
    if(label==="revoked")return Response.json({},{status:401});
  };
  const pending=s.send(0);
  await started.promise;
  if(label==="switch")await s.switchAccount();
  if(label==="expires")Date.now=()=>now()+3600000;
  if(label==="concurrent")await assert.rejects(s.send(1),{code:"driveUpload"});
  if(["lateShare","concurrent"].includes(label))s.main.shared=true;
  release.resolve();
  try{
    await assert.rejects(pending,{code:label==="revoked"?"driveAuthorisation":["expires","switch"].includes(label)?"driveReconnect":"drivePrivacy"});
    assert.deepEqual(s.writes,[]);
  }finally{Date.now=now;}
}
console.log("Account switch, expiry, 401, delayed folder check and concurrent writes passed.");
