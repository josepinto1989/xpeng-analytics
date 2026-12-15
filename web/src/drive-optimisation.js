import { planRawFileRetention } from "./raw-archive-registry.js";

// Never schedule files from another history or an ambiguous Drive listing.
export function rawCandidates(imports, originals) {
  const known = new Set(imports.map(item => item.sha256));
  const files = originals.filter(file => file.id && /^[a-f0-9]{64}$/.test(file.digest) && known.has(file.digest));
  if (new Set(files.map(f => f.digest)).size !== files.length ||
      new Set(files.map(f => f.id)).size !== files.length) return [];
  const { retained, retired } = planRawFileRetention(files, { overlapDays: 1 });
  return retired.map(file => ({
    file, keep: retained.filter(other => Date.parse(other.coverageStartUtc) <= Date.parse(file.coverageEndUtc)
      && Date.parse(other.coverageEndUtc) >= Date.parse(file.coverageStartUtc)),
  })).filter(item => item.keep.length);
}

function compareInWorker(candidate, retained) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./engine/verify-originals.js", import.meta.url), { type: "module" });
    worker.onmessage = event => { worker.terminate(); resolve(event.data === true); };
    worker.onerror = () => { worker.terminate(); reject(new Error("history_integrity")); };
    worker.postMessage({ candidate, retained });
  });
}

export async function verifyCandidates(client, candidates, check, compare = compareInWorker) {
  const verified = [];
  // Reuse a limited number of overlapping retained ZIPs between comparisons.
  const cache = new Map();
  const read = async file => {
    check();
    const result = await client.downloadOriginalExport(file.id);
    check();
    if (result.file.digest !== file.digest || result.file.id !== file.id) throw new Error("history_integrity");
    return { blob: result.blob, digest: file.digest };
  };
  for (const candidate of candidates) {
    const source = await read(candidate.file);
    const retained = [];
    for (const file of candidate.keep) {
      const entry = cache.get(file.id) || await read(file);
      retained.push(entry);
      if (entry.blob.size <= 64 * 1024 * 1024) {
        cache.set(file.id, entry);
        if (cache.size > 2) cache.delete(cache.keys().next().value);
      }
    }
    if (await compare(source, retained)) verified.push(candidate);
    check();
  }
  return verified;
}
