// RAW processing is independent of the container and derived indices.
// Zero denotes missing provenance, including older v8 exports.
export const PROCESSING_REVISION = 1;
export const ANALYSIS_VERSION = 2;
export const INTERVAL_VERSION = 2;
export const CURRENT_HISTORY_VERSION = 8;
export const SUPPORTED_HISTORY_VERSIONS = [3, 4, 5, 6, 7, CURRENT_HISTORY_VERSION];
export const HISTORY_SIGNATURE_BYTES = 8;
export const MAX_LEGACY_HISTORY_BYTES = 512 * 1024 * 1024;
const historyPrefix = [88, 80, 69, 78, 71, 65, 0];

export function identifyHistory(bytes) {
  if (bytes.length >= HISTORY_SIGNATURE_BYTES && historyPrefix.every((value, index) => bytes[index] === value)) {
    if (SUPPORTED_HISTORY_VERSIONS.includes(bytes[7])) return { mode: "native" };
    if (bytes[7] === 2) return { mode: "legacy" };
    return { error: "history_version" };
  }
  if (bytes[0] === 0x1f && bytes[1] === 0x8b && bytes[2] === 8) return { mode: "legacy" };
  return { error: "invalid_history" };
}
