import assert from "node:assert/strict";
import { fixture } from "./synthetic-vehicle-fixture.mjs";
import { emptyState, importArchive, importHistory, exportHistory } from "../src/engine/native-engine.js";
const zip = options => fixture(60, 42, 1797000000, options);
const state = (await importArchive(emptyState(), zip({}), "base.zip")).state;
const next = options => fixture(60,42,1797100000,options);
const add = (data, accepted) => importArchive(state, data, "test.zip", () => {}, { confirmVehicle: () => accepted });
await assert.rejects(add(next({ model: "G9" }), true), /vehicle_mismatch/);
await assert.rejects(add(next({}), false), /cancelled/);
assert.equal((await add(next({}), true)).state.imports.length, 2);
assert.equal((await add(zip({ current: 21 }), true)).state.snapshot.trips.length, 1);
for (const compressed of [false, true]) {
  const valid = next({ compressed });
  assert.equal((await add(valid, true)).state.imports.length, 2);
  const damaged = Buffer.from(valid);
  if (!compressed) {
    const index = damaged.indexOf(",400,20,");
    assert(index > 0);
    damaged[index+6] ^= 1;
  } else {
    damaged[14] ^= 1;
    damaged[damaged.indexOf(Buffer.from([80,75,1,2]))+16] ^= 1;
  }
  await assert.rejects(add(damaged, true), /invalid_archive/);
  assert.equal((await importHistory(await exportHistory(state))).imports.length, 1);
}
console.log("Vehicle mismatch, consent, correction, CRC stored/deflated and state retention passed");
