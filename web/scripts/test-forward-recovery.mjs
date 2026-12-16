import assert from "node:assert/strict";
import { ownerFixture } from "./owner-fixture.mjs";
import { fixture } from "./synthetic-vehicle-fixture.mjs";
import { importHistory, exportHistory, setOwnershipMetadata, importArchive } from "../src/engine/native-engine.js";
import { pathToFileURL } from "node:url";

const { history } = await ownerFixture();
const stable = process.env.XPENG_28_ENGINE ? await import(pathToFileURL(process.env.XPENG_28_ENGINE)) : null;
const before = stable ? await stable.exportHistory(await stable.importHistory(history)) : history;
const state = await importHistory(before);
const date = "2026-12-11";
assert.equal(state.ownership.drivePreferences, undefined);
const next = setOwnershipMetadata(state, {
  drivePreferences: { autoSync: true, archiveOriginals: true, archiveGps: "false", account: "ignored" },
  journeyLabels: [{ id: state.snapshot.trips[0].tripId, kind: "business", comment: "test" }],
  softwareUpdates: [{ id: "x", date, version: "XOS" }],
  vehicleProfile: { variantId: "g6-2024-long" },
  configurations: [{ id: "c", kind: "tyres", start: date, name: "Winter" }],
  tariffs: [{ id: "t", name: "Home", pricePerKwh: 0.1 }],
  ownershipCosts: [{ id: "i", kind: "insurance", date, amount: 40, currency: "EUR" }],
});
assert.deepEqual(next.ownership.drivePreferences, { autoSync:true, archiveOriginals:true, archiveGps:false });
const updated = await exportHistory(next);
if (stable) {
  const downgraded = await importHistory(await stable.exportHistory(await stable.importHistory(updated)));
  assert.equal(downgraded.ownership.softwareUpdates.length, 0);
  console.log("2.8 read/save reproduces destructive downgrade on disposable copy");
}
const input = await importHistory(updated);
input.inputManifest.future = { property: "opaque" };
input.inputManifest.ownership.softwareUpdates[0].future = "test";
const more = await importArchive(input, fixture(50,42,Date.UTC(2026,11,14,9)/1000), "more.zip");
const restored = await importHistory(await exportHistory(more.state));
assert.deepEqual(restored.ownership, next.ownership);
assert.equal(restored.snapshot.gps.matchedTripCount, 2);
assert.equal(restored.imports.length, 3);
assert.equal(restored.inputManifest.future.property, "opaque");
assert.equal(restored.inputManifest.ownership.softwareUpdates[0].future, "test");
console.log("Forward recovery passed, v8, metadata, extensions, GPS and increment");
