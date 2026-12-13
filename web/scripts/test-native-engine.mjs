import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildSnapshot, clearDetailCache, emptyState, exportHistory, importArchive, importGps, importHistory, isNativeHistory, loadConsumptionMonth, loadRecordDetails, odometerCoverageGaps, rebuildHistoryFromSources, setCustomCharts, setJourneyGroups, setOwnershipMetadata, setRawArchives } from "../src/engine/native-engine.js";
import { buildConsumptionCurve } from "../src/consumption-curve.js";
import { chargeCurveSummary } from "../src/charging-lab.js";
import { CURRENT_HISTORY_VERSION, identifyHistory } from "../src/history-version.js";
import { fixture } from "./synthetic-vehicle-fixture.mjs";

async function hydrateSnapshot(state, snapshot) {
  const details = await loadRecordDetails(state, { journeyIds: snapshot.journeys.map((row) => row.journeyId), chargeIds: snapshot.charges.map((row) => row.chargeId) });
  const replace = (rows, incoming, key) => { const map = new Map(incoming.map((row) => [row[key], row])); return rows.map((row) => map.get(row[key]) || row); };
  return { ...snapshot, trips: replace(snapshot.trips, details.trips, "tripId"), journeys: replace(snapshot.journeys, details.journeys, "journeyId"), charges: replace(snapshot.charges, details.charges, "chargeId") };
}

const prefix = [88, 80, 69, 78, 71, 65, 0];
assert.deepEqual(identifyHistory(Uint8Array.from([0x1f, 0x8b, 8])), { mode: "legacy" });
assert.deepEqual(identifyHistory(Uint8Array.from([...prefix, 2])), { mode: "legacy" });
for (const version of [3, 4, 5, 6, 7, 8]) {
  assert.deepEqual(identifyHistory(Uint8Array.from([...prefix, version])), { mode: "native" });
}
assert.deepEqual(identifyHistory(Uint8Array.from([...prefix, 9])), { error: "history_version" });
assert.deepEqual(identifyHistory(Uint8Array.from(prefix)), { error: "invalid_history" });

{
  const damaged = fixture();
  const directory = damaged.readUInt32LE(damaged.length - 6);
  damaged.writeUInt32LE(damaged.readUInt32LE(directory + 24) + 1, directory + 24);
  await assert.rejects(() => importArchive(emptyState(), damaged, "mismatched-size.zip"), /invalid_archive/);
  const truncated = fixture();
  truncated.writeUInt32LE(12, truncated.length - 10);
  await assert.rejects(() => importArchive(emptyState(), truncated, "truncated.zip"), /invalid_archive/);
}
const source = process.argv[2] ? await readFile(process.argv[2]) : fixture();
const imported = await importArchive(emptyState(), source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength), "fixture.zip", () => {}, 2_000_000_000);
assert.equal(imported.skipped, false);
const snapshot = await hydrateSnapshot(imported.state, buildSnapshot(imported.state));
assert.ok(snapshot.trips.length >= 1, "expected at least one trip");
assert.ok(snapshot.charges.length >= 1, "expected at least one charging session");
const selectedCharge = snapshot.charges[0];
const chargeRequest = { chargeIds: [selectedCharge.chargeId], chargeCurveIds: [selectedCharge.chargeId] };
clearDetailCache();
const firstChargeDetails = await loadRecordDetails(imported.state, chargeRequest);
assert.deepEqual(firstChargeDetails.charges, [selectedCharge], "charge-only reads must match full monthly analysis exactly");
assert.deepEqual(firstChargeDetails.chargeCurves, [{ chargeId: selectedCharge.chargeId, ...chargeCurveSummary(selectedCharge.series) }]);
assert.equal(firstChargeDetails.trips.length + firstChargeDetails.journeys.length, 0);
assert.deepEqual(await loadRecordDetails(imported.state, chargeRequest), firstChargeDetails);
const promotedMonth = await loadRecordDetails(imported.state, { ...chargeRequest, journeyIds: [snapshot.journeys[0].journeyId] });
assert.deepEqual(promotedMonth.charges, firstChargeDetails.charges, "a shared cache entry can be promoted to full monthly analysis");
assert.deepEqual(promotedMonth.journeys, [snapshot.journeys[0]]);
const correctedState = { ...imported.state, snapshot: { ...imported.state.snapshot, charges: imported.state.snapshot.charges.map((charge) =>
  charge.chargeId === selectedCharge.chargeId ? { ...charge, date: "2026-01-01" } : charge) } };
assert.deepEqual((await loadRecordDetails(correctedState, chargeRequest)).charges, firstChargeDetails.charges,
  "the shard comes from UTC, even when the displayed date belongs to a different local month");
assert.ok(snapshot.driving.speed.length >= 1, "expected driving distribution");
assert.ok(snapshot.driving.contexts.length >= 1, "expected estimated driving-context segments");
assert.equal(snapshot.driving.contexts[0].context, "road", "50 km/h fixture should be estimated as road-style driving");
assert.ok(["low", "medium", "high"].includes(snapshot.driving.contexts[0].confidence), "expected a context confidence label");
assert.ok(snapshot.driving.contexts.reduce((total, row) => total + row.distanceKm, 0) > 0, "expected context distance");
assert.ok(Math.abs(snapshot.driving.contexts.reduce((total, row) => total + row.distanceKm, 0) - snapshot.overview.distanceKm) < .1, "context distance should reconcile with trip distance");
assert.ok(snapshot.activity.heatmap.length >= 1, "expected activity heatmap");
assert.ok(snapshot.battery.tyres.length >= 1, "expected tyre data");
assert.ok(snapshot.trips[0].maxLateralG > 0, "expected maximum lateral acceleration");
assert.ok(snapshot.trips[0].maxSteeringAngleDeg > 0, "expected maximum steering angle");
assert.ok(snapshot.trips[0].maxRearTorqueNm > 0, "expected rear motor torque");
assert.ok(snapshot.trips[0].maxFrontTorqueNm > 0, "expected front motor torque when present");
assert.ok(snapshot.trips[0].maxRearRotorTempC > 0, "expected rear rotor temperature");
assert.ok(snapshot.trips[0].series.some((row) => row.longitudinalG != null && row.lateralG != null), "expected journey force series");
assert.ok(snapshot.trips[0].series.some((row) => row.rearMotorTorqueNm != null && row.rearMotorRpm != null), "expected rear motor series");
assert.ok(snapshot.trips[0].series.some((row) => row.frontMotorTorqueNm != null && row.frontMotorRpm != null), "expected front motor series when present");
assert.ok(snapshot.trips[0].series.some((row) => row.tyreFrontLeftKpa != null && row.tyreRearRightKpa != null), "expected journey tyre series");
assert.ok(snapshot.trips[0].replayEvents.some((row) => row.driverDoorOpen === 1), "expected observed pre-trip driver-door state in replay telemetry");
assert.ok(snapshot.trips[0].replayEvents.some((row) => row.trunkState === 5), "expected observed pre-trip fully-open boot state in replay telemetry");
assert.ok(snapshot.trips[0].series.some((row) => row.gearLevel === 1), "expected observed drive gear state in replay telemetry");
assert.ok(Date.parse(snapshot.trips[0].replaySeries[0].timestampUtc) < Date.parse(snapshot.trips[0].startedAtUtc), "replay telemetry must include the pre-trip context");
assert.ok(Date.parse(snapshot.trips[0].replaySeries.at(-1).timestampUtc) > Date.parse(snapshot.trips[0].endedAtUtc), "replay telemetry must include the post-trip context");
assert.ok(snapshot.trips[0].replaySeries.length <= 300, "replay telemetry must stay within the memory budget");
assert.ok(snapshot.trips[0].series.every((row) => snapshot.trips[0].replaySeries.includes(row)), "journey charts and replay must reuse the same telemetry objects");
assert.deepEqual(snapshot.trips[0].replayEvents.map((row) => row.trunkState).filter((value) => value != null), [1, 2, 5, 6, 9, 1], "boot movement states must remain exact replay events");
assert.ok(snapshot.quality.coverage.every((row) => Array.isArray(row.availableColumns) && Number.isInteger(row.totalColumns)), "expected signal availability metadata");
const detectedCoverageGaps = odometerCoverageGaps({ time: new Uint32Array([100, 101, 180]), columns: { odometer_km: new Float32Array([1000, 1000.02, 1001.2]) } });
assert.equal(detectedCoverageGaps.length, 1, "odometer movement across a telemetry interval must be flagged");
assert.ok(detectedCoverageGaps[0].missingDistanceKm >= 1, "coverage warning must retain the observed odometer distance");

const futureFixtureStart = 1_797_010_000;
function drivingGpx(start) {
  const points = [];
  for (let second = 60; second <= 240; second++) {
    points.push(`<trkpt lat="${38.70 + (second - 60) * .00001}" lon="${-9.10 - (second - 60) * .00001}"><time>${new Date((start + second) * 1000).toISOString()}</time></trkpt>`);
  }
  return `<?xml version="1.0"?><gpx version="1.1" creator="Test"><trk><trkseg>${points.join("")}</trkseg></trk></gpx>`;
}
const futureGpx = drivingGpx(futureFixtureStart);
const futureGpsImport = await importGps(imported.state, new Blob([futureGpx]), "future.gpx");
const futureGpsSnapshot = buildSnapshot(futureGpsImport.state);
assert.equal(futureGpsSnapshot.gps.matchedTripCount, 0);
assert.equal(futureGpsSnapshot.gps.matchedTripCount, 0, "a pending route must not be presented as a matched route");
const pendingHistory = await exportHistory(futureGpsImport.state);
const pendingRestored = await importHistory(pendingHistory);
assert.equal(buildSnapshot(pendingRestored).gps.matchedTripCount, 0, "a retained pending route must remain unmatched");
const futureSource = fixture(50, 42, futureFixtureStart);
const laterImport = await importArchive(pendingRestored, futureSource.buffer.slice(futureSource.byteOffset, futureSource.byteOffset + futureSource.byteLength), "future-fixture.zip", () => {}, 2_000_000_000);
const laterSnapshot = buildSnapshot(laterImport.state);
assert.equal(laterSnapshot.gps.matchedTripCount, 1, "a retained route must be matched automatically when later XPENG telemetry arrives");
assert.ok(laterSnapshot.journeys.some((journey) => journey.gps), "the later journey must expose its matched GPS route");
const mappedHistory = await exportHistory(laterImport.state);
const refreshedWithCarriedGps = await rebuildHistoryFromSources(mappedHistory, [new File([source], "fixture.zip", { type: "application/zip" }), new File([futureSource], "future-fixture.zip", { type: "application/zip" })], [], () => {}, { mode: "desktop", memoryBudgetBytes: 2_000_000_000 });
assert.equal(buildSnapshot(refreshedWithCarriedGps).gps.matchedTripCount, 1, "RAW refresh must preserve GPS routes when the original GPX is not archived");
if (!process.argv[2]) {
  const archiveSources = [new File([source], "fixture.zip"), new File([futureSource], "future-fixture.zip")];
  const archivedGps = new File([drivingGpx(1_797_000_000)], "archived.gpx");
  await assert.rejects(() => rebuildHistoryFromSources(mappedHistory, archiveSources.slice(0, 1)),
    /missing_raw_sources/, "do not replace a backup if its newer rows are absent from RAW");
  await assert.rejects(() => rebuildHistoryFromSources(mappedHistory, archiveSources.slice(1), [archivedGps]),
    /missing_raw_sources/, "loading archived GPS must not bypass coverage checks");
  const refreshedWithPartialGps = await rebuildHistoryFromSources(mappedHistory, archiveSources, [archivedGps]);
  const refreshedSnapshot = buildSnapshot(refreshedWithPartialGps);
  assert.equal(refreshedSnapshot.gps.matchedTripCount, 2, "RAW refresh must retain a .xpeng GPS route when Drive holds a different GPX source");
  assert.deepEqual(refreshedSnapshot.gpsImports.map((row) => row.name).sort(), ["archived.gpx", "future.gpx"]);
  const trimmedState = await importGps(laterImport.state, archivedGps, archivedGps.name, { trimMeters: 35 });
  const trimmedHistory = await exportHistory(trimmedState.state);
  const refreshedWithRepeatedGps = await rebuildHistoryFromSources(trimmedHistory, archiveSources, [archivedGps]);
  assert.equal(buildSnapshot(refreshedWithRepeatedGps).gps.matchedTripCount, 2);
  assert.equal(refreshedWithRepeatedGps.gpsImports.find((row) => row.name === archivedGps.name)?.trimMeters, 35,
    "RAW refresh must keep the original GPS trimming choice when the archive has the same source");
}

const oldGpxStart = 1_797_000_000 - 6 * 24 * 60 * 60;
const oldGpx = `<?xml version="1.0"?><gpx version="1.1" creator="Old test"><trk><trkseg><trkpt lat="38.70" lon="-9.10"><time>${new Date(oldGpxStart * 1000).toISOString()}</time></trkpt><trkpt lat="38.7001" lon="-9.1001"><time>${new Date((oldGpxStart + 60) * 1000).toISOString()}</time></trkpt></trkseg></trk></gpx>`;
const oldGpsImport = await importGps(imported.state, new Blob([oldGpx]), "old.gpx");
buildSnapshot(oldGpsImport.state);
const prunedHistory = await exportHistory(oldGpsImport.state);
const prunedRestored = await importHistory(prunedHistory);
assert.equal(buildSnapshot(prunedRestored).gps.tracks.length, 0, "an unmatched route older than the five-day telemetry window must be pruned");
assert.equal(prunedRestored.gpsImports.length, 1, "pruning coordinates must not remove lightweight GPX import provenance");

const stateWithCharts = setCustomCharts(imported.state, [{ id: "distance", title: "Distance", dataset: "daily", type: "line", x: "date", y: ["distanceKm"], period: "all", groupBy: "none" }]);
const stateWithPreferences = setJourneyGroups(stateWithCharts, [{ groupId:"manual-test", name:"Test outing", journeyIds:["journey-a","journey-b"], tripIds:["trip-a","trip-b"], createdAtUtc:"2026-10-26T10:00:00Z" }]);
const stateWithRawArchive = setRawArchives(stateWithPreferences, [{ sha256: imported.archiveSha256, driveStatus: "retained", driveFileId: "drive-original-1", driveUpdatedAtUtc: "2026-10-27T12:00:00Z" }]);
assert.equal(buildSnapshot(stateWithCharts).customCharts.length, 1, "custom chart definitions must be exposed in the dashboard snapshot");
assert.equal(buildSnapshot(stateWithPreferences).journeyGroups.length, 1, "manual journey groups must be exposed in the dashboard snapshot");
const history = await exportHistory(stateWithRawArchive);
assert.ok(isNativeHistory(new Uint8Array(await history.slice(0, 8).arrayBuffer())), "expected native history signature");
const restored = await importHistory(history);
assert.equal(restored.version, CURRENT_HISTORY_VERSION);
assert.equal(restored.sourceHistoryVersion, CURRENT_HISTORY_VERSION, "the imported history source version must be preserved for migrations and onboarding");
assert.equal(restored.customCharts[0].id, "distance", "custom chart definitions must survive the .xpeng round trip");
assert.equal(restored.journeyGroups[0].groupId, "manual-test", "manual journey groups must survive the .xpeng round trip");
assert.equal(restored.rawArchives[0].driveStatus, "retained", "raw original retention state must survive the .xpeng round trip");
assert.equal(restored.rawArchives[0].driveFileId, "drive-original-1", "the Drive source reference must survive the .xpeng round trip");
const restoredSnapshot = await hydrateSnapshot(restored, buildSnapshot(restored));
assert.equal(restoredSnapshot.trips.length, snapshot.trips.length);
assert.equal(restoredSnapshot.charges.length, snapshot.charges.length);
assert.equal(restoredSnapshot.trips[0].maxSteeringAngleDeg, snapshot.trips[0].maxSteeringAngleDeg);
assert.equal(restoredSnapshot.trips[0].series[0].rearMotorTorqueNm, snapshot.trips[0].series[0].rearMotorTorqueNm);
const historyBytes = new Uint8Array(await history.arrayBuffer());
const segmentedManifestLength = new DataView(historyBytes.buffer, historyBytes.byteOffset + 8, 4).getUint32(0, false);
const segmentedManifest = JSON.parse(new TextDecoder().decode(historyBytes.subarray(12, 12 + segmentedManifestLength)));
const versionSevenManifest = new TextEncoder().encode(JSON.stringify({ ...segmentedManifest, version: 7 }));
const versionSevenHeader = historyBytes.slice(0, 8), versionSevenLength = new Uint8Array(4);
versionSevenHeader[7] = 7;
new DataView(versionSevenLength.buffer).setUint32(0, versionSevenManifest.byteLength, false);
const versionSevenHistory = new Blob([versionSevenHeader, versionSevenLength, versionSevenManifest, historyBytes.subarray(12 + segmentedManifestLength)]);
const versionSevenRestored = await importHistory(versionSevenHistory);
assert.equal(versionSevenRestored.sourceHistoryVersion, 7, "the previous segmented format must remain readable");
const compactCharge = buildSnapshot(versionSevenRestored).charges[0];
const expectedCurve = compactCharge.personalCurve;
const expectedLowSoc = compactCharge.lowSocMinutes;
assert.ok(expectedCurve.some((value) => value > 0));
assert.equal(compactCharge.series, undefined);
for (const shard of versionSevenRestored.shards) {
  for (const charge of shard.summary.charges) {
    delete charge.personalCurve;
    delete charge.lowSocMinutes;
  }
}
const olderSegmented = await importHistory(await exportHistory(versionSevenRestored));
assert.equal(buildSnapshot(olderSegmented).charges[0].personalCurve, undefined);
const curveDetails = await loadRecordDetails(olderSegmented, { chargeCurveIds: [compactCharge.chargeId] });
assert.deepEqual(curveDetails.chargeCurves, [{ chargeId: compactCharge.chargeId, personalCurve: expectedCurve, lowSocMinutes: expectedLowSoc }]);
assert.deepEqual(curveDetails.charges, [], "older histories must load curve summaries without sending full telemetry");
const refreshed = await rebuildHistoryFromSources(versionSevenHistory, [new File([source], "fixture.zip", { type: "application/zip" })], [], () => {}, { mode: "desktop", memoryBudgetBytes: 2_000_000_000 });
assert.equal(refreshed.version, CURRENT_HISTORY_VERSION);
assert.equal(refreshed.sourceHistoryVersion, CURRENT_HISTORY_VERSION);
assert.equal(buildSnapshot(refreshed).trips.length, snapshot.trips.length, "RAW refresh must rebuild current analytics");
assert.equal(refreshed.customCharts[0].id, "distance", "RAW refresh must preserve personal charts");
assert.equal(refreshed.journeyGroups[0].groupId, "manual-test", "RAW refresh must preserve journey groups");
assert.equal(refreshed.rawArchives[0].driveFileId, "drive-original-1", "RAW refresh must preserve source archive references");
const firstShard = segmentedManifest.shards[0].payload;
const legacyBytes = historyBytes.slice(12 + segmentedManifestLength + firstShard.offset, 12 + segmentedManifestLength + firstShard.offset + firstShard.bytes);
const corruptedPayloadHistory = historyBytes.slice();
corruptedPayloadHistory[12 + segmentedManifestLength + firstShard.offset + firstShard.bytes - 1] ^= 1;
await assert.rejects(() => importHistory(new Blob([corruptedPayloadHistory])), /history_integrity/,
  "the history must fail before replacing the current session when a monthly payload is damaged");
const originalManifestLength = new DataView(legacyBytes.buffer, legacyBytes.byteOffset + 8, 4).getUint32(0, false);
for (const version of [3, 4, 5, 6]) {
  const olderManifest = JSON.parse(new TextDecoder().decode(legacyBytes.subarray(12, 12 + originalManifestLength)));
  olderManifest.version = version;
  if (version < 4) delete olderManifest.gps;
  if (version < 5) delete olderManifest.customCharts;
  if (version < 6) delete olderManifest.journeyGroups;
  delete olderManifest.streams.operation.columns.steering_angle_deg;
  const olderManifestBytes = new TextEncoder().encode(JSON.stringify(olderManifest));
  const olderHeader = legacyBytes.slice(0, 8), olderLength = new Uint8Array(4);
  olderHeader[7] = version;
  new DataView(olderLength.buffer).setUint32(0, olderManifestBytes.byteLength, false);
  const olderHistory = new Blob([olderHeader, olderLength, olderManifestBytes, legacyBytes.subarray(12 + originalManifestLength)]);
  const olderRestored = await importHistory(olderHistory);
  assert.equal(olderRestored.version, CURRENT_HISTORY_VERSION);
  assert.equal(olderRestored.sourceHistoryVersion, version, "older portable histories must retain their original source version");
  const olderDetails = await loadRecordDetails(olderRestored, { journeyIds: buildSnapshot(olderRestored).journeys.map((row) => row.journeyId) });
  assert.ok(olderDetails.trips.every((trip) => trip.series.every((row) => row.steeringAngleDeg == null)), "signals absent from older histories must be restored as unavailable");
  assert.equal(buildSnapshot(olderRestored).trips.length, snapshot.trips.length, "an older history with fewer signals must still build a complete dashboard");
}
const corruptManifest = new Uint8Array([88, 80, 69, 78, 71, 65, 0, 5, 0, 0, 0, 1, 123]);
await assert.rejects(() => importHistory(corruptManifest), /history_integrity/, "a malformed manifest must produce a controlled integrity error");
const mobileImported = await importArchive(emptyState(), new Blob([source]), "mobile-fixture.zip", () => {}, { mode: "mobile", memoryBudgetBytes: 1 });
assert.equal(mobileImported.totalRows, imported.totalRows, "mobile streaming import must retain every row without a conservative memory rejection");
const mobileRestored = await importHistory(new Blob([history]));
assert.equal(buildSnapshot(mobileRestored).trips.length, snapshot.trips.length, "mobile history streaming must retain every trip");
const duplicate = await importArchive(restored, source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength), "fixture.zip", () => {}, 2_000_000_000);
assert.equal(duplicate.skipped, true);
if (!process.argv[2]) {
  assert.ok(snapshot.driving.contexts.every((row) => !row.stableConsumption));
  const steadyStart = Math.floor(Date.UTC(2026, 11, 4, 8) / 1000);
  const steadyImport = await importArchive(emptyState(), new Blob([fixture(65, 42, steadyStart, { steady: true })]), "steady.zip");
  const route = Array.from({ length: 37 }, (_, i) => `<trkpt lat="${38 + i * .000812}" lon="-9"><ele>${100 + i * 2}</ele><time>${new Date((steadyStart + 60 + i * 5) * 1000).toISOString()}</time></trkpt>`);
  const gps = await importGps(steadyImport.state, new Blob([`<gpx version="1.1"><trk><trkseg>${route.join("")}</trkseg></trk></gpx>`]), "steady.gpx");
  const curveRows = buildSnapshot(gps.state).driving.contexts.filter((row) => row.stableConsumption);
  assert.ok(curveRows.length >= 2);
  assert.ok(curveRows.every((row) => row.stableConsumption.coveragePct === 100));
  const [band] = buildConsumptionCurve(curveRows, { grade: "uphill", minTemp: 20, verySteady: true });
  assert.equal(band.lower, 60);
  assert.ok(Math.abs(band.consumptionKwh100 - 8 / 65 * 100) < .02);
  assert.equal(band.confidence, "low");
  assert.deepEqual(buildConsumptionCurve(curveRows, { grade: "downhill" }), []);
  for (const shard of gps.state.shards) {
    delete shard.summary.quality.consumptionCurveReady;
    for (const row of shard.summary.driving.contexts) delete row.stableConsumption;
  }
  const oldConsumption = await importHistory(await exportHistory(gps.state));
  assert.deepEqual(buildSnapshot(oldConsumption).driving.pendingConsumptionMonths, ["2026-12"]);
  assert.equal((await loadConsumptionMonth(oldConsumption, "2026-12")).length, curveRows.length);
  for (const shard of gps.state.shards) {
    delete shard.summary.quality.batteryExposureReady;
    for (const row of shard.summary.battery.daily) delete row.socSeconds;
  }
  const described = setOwnershipMetadata(gps.state, {
    softwareUpdates: [{ id: "update", date: "2026-12-04", version: "5.9" }],
    configurations: [{ id: "config", start: "2026-12-04", name: "Winter tyres", kind: "tyres" }],
    ownershipCosts: [{ id: "cost", date: "2026-12-04", amount: 40, kind: "energy", currency: "EUR" }],
  });
  const restoredUse = await importHistory(await exportHistory(described));
  assert.deepEqual(restoredUse.ownership, described.ownership);
  assert.deepEqual(buildSnapshot(restoredUse).quality.pendingExposureMonths, ["2026-12"]);
  assert.equal((await loadConsumptionMonth(restoredUse, "2026-12", "batteryExposure"))[0].socSeconds, 360);
  for (const [speed, expected] of [[25, "urban"], [65, "road"], [110, "motorway"]]) {
    const contextFixture = fixture(speed), contextImport = await importArchive(emptyState(), contextFixture.buffer.slice(contextFixture.byteOffset, contextFixture.byteOffset + contextFixture.byteLength), `${expected}.zip`, () => {}, 2_000_000_000);
    const contexts = buildSnapshot(contextImport.state).driving.contexts;
    assert.ok(contexts.length, `expected ${expected} context rows`);
    assert.ok(contexts.every((row) => row.context === expected), `${speed} km/h fixture should be classified as ${expected}`);
  }
  const changed = fixture(60);
  const overlap = await importArchive(restored, changed.buffer.slice(changed.byteOffset, changed.byteOffset + changed.byteLength), "overlap.zip", () => {}, 2_000_000_000);
  assert.equal(overlap.skipped, false);
  assert.equal(buildSnapshot(overlap.state).quality.coverage.find((row) => row.family === "operation").rows, buildSnapshot(restored).quality.coverage.find((row) => row.family === "operation").rows, "overlap must not duplicate timestamps");
  assert.ok(buildSnapshot(overlap.state).overview.distanceKm > snapshot.overview.distanceKm, "new overlapping values must win");
  const zeroTemperature = fixture(50, 0);
  const zeroTemperatureImport = await importArchive(emptyState(), zeroTemperature.buffer.slice(zeroTemperature.byteOffset, zeroTemperature.byteOffset + zeroTemperature.byteLength), "zero-temperature.zip", () => {}, 2_000_000_000);
  const zeroTemperatureSnapshot = await hydrateSnapshot(zeroTemperatureImport.state, buildSnapshot(zeroTemperatureImport.state));
  assert.equal(zeroTemperatureSnapshot.trips[0].maxRearRotorTempC, null, "zero-only rotor temperature must be treated as unavailable");
  assert.ok(zeroTemperatureSnapshot.trips[0].series.every((row) => row.rearRotorTempC == null), "zero-only rotor temperature series must be unavailable");

  let twoYearState = emptyState();
  for (let month = 0; month < 24; month++) {
    const start = Math.floor(Date.UTC(2024 + Math.floor(month / 12), month % 12, 10, 8) / 1000), monthly = fixture(45 + month % 5, 42, start);
    twoYearState = (await importArchive(twoYearState, monthly.buffer.slice(monthly.byteOffset, monthly.byteOffset + monthly.byteLength), `month-${month + 1}.zip`, () => {}, 2_000_000_000)).state;
  }
  const twoYearSnapshot = buildSnapshot(twoYearState);
  assert.equal(twoYearState.shards.length, 24, "two years must be stored as 24 independently loadable monthly shards");
  assert.equal(twoYearSnapshot.trips.length, 24, "the compact index must retain trips across all monthly shards");
  assert.ok(twoYearSnapshot.trips.every((trip) => !trip.series), "the always-loaded trip index must not retain detailed telemetry");
  const oneJourney = await loadRecordDetails(twoYearState, { journeyIds: [twoYearSnapshot.journeys[0].journeyId] });
  assert.equal(oneJourney.journeys.length, 1, "opening one journey must load only its detailed record");
  assert.ok(oneJourney.trips[0].series.length, "the selected monthly shard must restore detailed telemetry on demand");
  const twoYearHistory = await exportHistory(twoYearState), twoYearRestored = await importHistory(twoYearHistory);
  assert.equal(twoYearRestored.shards.length, 24, "the segmented portable history must preserve all monthly shards");
}

console.log(JSON.stringify({ rows: imported.totalRows, trips: snapshot.trips.length, charges: snapshot.charges.length, distanceKm: snapshot.overview.distanceKm, netEnergyKwh: snapshot.overview.netEnergyKwh, wallEnergyKwh: snapshot.overview.wallEnergyKwh, historyBytes: history.size }));
