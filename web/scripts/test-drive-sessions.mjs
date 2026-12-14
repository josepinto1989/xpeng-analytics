import { privateFixture } from "./drive-private-fixture.mjs";
import assert from "node:assert/strict";
import { createGoogleDriveClient } from "../src/google-drive.js";

const memory = new Map(), writes = [], files = new Map();
const storage = { getItem: key => memory.get(key), setItem: (key, value) => memory.set(key, value) };
storage.setItem("xpeng-analytics.google-drive.v1", JSON.stringify({ fileId: "foreign", autoSync: true, archiveGps: true, archiveOriginals: true }));
let identity = "A", hold, status, sequence = 0, ttl = 3600, fault;
const json = data => Response.json(data);
const loadIdentity = async () => ({ accounts: { oauth2: { initTokenClient: ({ callback }) => ({
  requestAccessToken: () => callback({ access_token: identity, expires_in: ttl }),
}) } } });
async function fetchImpl(url, options) {
  const who = options.headers.Authorization.slice(7);
  const { pathname, searchParams } = new URL(url);
  assert(!url.includes("foreign"));
  if (hold?.match(url, options)) {
    const gate = hold;
    hold = null;
    gate.started.resolve();
    await gate.release.promise; // deliberately ignore signal to exercise stale responses
  }
  if (status) return jsonError(status);
  if (options.cache === "no-store") return privateFixture(url, who, "folder-" + who, "raw-" + who, "gps-" + who);
  if (pathname.endsWith("/about")) return json({ user: { permissionId: who === "unknown" ? null : who, displayName: "Same name" } });
  if (options.method) writes.push([who, options.method, pathname]);
  if (pathname.includes("/upload/")) {
    assert.equal(options.method, "POST");
    return new Response(null, { headers: { Location: "https://mock.invalid/sink/" + who } });
  }
  if (pathname.includes("/sink/")) {
    assert(pathname.endsWith("/" + who));
    if (fault === "network") throw new Error("Offline");
    if (fault === "partial") return json({ id: "incomplete", size: "1" });
    const data = await options.body.text();
    assert(data.startsWith(who));
    const id = "id-" + ++sequence;
    const record = { id, name: "xpeng-analytics-history.xpeng", size: String(options.body.size), modifiedTime: String(sequence) };
    files.set(id, { who, record, data });
    return json(record);
  }
  if (pathname.endsWith("/files")) {
    const q = searchParams.get("q");
    if (q.includes("folder")) return json({ files: [{ id: "folder-" + who }] });
    if (q.includes("Original")) return json({ files: [] });
    return json({ files: [...files.values()].filter(f => f.who === who).map(f => f.record) });
  }
  if (pathname.includes("/folder-")) return json({ id: "folder-" + who, mimeType: "application/vnd.google-apps.folder" });
  const selected = files.get(pathname.split("/").pop());
  assert.equal(selected.who, who);
  return searchParams.has("alt") ? new Response(fault === "short" ? "x" : selected.data) : json(selected.record);
}
function jsonError(status) {
  const reason = status === 403 ? "storageQuotaExceeded" : "denied";
  return Response.json({ error: { errors: [{ reason }] } }, { status });
}
const create = () => createGoogleDriveClient({ clientId: "test", storage, loadIdentity, fetchImpl });
let client = create();
const payload = new Blob(["A-private"]);
const blocked = task => assert.rejects(task, { code: "driveReconnect" });
async function login(account) {
  identity = account;
  await client.authorise();
  assert.equal(client.identity().permissionId, account);
  assert.equal(client.settings().autoSync, false);
  await blocked(client.uploadHistory(payload));
  await blocked(client.uploadGpsExport(payload, { sha256: "test" }));
  await blocked(client.uploadOriginalExport(payload, { sha256: "test" }));
}
await login("A");
assert.equal(writes.length, 0);
client.setAutoSync(true);
const first = await client.uploadHistory(payload);
const last = await client.uploadHistory(new Blob(["A-later"]));
assert.equal(last.backups[1].role, "recovery");
assert.equal(await (await client.downloadHistory(first.file.id)).blob.text(), "A-private");

for (const [label, match, operation] of [
  ["search", url => url.includes("/files?"), () => client.refreshBackup()],
  ["upload start", url => url.includes("/upload/"), () => client.uploadHistory(payload)],
  ["chunk", url => url.includes("/sink/"), () => client.uploadHistory(payload)],
  ["restore", url => url.includes("alt=media"), () => client.downloadHistory(first.file.id)],
  ["RAW", url => url.includes("/upload/"), () => client.uploadOriginalExport(payload, { sha256: "a" })],
  ["GPS", url => url.includes("/upload/"), () => client.uploadGpsExport(payload, { sha256: "g" })],
  ["other tab", url => url.includes("/upload/"), () => client.uploadHistory(payload)],
]) {
  await login("A");
  client.setAutoSync(true);
  client.setArchiveOriginals(true);
  client.setArchiveGps(true);
  const gate = hold = { match, started: Promise.withResolvers(), release: Promise.withResolvers() };
  const old = client;
  const pending = operation();
  await gate.started.promise;
  if (label === "other tab") client = create();
  await login("B");
  gate.release.resolve();
  await blocked(pending);
  assert(!writes.some(([who]) => who === "B"));
  if (old !== client) assert(!old.isAuthorised());
}
client.allowNextBackup();
await client.uploadHistory(new Blob(["B-only"]));
assert.equal(await (await client.downloadHistory()).blob.text(), "B-only");
await blocked(client.uploadHistory(payload));
await login("A");
for (const [failure, code] of [[403, "driveQuota"], [429, "driveRateLimit"], [401, "driveAuthorisation"]]) {
  status = failure;
  client.setAutoSync(true);
  await assert.rejects(client.uploadHistory(payload), { code });
  status = null;
}
assert(!client.isAuthorised());
await login("A");
assert.equal(await (await client.downloadHistory(first.file.id)).blob.text(), "A-private");
client.setAutoSync(true);
for (fault of ["network", "partial", "short"]) {
  if (fault === "short") await assert.rejects(client.downloadHistory(first.file.id), { code: "driveDownload" });
  else await assert.rejects(client.uploadHistory(payload), { code: fault === "network" ? "driveNetwork" : "driveUpload" });
}
fault = null;
assert.equal(await (await client.downloadHistory(first.file.id)).blob.text(), "A-private");
const delayed = hold = { match: url => url.includes("/about"), started: Promise.withResolvers(), release: Promise.withResolvers() };
const renewal = client.authorise();
await delayed.started.promise;
await login("B");
delayed.release.resolve();
await blocked(renewal);
assert.equal(client.identity().permissionId, "B");
identity = "unknown";
await blocked(client.authorise());
ttl = 1;
identity = "A";
await blocked(client.authorise());
assert(!writes.some(([, method]) => method === "PATCH"));
console.log("Drive sessions passed: A/B, denied writes, interrupted jobs, two tabs, recovery, quota, 401 and expiry.");
