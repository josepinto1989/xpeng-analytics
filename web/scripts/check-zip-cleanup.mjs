// Run against an isolated build with a dummy OAuth ID. All Drive calls are simulated.
import { APP_VERSION } from "../src/version.js";
import { readFile } from "node:fs/promises";
import { importHistory, exportHistory, setOwnershipMetadata } from "../src/engine/native-engine.js";
import assert from "node:assert/strict";
import { launchBrowser, isolatedPage, url } from "./rc2-browser.mjs";
import { ownerFixture } from "./owner-fixture.mjs";

const { history, sources, state } = await ownerFixture(3);
const day = n => new Date(Date.UTC(2026, 0, 1 + n)).toISOString();
const files = [0, 28, 56, 67, 68, 69].map((start, i) => {
  const digest = state.imports.find(item => item.name === sources[i].name).sha256;
  return { id: "raw-" + i, name: sources[i].name, mimeType: "application/zip", parents: ["raw"],
    ownedByMe: true, shared: false, trashed: false, sha256Checksum: digest,
    appProperties: { xpengOriginalExport: "1", sourceSha256: digest,
      sourceCoverageStart: day(start), sourceCoverageEnd: day(start + 30) } };
});
const browser = await launchBrowser();
try {
  const page = await isolatedPage(browser, { viewport: { width: 1440, height: 980 } });
  page.setDefaultTimeout(12000);
  await page.addInitScript(({ files, version }) => {
    localStorage.setItem("xpeng-analytics-whats-new", version);
    localStorage.setItem("xpeng-analytics-tutorial-v1", "complete");
    localStorage.setItem("xpeng-analytics-view-mode", "advanced");
    localStorage.setItem("xpeng-analytics-locale", "en");
    window.google = { accounts: { oauth2: { initTokenClient: ({ callback }) => ({
      requestAccessToken() { callback({ access_token: "mock", expires_in: 3600 }); }
    }) } } };
    window.operations = [];
    const folders = ["XPENG Analytics", "Raw Files"].map((name, i) => ({
      id: i ? "raw" : "base", name, parents: [i ? "base" : "home"], shared: false,
      trashed: false, ownedByMe: true, mimeType: "application/vnd.google-apps.folder",
    }));
    const local = window.fetch;
    window.fetch = async (target, options = {}) => {
      const req = new URL(target, location.href);
      if (req.origin === location.origin) return local(target, options);
      const id = req.pathname.split("/").pop();
      const file = [...folders, ...files].find(item => item.id === id);
      if (options.method && options.method !== "GET") {
        operations.push([options.method, id, options.body]);
        if (options.method !== "PATCH") throw Error("Unexpected upload");
        file.trashed = true;
        return Response.json(file);
      }
      if (req.searchParams.get("alt") === "media") { operations.push("download"); throw Error("Unexpected download"); }
      if (id === "about") return Response.json({ user: { permissionId: "mock", displayName: "Mock" } });
      if (file) return Response.json(file);
      const q = req.searchParams.get("q") || "";
      const list = q.includes("xpengOriginalExport") ? files.filter(f => !f.trashed)
        : folders.filter(f => q.includes("name='" + f.name + "'"));
      return Response.json({ files: list, incompleteSearch: false });
    };
  }, { files, version: APP_VERSION });
  const prompts = [];
  let accept = true;
  page.on("dialog", async d => { prompts.push(d.message()); await (accept ? d.accept() : d.dismiss()); });
  const button = name => page.getByRole("button", { name, exact: true }).first();
  await page.goto(url);
  await page.locator("#xpeng-files:enabled").setInputFiles({ name: "test.xpeng",
    mimeType: "application/octet-stream", buffer: Buffer.from(await history.arrayBuffer()) });
  await button("Add more data").click();
  await button("Connect Google Drive").click();
  await page.getByRole("checkbox", { name: /Archive original XPENG ZIPs/ }).check();
  assert(prompts.some(p => p.includes("unique data")));
  assert.deepEqual(await page.evaluate(() => operations), []);
  const repeat = sources.at(-1);
  await page.locator(".dashboard-upload input").setInputFiles([{ name: repeat.name,
    mimeType: "application/zip", buffer: Buffer.from(await repeat.arrayBuffer()) }]);
  await page.waitForFunction(() => operations.length >= 2);
  await page.locator(".dashboard-progress").waitFor({ state: "hidden" });
  assert.deepEqual(await page.evaluate(() => operations), ["raw-3", "raw-4"].map(id =>
    ["PATCH", id, JSON.stringify({ trashed: true })]));
  console.log("Repeated ZIP triggered full archive review, six to four with no upload or download.");

  const zip = page.getByRole("checkbox", { name: /Archive original XPENG ZIPs/ });
  const gps = page.getByRole("checkbox", { name: /Also archive GPS/ });
  const auto = page.getByRole("checkbox", { name: /Update automatically while connected/ });
  const download = async () => {
    const [file] = await Promise.all([page.waitForEvent("download"), button("Export current history").click()]);
    return importHistory(new Blob([await readFile(await file.path())]));
  };
  const reopen = async blob => {
    await page.reload();
    await page.locator("#xpeng-files:enabled").setInputFiles({ name: "saved.xpeng",
      mimeType: "application/octet-stream", buffer: Buffer.from(await blob.arrayBuffer()) });
    await button("Add more data").click();
    const count = prompts.length;
    await Promise.all([page.waitForEvent("dialog"), button("Connect Google Drive").click()]);
    await zip.waitFor();
    if (accept) await page.locator(".drive-gps-archive-toggle input:checked").waitFor();
    assert.equal(prompts.length, count + 1);
    assert.match(prompts.at(-1), /Resume the Drive settings.*mock/);
    assert.deepEqual(await page.evaluate(() => operations), []);
  };
  await gps.check();
  const saved = await download();
  assert.deepEqual(saved.ownership.drivePreferences, {autoSync:false, archiveOriginals:true, archiveGps:true});
  const all = {autoSync:true, archiveOriginals:true, archiveGps:true};
  const blob = await exportHistory(setOwnershipMetadata(saved, {...saved.ownership,drivePreferences:all}));
  accept = false;
  await reopen(blob);
  for (const box of [auto, zip, gps]) assert.equal(await box.isChecked(),false);
  accept = true;
  await reopen(blob);
  for (const box of [auto, zip, gps]) assert.equal(await box.isChecked(),true);
  await auto.uncheck();
  await gps.uncheck();
  assert.deepEqual((await download()).ownership.drivePreferences, {autoSync:false, archiveOriginals:true, archiveGps:false});
  assert.deepEqual(await page.evaluate(() => operations), []);
  console.log("History preferences restored with consent, refusal and deselection verified without background writes.");
} finally { await browser.close(); }
