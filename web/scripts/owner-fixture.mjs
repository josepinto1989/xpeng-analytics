import { fixture } from "./synthetic-vehicle-fixture.mjs";
import { emptyState, importArchive, importGps, exportHistory } from "../src/engine/native-engine.js";

// A flat synthetic route, with independent battery currents in two speed bands.
export async function ownerFixture(repetitions = 1) {
  let state = emptyState();
  const sources = [], tracks = [];
  for (let i = 0; i < repetitions * 2; i++) {
    const speed = i % 2 ? 110 : 65;
    const start = Date.UTC(2026, 11, 12 - i * 2, 8) / 1000;
    const bytes = fixture(speed, 40, start, { steady: true, chargeSeconds: 300, current: speed === 65 ? 24 : 50 });
    const zip = new File([bytes], `sample-${i}.zip`);
    sources.push(zip);
    state = (await importArchive(state, zip, zip.name)).state;
    const points = Array.from({ length: 37 }, (_, j) => `<trkpt lat="${1 + j * speed / 80000}" lon="1"><ele>100</ele><time>${new Date((start + 60 + j * 5) * 1000).toISOString()}</time></trkpt>`);
    const gps = new File([`<gpx version="1.1"><trk><trkseg>${points.join("")}</trkseg></trk></gpx>`], `track-${i}.gpx`);
    tracks.push(gps);
    state = (await importGps(state, gps, gps.name)).state;
  }
  return { state, sources, tracks, history: await exportHistory(state) };
}
