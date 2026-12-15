import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { fixture, storedZip } from "./synthetic-vehicle-fixture.mjs";
import { rawCandidates, verifyCandidates } from "../src/drive-optimisation.js";
import { planHistoryRefresh } from "../src/drive-history-refresh.js";
import * as E from "../src/engine/native-engine.js";

const start = Date.UTC(2026, 8, 1) / 1000;
const day = n => fixture(50, 42, start + n * 86400);
function range(first, last, change = line => line) {
  const csv = {};
  for (let n = first; n <= last; n++) {
    const bytes = day(n);
    let offset = 0;
    while (bytes.readUInt32LE(offset) === 0x04034b50) {
      const length = bytes.readUInt32LE(offset + 18), pos = offset + 30 + bytes.readUInt16LE(offset + 26);
      const name = bytes.toString("utf8", offset + 30, pos);
      const rows = bytes.toString("utf8", pos, pos + length).split("\n");
      if (csv[name]) rows.shift();
      (csv[name] ??= []).push(...rows.map(change));
      offset = pos + length;
    }
  }
  return storedZip(Object.fromEntries(Object.entries(csv).map(([name, rows]) => [name, rows.join("\n")])), true);
}

const pack = bytes => ({ blob: new Blob([bytes]), digest: createHash("sha256").update(bytes).digest("hex") });
const large = [range(0, 8), range(7, 15), range(14, 22), range(21, 29)];
const keep = large.map(pack);
assert(await E.verifyRawRedundancy(pack(range(5, 10)), keep.slice(0, 2)));
assert(!await E.verifyRawRedundancy(pack(range(5, 10)), [keep[0]]));
assert(!await E.verifyRawRedundancy(pack(range(5, 10, line => line.replace(",400,20,", ",400,21,"))), keep.slice(0, 2)));
await assert.rejects(E.verifyRawRedundancy(pack(range(5, 6, line => line.replace("G6", "G9"))), [keep[0]]), /vehicle_mismatch/);
await assert.rejects(E.verifyRawRedundancy({ ...keep[0], digest: keep[1].digest }, [keep[0]]), /history_integrity/);

let state = E.emptyState();
const data = [...Array.from({ length: 26 }, (_, i) => day(i)), ...large];
for (const [i, source] of data.entries()) state = (await E.importArchive(state, source, i + ".zip")).state;
const files = state.imports.map(row => ({ id: row.name, digest: row.sha256,
  coverageStartUtc: row.sourceStartUtc, coverageEndUtc: row.sourceEndUtc }));
const candidates = rawCandidates(state.imports, files);
assert.equal(candidates.length, 26);
assert(candidates.every(c => c.keep.every(k => keep.some(x => x.digest === k.digest))));
const client = { downloadOriginalExport: async id => ({ file: files.find(f => f.id === id), blob: new Blob([data[parseInt(id)]]) }) };
assert.equal((await verifyCandidates(client, candidates.slice(0, 2), () => {}, E.verifyRawRedundancy)).length, 2);
const plan = planHistoryRefresh(state.snapshot, files.filter(f => keep.some(k => k.digest === f.digest)), []);
assert.equal(plan.required, 30);
assert.equal(plan.rawFiles.length, 4);
assert(plan.canRefresh && plan.reduced);
const backup = await E.exportHistory({ ...state, processingRevision: 0 });
let ctx = await E.beginHistoryRebuild(backup);
ctx.reduced = plan.reduced;
for (const source of keep) ctx = await E.addHistoryRebuildSource(ctx, { ...source, expectedDigest: source.digest }, "xpeng");
const saved = await E.importHistory(await E.exportHistory(await E.finishHistoryRebuild(ctx)));
assert.deepEqual(saved.snapshot.daily, state.snapshot.daily);
assert.equal(saved.imports.length, 30);
let incomplete = { ...await E.beginHistoryRebuild(backup), reduced: true };
for (const source of [keep[0], keep[2], keep[3]]) incomplete = await E.addHistoryRebuildSource(incomplete, source, "xpeng");
await assert.rejects(E.finishHistoryRebuild(incomplete), /missing_raw_sources/);
assert.equal((await E.importHistory(backup)).processingRevision, 0);
console.log("30 imports, 4 retained ZIPs, overlapping rows, changed values, wrong model, missing days and recovery passed.");
