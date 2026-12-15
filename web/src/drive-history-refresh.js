const DAY_MS = 24 * 60 * 60 * 1000;

export function rawSourcesCoverBackup(files, metadata, toleranceMs = DAY_MS) {
  const backupStart = Date.parse(metadata?.coverageStartUtc || "");
  const backupEnd = Date.parse(metadata?.coverageEndUtc || "");
  const ranges = (files || [])
    .map((file) => ({
      start: Date.parse(file.coverageStartUtc || ""),
      end: Date.parse(file.coverageEndUtc || ""),
    }))
    .filter((range) => Number.isFinite(range.start) && Number.isFinite(range.end) && range.end >= range.start)
    .sort((left, right) => left.start - right.start || left.end - right.end);

  if (!Number.isFinite(backupStart) || !Number.isFinite(backupEnd) || backupEnd < backupStart || !ranges.length) return false;

  let coveredUntil = backupStart;
  for (const range of ranges) {
    if (range.end < coveredUntil - toleranceMs) continue;
    if (range.start > coveredUntil + toleranceMs) return false;
    coveredUntil = Math.max(coveredUntil, range.end);
    if (coveredUntil >= backupEnd - toleranceMs) return true;
  }
  return false;
}

// Dates are useful for display only. Match the exact input set in original
// import order, excluding unrelated vehicles, later exports and duplicates.
export function planHistoryRefresh(snapshot, originals, gpsOriginals) {
  function matching(records, files) {
    const byDigest = new Map(files.filter(f => f.id && /^[a-f0-9]{64}$/.test(f.digest)).map(f => [f.digest, f]));
    const needed = new Set(records.map(r => r.sha256));
    return { count: needed.size, files: [...needed].reverse().map(key => byDigest.get(key)).filter(Boolean) };
  }
  const raw = matching(snapshot.imports || [], originals);
  const gps = matching(snapshot.gpsImports || [], gpsOriginals);
  const canRefresh = raw.count > 0 && raw.files.length === raw.count;
  return { rawFiles: raw.files, gpsFiles: gps.files, required: raw.count, canRefresh,
    coversDates: rawSourcesCoverBackup(raw.files, {
      coverageStartUtc: snapshot.overview?.firstUtc, coverageEndUtc: snapshot.overview?.lastUtc,
    }) };
}
