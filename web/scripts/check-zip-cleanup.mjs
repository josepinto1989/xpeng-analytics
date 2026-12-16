// Run against an isolated build with a dummy OAuth ID. All Drive calls are simulated.
import { APP_VERSION } from "../src/version.js";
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
  page.on("dialog", async d => { prompts.push(d.message()); await d.accept(); });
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
} finally { await browser.close(); }
