import { fixture } from "./synthetic-vehicle-fixture.mjs";
import { ownerFixture } from "./owner-fixture.mjs";
import { planHistoryRefresh } from "../src/drive-history-refresh.js";
import { PROCESSING_REVISION } from "../src/history-version.js";
import { APP_VERSION } from "../src/version.js";
import * as E from "../src/engine/native-engine.js";
import assert from "node:assert/strict";
import { rawSourcesCoverBackup } from "../src/drive-history-refresh.js";

const metadata = {
  coverageStartUtc: "2026-09-01T00:00:00.000Z",
  coverageEndUtc: "2026-10-01T00:00:00.000Z",
};

assert.equal(rawSourcesCoverBackup([
  { coverageStartUtc: "2026-09-01T00:00:00.000Z", coverageEndUtc: "2026-09-16T00:00:00.000Z" },
  { coverageStartUtc: "2026-09-15T00:00:00.000Z", coverageEndUtc: "2026-10-01T00:00:00.000Z" },
], metadata), true, "overlapping RAW exports must cover the backup");

assert.equal(rawSourcesCoverBackup([
  { coverageStartUtc: "2026-09-01T00:00:00.000Z", coverageEndUtc: "2026-09-10T00:00:00.000Z" },
  { coverageStartUtc: "2026-09-20T00:00:00.000Z", coverageEndUtc: "2026-10-01T00:00:00.000Z" },
], metadata), false, "an internal RAW coverage gap must block a destructive refresh");

assert.equal(rawSourcesCoverBackup([
  { coverageStartUtc: "2026-09-02T00:00:00.000Z", coverageEndUtc: "2026-09-30T00:00:00.000Z" },
], metadata), true, "the documented one-day boundary tolerance must be accepted");

assert.equal(rawSourcesCoverBackup([], metadata), false);
assert.equal(rawSourcesCoverBackup([{ coverageStartUtc: "invalid", coverageEndUtc: "invalid" }], metadata), false);

console.log("Drive history refresh coverage tests passed.");

// A container revision says nothing about the processing of its contents.
const { state, sources, tracks, history } = await ownerFixture();
const modern = await E.importHistory(history);
assert.equal(modern.sourceHistoryVersion, 8);
assert.equal(modern.indicesUpdated, false);
assert.equal(modern.processingRevision, PROCESSING_REVISION);
assert.equal(modern.inputManifest.appVersion, APP_VERSION);
const files = modern.imports.map((row,i) => ({ id: "raw-" + i, digest: row.sha256, ...metadata }));
const gps = modern.gpsImports.map((row,i) => ({ id: "gps-" + i, digest: row.sha256 }));
const plan = raw => planHistoryRefresh(modern.snapshot, raw, [...gps, gps[0]]);
assert.equal(plan([]).canRefresh, false);
assert.equal(plan([files[0], files[0]]).canRefresh, false);
assert.equal(plan([{ ...metadata, id: "other", digest: "e".repeat(64) }]).canRefresh, false);
const full = plan([...files, files[0], { id: "other", digest: "e".repeat(64) }]);
assert.equal(full.canRefresh, true);
assert.deepEqual(full.rawFiles, files.slice().reverse());
assert.equal(full.gpsFiles.length, 2);

for (const shard of state.shards) {
  shard.summary.quality.analysisVersion = 1;
  shard.summary.daily = [];
}
const previous = await E.exportHistory({ ...state, processingRevision: 0 });
const local = await E.importHistory(previous);
assert.equal(local.indicesUpdated, true);
assert.equal(local.processingRevision, 0);
assert.deepEqual(local.snapshot.daily, modern.snapshot.daily);
const saved = await E.importHistory(await E.exportHistory(local));
assert.equal(saved.indicesUpdated, false);
assert.equal(saved.processingRevision, 0);
const cancelled = await E.beginHistoryRebuild(previous);
const partial = await E.addHistoryRebuildSource(cancelled, sources[0], "xpeng");
await assert.rejects(E.finishHistoryRebuild(partial), /missing_raw_sources/);
await assert.rejects(E.addHistoryRebuildSource(cancelled, { file: sources[0], expectedDigest: "0".repeat(64) }, "xpeng"), /history_integrity/);
await assert.rejects(E.addHistoryRebuildSource(cancelled, new File(["invalid"], "bad.zip"), "xpeng"));
await assert.rejects(E.addHistoryRebuildSource(cancelled, sources[0], "xpeng", () => {}, { confirmVehicle: () => false }), /cancelled/);
assert.deepEqual(cancelled.previous.snapshot.daily, modern.snapshot.daily);
// Even a forged matching source list must not mask a changed finite value.
const complete = await E.addHistoryRebuildSource(partial, sources[1], "xpeng");
const replacement = await E.importArchive(E.emptyState(), fixture(65, 40, Date.UTC(2026, 11, 12, 8) / 1000,
  { steady: true, chargeSeconds: 300, current: 29 }), "changed.zip");
const changed = (await E.importArchive(replacement.state, sources[1], sources[1].name)).state;
await assert.rejects(E.finishHistoryRebuild({ ...complete, rebuilt: { ...changed, imports: complete.rebuilt.imports } }), /missing_raw_sources_value/);
await assert.rejects(E.finishHistoryRebuild({ ...complete, reduced: true,
  rebuilt: { ...changed, imports: complete.rebuilt.imports.slice(0, 1) } }), /missing_raw_sources/);
const xos = { id: "x", date: "2026-12-11", version: "XOS" };
const annotated = E.setOwnershipMetadata(saved, {
  journeyLabels: [{ id: saved.snapshot.journeys[0].journeyId, kind: "business", comment: "Retain" }],
  softwareUpdates: [xos], tariffs: [{ id: "t", name: "Home", pricePerKwh: 0.1 }],
  vehicleProfile: { variantId: "g6-2024-long" },
  ownershipCosts: [{ id: "i", kind: "insurance", date: xos.date, amount: 40, currency: "EUR" }],
});
annotated.inputManifest.extra = { future: "preserve" };
const backup = await E.exportHistory(annotated);
const updated = await E.rebuildHistoryFromSources(backup, [...sources, sources[0]], tracks);
const verified = await E.importHistory(await E.exportHistory(updated));
assert.equal(verified.indicesUpdated, false);
assert.equal(verified.processingRevision, PROCESSING_REVISION);
assert.deepEqual(verified.imports, saved.imports);
assert.equal(verified.snapshot.gps.matchedTripCount, 2);
assert.deepEqual(verified.ownership, annotated.ownership);
assert.equal(verified.inputManifest.extra.future, "preserve");
assert.deepEqual(verified.snapshot.daily, saved.snapshot.daily);
assert.equal((await E.importHistory(backup)).processingRevision, 0);
console.log("Independent index and processing revisions, exact source set, recovery, GPS, duplicate, metadata and cancellation passed");
