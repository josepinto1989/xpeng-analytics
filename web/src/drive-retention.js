import { identifyHistory } from "./history-version.js";
import { IncrementalSha256 } from "./engine/csv-export.js";

const HISTORY = "xpeng-analytics-history.xpeng";
const RECOVERY = /^xpeng-analytics-recovery-\d{8}T\d{6}Z\.xpeng$/;
const DIGEST = /^[a-f0-9]{64}$/;
const FIELDS = "id,name,parents,trashed,ownedByMe,shared,driveId,modifiedTime,size,mimeType,version,sha256Checksum,appProperties";

function managed(file, folder) {
  const props = file.appProperties;
  return /^[\w-]+$/.test(file.id) && props?.xpengAnalyticsHistory === "1" &&
    !props.xpengOriginalExport && !props.xpengOriginalGps &&
    (file.name === HISTORY || (props.backupRole === "recovery" && RECOVERY.test(file.name))) &&
    file.mimeType === "application/vnd.xpeng.analytics-history" &&
    file.parents?.length === 1 && file.parents[0] === folder && Number(file.size) > 12 &&
    Number.isFinite(Date.parse(file.modifiedTime));
}

async function checksum(blob) {
  const hash = new IncrementalSha256();
  const chunk = 4 * 1024 * 1024;
  for (let i = 0; i < blob.size; i += chunk) {
    hash.update(await blob.slice(i, i + chunk).arrayBuffer());
  }
  return hash.digestHex();
}

// Compare the portable source manifests, not the filename or vehicle model alone.
async function sources(read, size) {
  const first = new Uint8Array(await read(0, Math.min(65536, size)));
  if (first.length < 12 || first[7] !== 8 || identifyHistory(first).mode !== "native") return null;
  const end = 12 + new DataView(first.buffer).getUint32(8, false);
  if (end > 64000012 || end >= size) return null;
  const bytes = end <= first.length ? first.subarray(12, end) : await read(12, end);
  const manifest = JSON.parse(new TextDecoder().decode(bytes));
  if (manifest.format !== "xpeng-analytics-segmented-history" || manifest.version !== 8 ||
      !manifest.model || !Array.isArray(manifest.imports) || !manifest.imports.length ||
      !Array.isArray(manifest.gpsImports) || !manifest.shards?.length) return null;
  const hashes = [...manifest.imports, ...manifest.gpsImports].map(row => row.sha256);
  if (!hashes.every(hash => DIGEST.test(hash))) return null;
  return { model: manifest.model, raw: manifest.imports.map(row => row.sha256),
    gps: manifest.gpsImports.map(row => row.sha256) };
}

function includesSources(current, prior) {
  return prior && current.model === prior.model &&
    prior.raw.every(hash => current.raw.includes(hash)) && prior.gps.every(hash => current.gps.includes(hash));
}

// Called inside the same guarded save. Cleanup must never turn a completed
// upload into a failed save or touch a different vehicle, ZIP or GPS file.
export async function retainHistoryPair({ api, folder, blob, saved, backups, read, write, confirm }) {
  const removed = new Set();
  const result = pending => ({ backups: backups.filter(file => !removed.has(file.id)), retentionPending: pending });
  try {
    const versions = backups.filter(file => managed(file, folder));
    if (versions.length < 3) return result(false);
    const latest = versions[0];
    if (latest.id !== saved.id || Number(latest.size) !== blob.size) return result(true);
    const current = await sources((start, end) => blob.slice(start, end).arrayBuffer(), blob.size);
    if (!current) return result(true);
    const url = file => api + "/files/" + encodeURIComponent(file.id);
    async function verify(file) {
      const response = await read(url(file) + "?fields=" + FIELDS, { cache: "no-store" });
      const row = await response.json();
      if (!managed(row, folder) || row.id !== file.id || row.name !== file.name ||
          row.trashed !== false || row.shared !== false || row.ownedByMe !== true || row.driveId ||
          !row.version || !DIGEST.test(row.sha256Checksum) || row.modifiedTime !== file.modifiedTime ||
          Number(row.size) !== Number(file.size) || (file.version && file.version !== row.version) ||
          (file.sha256Checksum && file.sha256Checksum !== row.sha256Checksum)) throw new Error("changed");
      return { file: row, etag: response.headers.get("etag") };
    }
    const newest = (await verify(latest)).file;
    if (newest.sha256Checksum !== await checksum(blob)) return result(true);
    let previous, previousSources;
    for (const candidate of versions.slice(1)) {
      if (removed.has(candidate.id) || candidate.id === saved.id || Date.parse(candidate.modifiedTime) >= Date.parse(newest.modifiedTime)) continue;
      const { file } = await verify(candidate);
      const prior = await sources(async (start, end) => {
        const response = await read(url(file) + "?alt=media", { cache: "no-store",
          headers: { Range: "bytes=" + start + "-" + (end - 1) } });
        if (response.status !== 206 && !(response.status === 200 && start === 0 && end === Number(file.size))) {
          await response.body?.cancel();
          throw new Error("range");
        }
        const data = await response.arrayBuffer();
        if (data.byteLength !== end - start) throw new Error("range");
        return data;
      }, Number(file.size));
      if (!includesSources(current, prior)) continue;
      if (!previous) { previous = file; previousSources = prior; continue; }
      if (!includesSources(previousSources, prior) || file.id === previous.id || Date.parse(file.modifiedTime) >= Date.parse(previous.modifiedTime)) continue;
      await confirm(newest.id);
      await verify(newest);
      await verify(previous);
      const { etag } = await verify(file);
      const response = await write(url(file) + "?fields=id,trashed", {
        method: "PATCH", headers: { "Content-Type": "application/json", ...(etag && { "If-Match": etag }) },
        body: JSON.stringify({ trashed: true }),
      });
      const moved = await response.json();
      if (moved.id !== file.id || moved.trashed !== true) return result(true);
      removed.add(file.id);
    }
    return result(false);
  } catch {
    return result(true);
  }
}
