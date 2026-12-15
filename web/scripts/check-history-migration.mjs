import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { ownerFixture } from "./owner-fixture.mjs";
import { launchBrowser, isolatedPage, url } from "./rc2-browser.mjs";
import * as E from "../src/engine/native-engine.js";
import { PROCESSING_REVISION } from "../src/history-version.js";

// Use only an isolated local build with a dummy OAuth ID. All Drive requests
// are simulated. The browser context additionally blocks external requests.
const { sources, tracks, state } = await ownerFixture();
let oldHistory;
if (process.env.XPENG_28_ENGINE) {
  const stable = await import(pathToFileURL(process.env.XPENG_28_ENGINE));
  let old = stable.emptyState();
  for (const file of sources) old = (await stable.importArchive(old, file, file.name)).state;
  for (const file of tracks) old = (await stable.importGps(old, file, file.name)).state;
  oldHistory = await stable.exportHistory(old);
} else {
  for (const shard of state.shards) delete shard.summary.quality.intervalVersion;
  oldHistory = await E.exportHistory({ ...state, processingRevision: 0 });
}
const files = await Promise.all([oldHistory,...sources,...tracks].map(async (file,i) => {
  const bytes = Buffer.from(await file.arrayBuffer());
  const digest = createHash("sha256").update(bytes).digest("hex");
  return { bytes: bytes.toString("base64"), meta: { id: "sample-" + i, size: String(bytes.length),
    name: file.name || "xpeng-analytics-history.xpeng", modifiedTime: "2026-12-10T00:00:00Z",
    appProperties: i ? { [i <= 2 ? "xpengOriginalExport" : "xpengOriginalGps"]: "1", sourceSha256: digest }
      : { xpengAnalyticsHistory: "1", historyVersion: "8", backupRole: "current" } } };
}));
const b = await launchBrowser();
try {
  const p = await isolatedPage(b, { viewport: { width: 1440, height: 980 } });
  p.setDefaultTimeout(9500);
  p.on("console", m => { if (m.type()==="error") console.log(m.text().slice(0,200)) });
  const errors = [];
  p.on("pageerror", e => errors.push(e.message));
  await p.addInitScript(files => {
    localStorage.setItem("xpeng-analytics-tutorial-v1", "complete");
    localStorage.setItem("xpeng-analytics-view-mode", "advanced");
    localStorage.setItem("xpeng-analytics-locale", "en");
    localStorage.setItem("xpeng-analytics.remember-history", "1");
    window.google = { accounts: { oauth2: { initTokenClient: ({callback}) => ({
      requestAccessToken() { callback({ access_token: "mock", expires_in: 3600 }); }
    }) } } };
    window.activity = { downloads: [], writes: 0 };
    const local = window.fetch;
    window.fetch = async (target, options = {}) => {
      const req = new URL(target, location.href);
      if (req.origin === location.origin) return local(target, options);
      if (options.method && options.method !== "GET") { activity.writes++; throw Error("Unexpected write"); }
      if (req.pathname.endsWith("/about")) return Response.json({ user: { permissionId: "mock", displayName: "Mock" } });
      const file = files.find(f => req.pathname.endsWith("/" + f.meta.id));
      if (file) {
        if (req.searchParams.get("alt") !== "media") return Response.json(file.meta);
        activity.downloads.push(file.meta.id);
        if (window.delay && file !== files[0]) await new Promise(resolve => setTimeout(resolve, 1200));
        return new Response(Uint8Array.from(atob(file.bytes), c => c.charCodeAt(0)));
      }
      const q = req.searchParams.get("q") || "";
      return Response.json({ files: files.filter(f => Object.keys(f.meta.appProperties).some(k => q.includes(k))).map(f => f.meta) });
    };
  }, files);
  const button = name => p.getByRole("button", { name, exact: true }).first();
  const idle = () => p.locator(".dashboard-progress").waitFor({ state: "hidden" });
  const modal = p.locator(".drive-refresh-dialog");
  const download = async name => {
    const [file] = await Promise.all([p.waitForEvent("download"), button(name).click()]);
    return E.importHistory(new Blob([await readFile(await file.path())]));
  };
  await p.goto(url);
  await p.locator("#xpeng-files:enabled").waitFor({ state: "attached" });
  await button("Open from Drive").click();
  await modal.waitFor();
  assert.deepEqual(await p.evaluate(() => activity.downloads), ["sample-0"]);
  if (process.env.XPENG_REFRESH_CAPTURE) await modal.screenshot({path: process.env.XPENG_REFRESH_CAPTURE});
  await button("Continue without reprocessing").click();
  await button("Add more data").click();
  await button("Reprocess from originals").click();
  await p.evaluate(() => window.delay = true);
  await button("Authorise and refresh").click();
  await p.waitForFunction(() => activity.downloads.length === 2);
  await p.locator(".cancel-processing").click();
  await idle();
  const retained = await download("Export current history");
  assert.equal(retained.processingRevision, 0);
  assert.equal(retained.snapshot.gps.matchedTripCount, 2);
  await p.evaluate(() => window.delay = false);
  await button("Reprocess from originals").click();
  await button("Authorise and refresh").click();
  await p.locator("#refresh-success").waitFor();
  const original = await download("Download previous copy");
  assert.equal(original.processingRevision, 0);
  await button("Done").click();
  assert.equal(await p.evaluate(() => activity.writes), 0);
  const updated = await download("Export current history");
  assert.equal(updated.processingRevision, PROCESSING_REVISION);
  assert.equal(updated.snapshot.gps.matchedTripCount, 2);
  assert.equal(updated.snapshot.overview.distanceKm, original.snapshot.overview.distanceKm);
  await p.reload();
  await p.locator(".dashboard-shell").waitFor();
  await idle();
  await button("Add more data").click();
  await button("Connect Google Drive").click();
  await button("Reprocess from originals").waitFor();
  assert.equal(await modal.count(), 0);
  assert.equal((await download("Export current history")).processingRevision, PROCESSING_REVISION);
  // A concurrent edit must fail the final compare-and-swap before activation.
  await button("Reprocess from originals").click();
  await p.evaluate(() => new Promise((ok, no) => {
    const req = indexedDB.open("xpeng-analytics-local");
    req.onsuccess = () => {
      const tx = req.result.transaction("history", "readwrite");
      const store = tx.objectStore("history"), get = store.get("active");
      get.onsuccess = () => store.put({ ...get.result, revision: "other-tab" });
      tx.oncomplete = () => { req.result.close(); ok(); };
      tx.onabort = no;
    };
  }));
  await button("Authorise and refresh").click();
  await p.locator(".dashboard-error").filter({hasText:"Another tab changed"}).waitFor();
  assert.equal(await modal.count(), 0);
  assert.equal((await download("Export current history")).processingRevision, PROCESSING_REVISION);
  assert.deepEqual(errors, []);
  console.log("Simulated Drive v8 restore, consent, cancellation, recovery, verified rebuild and restart passed");
} finally { await b.close(); }
