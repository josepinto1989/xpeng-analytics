import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { ownerFixture } from "./owner-fixture.mjs";
import { retainHistoryPair } from "../src/drive-retention.js";

const { history: blob } = await ownerFixture();
const bytes = Buffer.from(await blob.arrayBuffer());
const foreign = Buffer.from(bytes);
const rawHash = JSON.parse(bytes.subarray(12, 12 + bytes.readUInt32BE(8))).imports[0].sha256;
foreign.write("f".repeat(64), foreign.indexOf(rawHash));
async function run(failure) {
  const moved = [];
  const backups = ["new", "other", "previous", "old", "oldest", "gps", "zip"].map((id, i) => ({
    id, name: "xpeng-analytics-history.xpeng", size: String(bytes.length), version: "2",
    mimeType: "application/vnd.xpeng.analytics-history", parents: ["folder"],
    modifiedTime: new Date(1700000000000 - i * 10000).toISOString(),
    appProperties: { xpengAnalyticsHistory: "1" }, ownedByMe: true, shared: false, trashed: false,
    sha256Checksum: createHash("sha256").update(id === "other" ? foreign : bytes).digest("hex"),
  }));
  backups[5].appProperties.xpengOriginalGps = "1";
  backups[6].appProperties.xpengOriginalExport = "1";
  if (failure === "checksum") backups[0].sha256Checksum = "0".repeat(64);
  if (failure === "sharing") backups[2].shared = true;
  const idOf = url => url.split("?")[0].split("/").pop();
  const result = await retainHistoryPair({ api: "mock", folder: "folder", blob, saved: backups[0], backups,
    async confirm(id) { assert.equal(id, "new"); if (failure === "session") throw new Error(); },
    async read(url, options) {
      const id = idOf(url);
      if (!url.includes("alt=media")) return Response.json(backups.find(row => row.id === id));
      const [start, end] = options.headers.Range.slice(6).split("-").map(Number);
      const data = id === "other" ? foreign : bytes;
      return new Response(data.subarray(start, end + 1), { status: failure === "range" ? 416 : 206 });
    },
    async write(url, options) {
      assert.equal(options.method, "PATCH");
      assert.deepEqual(JSON.parse(options.body), { trashed: true });
      const id = idOf(url);
      if (failure === "partial" && moved.length) throw new Error();
      moved.push(id);
      return Response.json({ id, trashed: true });
    },
  });
  assert.equal(result.retentionPending, !!failure);
  assert.deepEqual(moved, failure === "partial" ? ["old"] : failure ? [] : ["old", "oldest"]);
  assert.deepEqual(result.backups, backups.filter(file => !moved.includes(file.id)));
}
for (const scenario of [null, "checksum", "sharing", "session", "range", "partial"]) await run(scenario);
console.log("Verified history pair, unrelated sources, shared files, cancellation and partial cleanup passed.");
