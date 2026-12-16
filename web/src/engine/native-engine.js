// Streaming, columnar browser architecture inspired by LogbooX.
// See THIRD_PARTY_NOTICES.md for attribution and the MIT licence notice.
import { GPX_LIMITS, distanceMeters, gpsSnapshot, looksLikeGpsCsv, parseGpxText, parseGpsCsvText } from "./gpx.js";
import { validateCustomCharts } from "../custom-charts.js";
import { validateJourneyGroups } from "../journey-groups.js";
import { validateOwnershipMetadata } from "../ownership-metadata.js";
import { mergeRawArchiveRegistry, normaliseRawArchiveRegistry, rawArchiveRecord } from "../raw-archive-registry.js";
import { bestZeroToHundredSeconds } from "../lifetime-highlights.js";
import { APP_VERSION } from "../version.js";
import { PROCESSING_REVISION, ANALYSIS_VERSION, INTERVAL_VERSION, CURRENT_HISTORY_VERSION, SUPPORTED_HISTORY_VERSIONS } from "../history-version.js";
import { ExportFileBuilder, createStoredZip, csvCell, updateCrc32 } from "./csv-export.js";
import { chargeCurveSummary } from "../charging-lab.js";

const FAMILY_MARKERS = {
  operation: "driving_operation",
  energy: "driving_power_energy",
  status: "driving_status",
};

const SPECS = {
  operation: [
    ["esp_vehspd", "speed_kmh", ["esp_vehspd", "ipb_vehspd"], (x) => x < 0 || x > 220],
    ["esp_vehlongaccel", "longitudinal_accel", ["esp_vehlongaccel", "ipb_vehlongaccel_e2e"]],
    ["esp_vehlateralaccel", "lateral_accel", ["esp_vehlateralaccel", "ipb_vehlateralaccel_e2e"]],
    ["cdcu_totalodometer", "odometer_km", null, (x) => x < 0 || x > 2_000_000],
    ["eps_steeringangle", "steering_angle_deg", null, (x) => Math.abs(x) > 900],
    ["eps_steeringanglespd", "steering_speed_deg_s", null, (x) => Math.abs(x) > 2_000],
    ["ldcu_accpedalsig", "accelerator_pct", null, (x) => x < 0 || x > 100],
    ["ldcu_brkpedalst", "brake_status", ["ldcu_brkpedalst", "ipb_brkpedalst", "esp_brkpedalst"], (x) => !Number.isInteger(x) || x < 0 || x > 1],
    ["ldcu_currentgearlev", "gear_level", null, (x) => !Number.isInteger(x) || x < 1 || x > 4],
  ],
  energy: [
    ["ipuf_actrotspd", "front_motor_rpm"], ["ipur_actrotspd", "rear_motor_rpm"],
    ["ipuf_acttorq", "front_motor_torque_nm"], ["ipur_acttorq", "rear_motor_torque_nm"],
    ["ipuf_rotoracttemp", "front_rotor_temp_c"], ["ipur_rotoracttemp", "rear_rotor_temp_c"],
    ["bms_battvolt", "pack_voltage_v", null, (x) => x < 250 || x > 800],
    ["bms_battcurr", "pack_current_a", null, (x) => Math.abs(x) > 1_000],
    ["ldcu_chrgpwr", "charge_power_kw", null, (x) => x < 0 || x > 400],
    ["ldcu_bms_soc_disp", "soc_pct", null, (x) => x < 0 || x > 100],
    ["bms_batttempmax_gb", "battery_temp_max_c", null, (x) => x < -30 || x > 90],
    ["bms_batttempmin_gb", "battery_temp_min_c", null, (x) => x < -30 || x > 90],
    ["bms_celltempmaxnum_gb", "hottest_cell_index"], ["bms_celltempminnum_gb", "coldest_cell_index"],
    ["ldcu_dstbatdisp_dynamic", "displayed_range_km", null, (x) => x < 0 || x > 1_000],
  ],
  status: [
    ["ldcu_driverdoorajarst", "driver_door_ajar", null, (x) => !Number.isInteger(x) || x < 0 || x > 1], ["rdcu_psngrdoorajarst", "passenger_door_ajar", null, (x) => !Number.isInteger(x) || x < 0 || x > 1],
    ["ldcu_rldoorajarst", "rear_left_door_ajar", null, (x) => !Number.isInteger(x) || x < 0 || x > 1], ["rdcu_rrdoorajarst", "rear_right_door_ajar", null, (x) => !Number.isInteger(x) || x < 0 || x > 1],
    ["ldcu_flwinposstfb", "front_left_window_position", null, (x) => !Number.isInteger(x) || x < 0 || x > 5], ["ldcu_rlwinposstfb", "rear_left_window_position", null, (x) => !Number.isInteger(x) || x < 0 || x > 5],
    ["frwinposstfb", "front_right_window_position", ["frwinposstfb", "rdcu_frwinposstfb", "ldcu_frwinposstfb"], (x) => !Number.isInteger(x) || x < 0 || x > 5],
    ["rrwinposstfb", "rear_right_window_position", ["rrwinposstfb", "rdcu_rrwinposstfb", "ldcu_rrwinposstfb"], (x) => !Number.isInteger(x) || x < 0 || x > 5],
    ["rdm_tropenersts", "trunk_open_status", null, (x) => !Number.isInteger(x) || x < 0 || x > 10, (raw) => raw.trim().toUpperCase() === "A" ? 10 : Number.parseFloat(raw)],
    ["ldcu_tpmsprfl", "tyre_pressure_fl_kpa", null, (x) => x < 100 || x > 400],
    ["ldcu_tpmsprfr", "tyre_pressure_fr_kpa", null, (x) => x < 100 || x > 400],
    ["ldcu_tpmsprrl", "tyre_pressure_rl_kpa", null, (x) => x < 100 || x > 400],
    ["ldcu_tpmsprrr", "tyre_pressure_rr_kpa", null, (x) => x < 100 || x > 400],
  ],
};

const CENTRAL = 0x02014b50, END = 0x06054b50, LOCAL = 0x04034b50;
const MOVING = 1, TRIP_BREAK = 300, JOURNEY_BREAK = 3600, CHARGE_POWER = 0.2, CHARGE_BREAK = 600, MAX_GAP = 10;
const REPLAY_CONTEXT_SECONDS = 60, REPLAY_SERIES_LIMIT = 300;
const HISTORY_MAGIC_PREFIX = new Uint8Array([88, 80, 69, 78, 71, 65, 0]);
const HISTORY_VERSION = CURRENT_HISTORY_VERSION;
const LEGACY_HISTORY_VERSION = 6;
const HISTORY_MAGIC = new Uint8Array([...HISTORY_MAGIC_PREFIX, HISTORY_VERSION]);
const HISTORY_FORMAT = "xpeng-analytics-columnar-history";
const GPS_PENDING_RETENTION_SECONDS = 5 * 24 * 60 * 60;

class ChunkedGrower {
  constructor(Type, chunkSize = 65_536) {
    this.Type = Type;
    this.chunkSize = Math.max(1_024, chunkSize);
    this.chunks = [];
    this.current = null;
    this.currentLength = 0;
    this.length = 0;
  }

  push(value) {
    if (!this.current || this.currentLength === this.current.length) {
      this.current = new this.Type(this.chunkSize);
      this.currentLength = 0;
      this.chunks.push(this.current);
    }
    this.current[this.currentLength++] = value;
    this.length++;
  }

  setLast(value) {
    if (!this.length || !this.current) return;
    this.current[this.currentLength - 1] = value;
  }

  finish() {
    const output = new this.Type(this.length);
    let offset = 0;
    for (let index = 0; index < this.chunks.length; index++) {
      const chunk = this.chunks[index];
      const count = index === this.chunks.length - 1 ? this.currentLength : chunk.length;
      output.set(chunk.subarray(0, count), offset);
      offset += count;
    }
    this.chunks = [];
    this.current = null;
    this.currentLength = 0;
    this.length = 0;
    return output;
  }
}

const finite = Number.isFinite;
const rounded = (value, digits = 2) => finite(value) ? Number(value.toFixed(digits)) : null;
const sum = (items, key) => items.reduce((total, item) => total + (finite(item[key]) ? item[key] : NaN), 0);
const durationSeconds = row => {
  const ms = Date.parse(row.endedAtUtc) - Date.parse(row.startedAtUtc);
  return finite(ms) && ms >= 0 ? ms / 1000 : (row.durationMinutes || 0) * 60;
};
const average = (values) => { const valid = values.filter(finite); return valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : NaN; };
const median = (values) => { const valid = values.filter(finite).sort((a, b) => a - b); if (!valid.length) return NaN; const i = Math.floor(valid.length / 2); return valid.length % 2 ? valid[i] : (valid[i - 1] + valid[i]) / 2; };
const percentile = (values, p) => { const valid = values.filter(finite).sort((a, b) => a - b); if (!valid.length) return NaN; const at = (valid.length - 1) * p, lo = Math.floor(at), hi = Math.ceil(at); return valid[lo] + (valid[hi] - valid[lo]) * (at - lo); };
const iso = (seconds) => finite(seconds) ? new Date(seconds * 1000).toISOString() : null;
const id = (prefix, start, end) => `${prefix}_${start}_${end}`;

function findEnd(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let offset = bytes.length - 22, min = Math.max(0, bytes.length - 65_557); offset >= min; offset--) {
    if (view.getUint32(offset, true) === END) return offset;
  }
  throw new Error("invalid_archive");
}

function sourceLength(source) {
  if (typeof Blob !== "undefined" && source instanceof Blob) return source.size;
  if (source instanceof ArrayBuffer) return source.byteLength;
  if (ArrayBuffer.isView(source)) return source.byteLength;
  throw new Error("invalid_archive");
}

function sourceBytes(source) {
  if (source instanceof ArrayBuffer) return new Uint8Array(source);
  if (ArrayBuffer.isView(source)) return new Uint8Array(source.buffer, source.byteOffset, source.byteLength);
  return null;
}

async function readSourceRange(source, start, end) {
  const length = sourceLength(source);
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end < start || end > length) throw new Error("invalid_archive");
  if (typeof Blob !== "undefined" && source instanceof Blob) return new Uint8Array(await source.slice(start, end).arrayBuffer());
  return sourceBytes(source).subarray(start, end);
}

async function sourceDigest(source) {
  const bytes = typeof Blob !== "undefined" && source instanceof Blob
    ? await source.arrayBuffer()
    : sourceBytes(source);
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((value) => value.toString(16).padStart(2, "0")).join("");
}

async function listEntries(source) {
  const length = sourceLength(source), tailStart = Math.max(0, length - 65_557);
  const tail = await readSourceRange(source, tailStart, length), tailView = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
  const end = findEnd(tail), count = tailView.getUint16(end + 10, true), directorySize = tailView.getUint32(end + 12, true), directoryOffset = tailView.getUint32(end + 16, true);
  if (directoryOffset + directorySize > length) throw new Error("invalid_archive");
  const bytes = await readSourceRange(source, directoryOffset, directoryOffset + directorySize);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), decoder = new TextDecoder();
  const entries = []; let offset = 0;
  for (let i = 0; i < count; i++) {
    if (offset + 46 > bytes.length || view.getUint32(offset, true) !== CENTRAL) throw new Error("invalid_archive");
    const method = view.getUint16(offset + 10, true), compressedSize = view.getUint32(offset + 20, true), uncompressedSize = view.getUint32(offset + 24, true);
    const nameLength = view.getUint16(offset + 28, true), extraLength = view.getUint16(offset + 30, true), commentLength = view.getUint16(offset + 32, true), localOffset = view.getUint32(offset + 42, true);
    if (offset + 46 + nameLength + extraLength + commentLength > bytes.length) throw new Error("invalid_archive");
    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLength));
    entries.push({ name, expectedCrc: view.getUint32(offset + 16, true), method, compressedSize, uncompressedSize, localOffset });
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

function familyForName(name) {
  const lower = name.toLowerCase();
  return Object.entries(FAMILY_MARKERS).find(([, marker]) => lower.includes(marker) && lower.endsWith(".csv"))?.[0] ?? null;
}

function partOrder(name) {
  const match = name.toLowerCase().match(/_part(\d+)\.csv$/);
  return match ? Number(match[1]) + 1 : 0;
}

async function entryStream(source, entry) {
  const header = await readSourceRange(source, entry.localOffset, entry.localOffset + 30);
  const view = new DataView(header.buffer, header.byteOffset, header.byteLength);
  if (header.length !== 30 || view.getUint32(0, true) !== LOCAL) throw new Error("invalid_archive");
  const nameLength = view.getUint16(26, true), extraLength = view.getUint16(28, true);
  const start = entry.localOffset + 30 + nameLength + extraLength;
  if (start + entry.compressedSize > sourceLength(source) ||
      (entry.method === 0 && entry.compressedSize !== entry.uncompressedSize)) throw new Error("invalid_archive");
  const blob = typeof Blob !== "undefined" && source instanceof Blob
    ? source.slice(start, start + entry.compressedSize)
    : new Blob([await readSourceRange(source, start, start + entry.compressedSize)]);
  if (view.getUint16(8, true) !== entry.method ||
      (!(view.getUint16(6, true) & 8) && view.getUint32(14, true) !== entry.expectedCrc)) throw new Error("invalid_archive");
  let stream = blob.stream();
  if (entry.method === 8) stream = stream.pipeThrough(new DecompressionStream("deflate-raw"));
  else if (entry.method !== 0) throw new Error("invalid_archive");
  let remaining = entry.uncompressedSize, crc = 0xffffffff;
  return stream.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      crc = updateCrc32(crc, chunk);
      remaining -= chunk.byteLength;
      if (remaining < 0) throw new Error("invalid_archive");
      controller.enqueue(chunk);
    },
    flush() { if (remaining !== 0 || ((crc ^ 0xffffffff) >>> 0) !== entry.expectedCrc) throw new Error("invalid_archive"); },
  }));
}

// Compare complete records, including fields the analytics engine ignores.
// Neither the date range nor agreement of dashboard totals proves redundancy.
async function* originalRows(archive, family, vehicle) {
  let last = -1;
  for (const entry of archive.entries.filter(item => familyForName(item.name) === family)
      .sort((a, b) => partOrder(a.name) - partOrder(b.name))) {
    const stream = await entryStream(archive.blob, entry);
    const reader = stream.pipeThrough(new TextDecoderStream("utf-8", { fatal: true })).getReader();
    let pending = "", header, timer, model, width;
    try {
      while (true) {
        const { value = "", done } = await reader.read();
        const lines = (pending + value).split("\n");
        pending = done ? "" : lines.pop();
        if (pending.length > 1048576) throw new Error("invalid_data");
        for (const row of lines) {
          const line = row.endsWith("\r") ? row.slice(0, -1) : row;
          if (!line) continue;
          if (/["\r]/.test(line)) throw new Error("invalid_data");
          const fields = line.split(",");
          if (!header) {
            header = line;
            const names = fields.map(field => field.trim().toLowerCase());
            timer = names.indexOf("timer");
            model = names.indexOf("vmodel");
            width = fields.length;
            if (timer < 0 || model < 0) throw new Error("invalid_data");
            continue;
          }
          const time = Number(fields[timer]);
          if (fields.length !== width || !fields[timer] || !Number.isSafeInteger(time) ||
              time <= last || !fields[model].trim()) throw new Error("invalid_data");
          last = time;
          vehicle.model = compatibleModel(vehicle.model, fields[model]);
          yield { time, header, line };
        }
        if (done) break;
      }
    } finally { await reader.cancel().catch(() => {}); }
  }
  if (last < 0) throw new Error("missing_raw_sources");
}

export async function verifyRawRedundancy(candidate, retained) {
  if (!retained.length) return false;
  const archives = [];
  for (const { blob, digest } of [candidate, ...retained]) {
    if (await sourceDigest(blob) !== digest) throw new Error("history_integrity");
    const entries = (await listEntries(blob)).filter(e => e.uncompressedSize || !e.name.endsWith("/"));
    if (entries.some(e => !familyForName(e.name))) return false;
    archives.push({ blob, entries });
  }
  const vehicle = { model: "" };
  for (const family of CSV_FAMILIES) {
    const streams = archives.slice(1).map(a => originalRows(a, family, vehicle));
    try {
      const heads = await Promise.all(streams.map(s => s.next()));
      for await (const row of originalRows(archives[0], family, vehicle)) {
        let found = false;
        for (let i = 0; i < streams.length; i++) {
          while (!heads[i].done && heads[i].value.time < row.time) heads[i] = await streams[i].next();
          const other = heads[i].value;
          if (other?.time !== row.time) continue;
          if (other.header !== row.header || other.line !== row.line) return false;
          found = true;
        }
        if (!found) return false;
      }
      // Finish the streams so CRC, ordering and model checks cover every part.
      for (const stream of streams) while (!(await stream.next()).done) { /* drain */ }
    } finally { await Promise.all(streams.map(stream => stream.return())); }
  }
  return Boolean(vehicle.model);
}

function keepLast(time) {
  let sorted = true;
  for (let i = 1; i < time.length; i++) if (time[i] < time[i - 1]) { sorted = false; break; }
  const order = sorted ? null : new Uint32Array(time.length);
  if (order) {
    for (let index = 0; index < order.length; index++) order[index] = index;
    order.sort((a, b) => time[a] - time[b] || a - b);
  }
  const keep = new Uint32Array(time.length); let count = 0, duplicates = 0;
  for (let p = 0; p < time.length; p++) {
    const index = sorted ? p : order[p], value = time[index];
    if (count && time[keep[count - 1]] === value) { keep[count - 1] = index; duplicates++; }
    else keep[count++] = index;
  }
  return { keep: keep.slice(0, count), duplicates, wasUnsorted: !sorted };
}

function selectedFieldReader(header, indexes) {
  const selected = [...new Set(indexes.filter((index) => index >= 0))].sort((a, b) => a - b);
  const slotByColumn = new Int16Array(header.length); slotByColumn.fill(-1);
  selected.forEach((column, slot) => { slotByColumn[column] = slot; });
  const values = new Array(selected.length).fill("");
  const read = (line) => {
    values.fill("");
    let column = 0, start = 0;
    for (let index = 0; index <= line.length; index++) {
      if (index !== line.length && line.charCodeAt(index) !== 44) continue;
      if (column < slotByColumn.length) {
        const slot = slotByColumn[column];
        if (slot >= 0) values[slot] = line.slice(start, index);
      }
      column++;
      start = index + 1;
    }
    return values;
  };
  const slot = (column) => column >= 0 && column < slotByColumn.length ? slotByColumn[column] : -1;
  return { read, slot };
}

function compatibleModel(first, second) {
  const a = String(first || "").trim(), b = String(second || "").trim();
  if (a && b && a.toUpperCase() !== b.toUpperCase()) throw new Error("vehicle_mismatch");
  return a || b;
}

async function parseFamily(source, entries, family, report, totals, profile) {
  const specs = SPECS[family], chunkRows = profile?.mode === "mobile" ? 32_768 : 131_072;
  const times = new ChunkedGrower(Uint32Array, chunkRows), builders = Object.fromEntries(specs.map(([, target]) => [target, new ChunkedGrower(Float32Array, chunkRows)]));
  const invalidFields = {}, unknownColumns = new Set(); let inputRows = 0, invalidTimers = 0, model = "", parsedBytes = 0, duplicates = 0, wasUnsorted = false, lastTimer = -1;
  for (const entry of entries.sort((a, b) => partOrder(a.name) - partOrder(b.name) || a.name.localeCompare(b.name))) {
    const reader = (await entryStream(source, entry)).getReader(), decoder = new TextDecoder("utf-8");
    let carry = "", header = null, timerIndex = -1, modelIndex = -1, plan = [], fieldReader = null;
    const append = (line) => {
      const fields = fieldReader.read(line); inputRows++;
      const timer = Number(fields[fieldReader.slot(timerIndex)]);
      if (!Number.isSafeInteger(timer) || timer < 0 || timer > 0xffffffff) { invalidTimers++; return; }
      if (modelIndex >= 0) model = compatibleModel(model, fields[fieldReader.slot(modelIndex)]);
      const replaceLast = timer === lastTimer;
      if (timer < lastTimer) wasUnsorted = true;
      if (replaceLast) { times.setLast(timer); duplicates++; }
      else times.push(timer);
      for (const field of plan) {
        const raw = field.slot >= 0 ? fields[field.slot] : ""; let value = raw ? (field.parse ? field.parse(raw) : Number.parseFloat(raw)) : NaN;
        if (!finite(value) || field.invalid?.(value)) { if (raw && finite(Number.parseFloat(raw))) invalidFields[field.source] = (invalidFields[field.source] || 0) + 1; value = NaN; }
        if (replaceLast) builders[field.target].setLast(value);
        else builders[field.target].push(value);
      }
      lastTimer = timer;
    };
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      parsedBytes += value.byteLength; totals.parsed += value.byteLength;
      if (totals.parsed > totals.uncompressed + 1024 * 1024) throw new Error("invalid_archive");
      carry += decoder.decode(value, { stream: true });
      let start = 0;
      for (;;) {
        const newline = carry.indexOf("\n", start); if (newline < 0) break;
        let line = carry.slice(start, newline); if (line.endsWith("\r")) line = line.slice(0, -1); start = newline + 1;
        if (!line) continue;
        if (!header) {
          if (line.charCodeAt(0) === 0xfeff) line = line.slice(1);
          header = line.split(",").map((v) => v.trim().toLowerCase()); timerIndex = header.indexOf("timer"); modelIndex = header.indexOf("vmodel");
          if (timerIndex < 0) throw new Error("invalid_data");
          const known = new Set(["vin", "vmodel", "timer", "ds", ...specs.flatMap(([source, , aliases]) => aliases ?? [source]).map((v) => v.toLowerCase())]);
          header.filter((name) => !known.has(name)).forEach((name) => unknownColumns.add(name));
          plan = specs.map(([source, target, aliases, invalid, parse]) => ({ source, target, invalid, parse, index: (aliases ?? [source]).map((name) => header.indexOf(name.toLowerCase())).find((candidate) => candidate >= 0) ?? -1 }));
          fieldReader = selectedFieldReader(header, [timerIndex, modelIndex, ...plan.map((field) => field.index)]);
          plan.forEach((field) => { field.slot = fieldReader.slot(field.index); });
          continue;
        }
        append(line);
      }
      carry = start ? carry.slice(start) : carry;
      report(10 + totals.parsed / totals.uncompressed * 58, "native_parse", `${family} · ${inputRows.toLocaleString("en")} rows`);
    }
    carry += decoder.decode();
    if (carry.trim()) {
      const line = carry.endsWith("\r") ? carry.slice(0, -1) : carry;
      if (header) append(line);
    }
  }
  const rawTime = times.finish(), rawColumns = Object.fromEntries(specs.map(([, target]) => [target, builders[target].finish()]));
  let time = rawTime, columns = rawColumns, ordered = null;
  if (wasUnsorted) {
    ordered = keepLast(rawTime);
    duplicates += ordered.duplicates;
    time = new Uint32Array(ordered.keep.length);
    columns = {};
    for (let i = 0; i < ordered.keep.length; i++) time[i] = rawTime[ordered.keep[i]];
    for (const [, target] of specs) {
      const raw = rawColumns[target], output = new Float32Array(ordered.keep.length);
      for (let i = 0; i < ordered.keep.length; i++) output[i] = raw[ordered.keep[i]];
      columns[target] = output;
    }
  }
  const emptyColumns = [];
  for (const [, target] of specs) {
    let nonNull = 0;
    for (let i = 0; i < columns[target].length; i++) if (finite(columns[target][i])) nonNull++;
    if (!nonNull) emptyColumns.push(target);
  }
  return { family, time, columns, model, stats: { inputRows, uniqueRows: time.length, duplicates, invalidTimers, invalidFields, unknownColumns: [...unknownColumns], emptyColumns, wasUnsorted, uncompressedBytes: parsedBytes } };
}

function mergeStream(oldStream, fresh) {
  if (!oldStream) return fresh;
  const a = oldStream.time, b = fresh.time, select = new Int32Array(a.length + b.length); let i = 0, j = 0, n = 0;
  while (i < a.length || j < b.length) {
    if (j >= b.length || (i < a.length && a[i] < b[j])) select[n++] = -(++i);
    else if (i >= a.length || b[j] < a[i]) select[n++] = ++j;
    else { i++; select[n++] = ++j; }
  }
  const time = new Uint32Array(n), columns = {}, emptyColumns = [];
  for (let k = 0; k < n; k++) time[k] = select[k] > 0 ? b[select[k] - 1] : a[-select[k] - 1];
  for (const [, target] of SPECS[fresh.family]) {
    const output = new Float32Array(n), ac = oldStream.columns[target], bc = fresh.columns[target]; let nonNull = 0;
    for (let k = 0; k < n; k++) { output[k] = select[k] > 0 ? bc[select[k] - 1] : ac[-select[k] - 1]; if (finite(output[k])) nonNull++; }
    if (!nonNull) emptyColumns.push(target);
    columns[target] = output;
  }
  const unknownColumns = [...new Set([...(oldStream.stats?.unknownColumns || []), ...(fresh.stats?.unknownColumns || [])])];
  return { family: fresh.family, time, columns, model: fresh.model || oldStream.model, stats: { ...fresh.stats, uniqueRows: n, mergedRows: n, emptyColumns, unknownColumns } };
}

export function emptyState() { return { format: HISTORY_FORMAT, version: HISTORY_VERSION, streams: {}, imports: [], rawArchives: [], model: "", gpsTracks: [], gpsSelectedTracks: [], gpsImports: [], customCharts: [], journeyGroups: [], ownership: validateOwnershipMetadata() }; }

export function setCustomCharts(state, charts) {
  const customCharts = validateCustomCharts(charts);
  if (state.segmented) return { ...state, version: HISTORY_VERSION, customCharts, snapshot: { ...state.snapshot, customCharts } };
  return { ...state, version: HISTORY_VERSION, customCharts };
}

export function setJourneyGroups(state, groups) {
  const journeyGroups = validateJourneyGroups(groups);
  if (state.segmented) return { ...state, version: HISTORY_VERSION, journeyGroups, snapshot: { ...state.snapshot, journeyGroups } };
  return { ...state, version: HISTORY_VERSION, journeyGroups };
}

export function setOwnershipMetadata(state, value) {
  const ownership = validateOwnershipMetadata(value);
  if (state.segmented) return { ...state, version: HISTORY_VERSION, ownership, snapshot: { ...state.snapshot, ownership } };
  return { ...state, version: HISTORY_VERSION, ownership };
}

export function setRawArchives(state, updates) {
  const rawArchives = mergeRawArchiveRegistry(state.rawArchives, updates);
  if (state.segmented) return { ...state, rawArchives, snapshot: { ...state.snapshot, rawArchives } };
  return { ...state, rawArchives };
}

async function importArchiveRaw(state, source, filename, report, processingProfile = {}, knownDigest = null) {
  const profile = typeof processingProfile === "number" ? { memoryBudgetBytes: processingProfile, mode: "desktop" } : processingProfile;
  const digest = knownDigest || await sourceDigest(source);
  const existing = state.imports.find((item) => item.sha256 === digest);
  if (existing) return { state, skipped: true, archiveSha256: digest, totalRows: 0, sourceStartUtc: existing.sourceStartUtc || null, sourceEndUtc: existing.sourceEndUtc || null };
  const all = await listEntries(source), entries = all.filter((entry) => familyForName(entry.name));
  const families = new Set(entries.map((entry) => familyForName(entry.name)));
  if (!["operation", "energy", "status"].every((name) => families.has(name))) throw new Error("missing_families");
  const uncompressed = entries.reduce((n, entry) => n + entry.uncompressedSize, 0);
  report(6, "native_scan", `${(uncompressed / 1024 / 1024).toFixed(0)} MB`);
  const totals = { parsed: 0, uncompressed }, fresh = {};
  for (const family of ["operation", "energy", "status"]) fresh[family] = await parseFamily(source, entries.filter((entry) => familyForName(entry.name) === family), family, report, totals, profile);
  Object.values(fresh).reduce((model, stream) => compatibleModel(model, stream.model), state.model);
  report(70, "native_merge", "Merging overlapping exports");
  const streams = {};
  for (const family of ["operation", "energy", "status"]) streams[family] = mergeStream(state.streams[family], fresh[family]);
  const sourceStartUtc = Math.min(...Object.values(fresh).map((stream) => stream.time[0])), sourceEndUtc = Math.max(...Object.values(fresh).map((stream) => stream.time.at(-1)));
  const imported = { name: filename, sha256: digest, byteLength: sourceLength(source), rows: Object.values(fresh).reduce((n, stream) => n + stream.stats.inputRows, 0), completedAtUtc: new Date().toISOString(), sourceStartUtc: iso(sourceStartUtc), sourceEndUtc: iso(sourceEndUtc) };
  const rawArchive = rawArchiveRecord(imported, { driveStatus: "not_archived" });
  return { state: { ...state, streams, model: Object.values(fresh).find((stream) => stream.model)?.model || state.model, imports: [imported, ...state.imports], rawArchives: rawArchive ? [rawArchive, ...(state.rawArchives || [])] : (state.rawArchives || []) }, skipped: false, archiveSha256: digest, totalRows: imported.rows, sourceStartUtc: imported.sourceStartUtc, sourceEndUtc: imported.sourceEndUtc };
}

async function streamText(stream) {
  return new Response(stream).text();
}

async function importGpsRaw(state, source, filename, options = {}, report = () => {}, knownDigest = null) {
  const digest = knownDigest ?? await sourceDigest(source);
  const lower = String(filename || "").toLowerCase();
  const tracks = [];
  const parse = (name, text) => {
    const parsed = name.toLowerCase().endsWith(".csv")
      ? parseGpsCsvText(text, { sourceName: name, sourceSha256: digest, startIndex: tracks.length, trimMeters: options.trimMeters || 0 })
      : parseGpxText(text, { sourceName: name, sourceSha256: digest, startIndex: tracks.length, trimMeters: options.trimMeters || 0 });
    const pointCount = tracks.reduce((total, track) => total + track.time.length, 0) + parsed.reduce((total, track) => total + track.time.length, 0);
    if (pointCount > GPX_LIMITS.maxPoints) throw new Error("invalid_gpx");
    tracks.push(...parsed);
  };
  if (lower.endsWith(".gpx")||lower.endsWith(".csv")) {
    if (sourceLength(source) > GPX_LIMITS.maxBytes) throw new Error("invalid_gpx");
    const text = typeof Blob !== "undefined" && source instanceof Blob
      ? await source.text()
      : new TextDecoder().decode(sourceBytes(source));
    parse(filename || (lower.endsWith(".csv")?"track.csv":"track.gpx"), text);
  } else if (lower.endsWith(".zip")) {
    const candidates=(await listEntries(source)).filter((entry)=>/\.(gpx|csv)$/i.test(entry.name)&&entry.uncompressedSize<=GPX_LIMITS.maxBytes);
    let totalBytes = 0, accepted = 0;
    for (const [index, entry] of candidates.entries()) {
      // Do not retain decoded CSV previews for the entire archive.
      const text = await streamText(await entryStream(source, entry));
      if (entry.name.toLowerCase().endsWith(".csv") && !looksLikeGpsCsv(text)) continue;
      totalBytes += entry.uncompressedSize;
      accepted++;
      if (accepted > 500 || totalBytes > GPX_LIMITS.maxBytes * 2) throw new Error("invalid_gpx");
      report(8 + index / candidates.length * 52, "gps_parse", entry.name);
      parse(entry.name, text);
    }
    if (!accepted) throw new Error("invalid_gpx");
  } else throw new Error("invalid_gpx");
  const imported = { name: filename, sha256: digest, trackCount: tracks.length, pointCount: tracks.reduce((total, track) => total + track.time.length, 0), trimMeters: Number(options.trimMeters || 0), completedAtUtc: new Date().toISOString() };
  const existingTrackIds = new Set(tracks.map((track) => track.trackId));
  return {
    state: { ...state, version: HISTORY_VERSION, gpsTracks: [...(state.gpsTracks || []).filter((track) => !existingTrackIds.has(track.sourceTrackId || track.trackId)), ...tracks], gpsSelectedTracks: [], gpsImports: [imported, ...(state.gpsImports || []).filter((item) => item.sha256 !== digest)] },
    skipped: false,
    sourceSha256: digest,
    trackCount: tracks.length,
    pointCount: imported.pointCount,
  };
}

export async function detectAdditionalFileKind(source, filename) {
  const lower = String(filename || "").toLowerCase();
  if (lower.endsWith(".gpx")) return "gps";
  if(lower.endsWith(".csv")){
    if(sourceLength(source)>GPX_LIMITS.maxBytes)throw new Error("invalid_gpx");
    const text=typeof Blob!=="undefined"&&source instanceof Blob?await source.text():new TextDecoder().decode(sourceBytes(source));
    if(looksLikeGpsCsv(text))return "gps";throw new Error("invalid_gpx");
  }
  if (!lower.endsWith(".zip")) throw new Error("invalid_archive");
  const entries = await listEntries(source);
  const families = new Set(entries.map((entry) => familyForName(entry.name)).filter(Boolean));
  if (["operation", "energy", "status"].every((family) => families.has(family))) return "xpeng";
  if (entries.some((entry) => entry.name.toLowerCase().endsWith(".gpx"))) return "gps";
  for(const entry of entries.filter((item)=>item.name.toLowerCase().endsWith(".csv")&&item.uncompressedSize<=GPX_LIMITS.maxBytes)){if(looksLikeGpsCsv(await streamText(await entryStream(source,entry))))return "gps";}
  throw new Error("invalid_archive");
}

function lowerBound(time, target) { let lo = 0, hi = time.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (time[mid] < target) lo = mid + 1; else hi = mid; } return lo; }
function upperBound(time, target) { let lo = 0, hi = time.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (time[mid] <= target) lo = mid + 1; else hi = mid; } return lo; }
function indexAt(time, target) { const i = lowerBound(time, target); return i < time.length && time[i] === target ? i : -1; }
function monotonicIndex(time, firstTarget) { let cursor = lowerBound(time, firstTarget); return (target) => { while (cursor < time.length && time[cursor] < target) cursor++; return cursor < time.length && time[cursor] === target ? cursor : -1; }; }
function val(stream, key, index) { return index >= 0 ? stream.columns[key]?.[index] ?? NaN : NaN; }
function powerAt(stream, index) { const v = val(stream, "pack_voltage_v", index), a = val(stream, "pack_current_a", index); return finite(v) && finite(a) ? v * a / 1000 : NaN; }
function firstFinite(array, start, end) { for (let i = start; i < end; i++) if (finite(array[i])) return array[i]; return NaN; }
function lastFinite(array, start, end) { for (let i = end - 1; i >= start; i--) if (finite(array[i])) return array[i]; return NaN; }
function maxFinite(array, start = 0, end = array.length) { let out = NaN; for (let i = start; i < end; i++) if (finite(array[i]) && (!finite(out) || array[i] > out)) out = array[i]; return out; }
function minFinite(array, start = 0, end = array.length) { let out = NaN; for (let i = start; i < end; i++) if (finite(array[i]) && (!finite(out) || array[i] < out)) out = array[i]; return out; }
function maxAbsFinite(array, start = 0, end = array.length) { let out = NaN; for (let i = start; i < end; i++) if (finite(array[i])) { const value = Math.abs(array[i]); if (!finite(out) || value > out) out = value; } return out; }
function maxPositiveFinite(array, start = 0, end = array.length) { let out = NaN; for (let i = start; i < end; i++) if (finite(array[i]) && array[i] > 0 && (!finite(out) || array[i] > out)) out = array[i]; return out; }

function timeContext() {
  const cache = new Map(), formatter = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23", weekday: "short" });
  return (timestamp) => {
    const key = Math.floor(timestamp / 900); if (cache.has(key)) return cache.get(key);
    const parts = Object.fromEntries(formatter.formatToParts(new Date(timestamp * 1000)).filter((part) => part.type !== "literal").map((part) => [part.type, part.value]));
    const weekdays = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
    const value = { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour), weekday: weekdays[parts.weekday] ?? 0 }; cache.set(key, value); return value;
  };
}

function boundaries(time, values, threshold, gap) {
  const out = []; let start = null, previous = null;
  for (let i = 0; i < time.length; i++) {
    if (!finite(values[i]) || values[i] <= threshold) continue;
    if (previous == null || time[i] - previous > gap) { if (start != null) out.push([start, previous]); start = time[i]; }
    previous = time[i];
  }
  if (start != null) out.push([start, previous]); return out;
}

function sampleStats() { return { sum: 0, count: 0, max: NaN, last: NaN }; }
function observe(stats, value) { if (!finite(value)) return; stats.sum += value; stats.count++; stats.last = value; if (!finite(stats.max) || value > stats.max) stats.max = value; }
function sampleAverage(stats) { return stats.count ? stats.sum / stats.count : NaN; }

const TELEMETRY_LIMIT = 1200;


// The compact history keeps an evenly spaced sample of the newest-first
// trip series. Plan those exact bins before building the expensive replay
// fields. Opening a trip still builds its complete replay on demand.
function sampleTripSeries(trips, operation, energy, status) {
  const ranges = [];
  let count = 0;
  for (let i = trips.length - 1; i >= 0; i--) {
    const trip = trips[i];
    const start = Date.parse(trip.startedAtUtc) / 1000, end = Date.parse(trip.endedAtUtc) / 1000;
    const from = start - REPLAY_CONTEXT_SECONDS, to = end + REPLAY_CONTEXT_SECONDS;
    const base = lowerBound(operation.time, from), stop = upperBound(operation.time, to);
    const width = Math.max(1, Math.ceil((stop - base) / REPLAY_SERIES_LIMIT));
    const first = Math.ceil((lowerBound(operation.time, start) - base) / width);
    const until = Math.ceil((upperBound(operation.time, end) - base) / width);
    ranges.push({ trip, from, to, first, offset: count, length: until - first });
    count += until - first;
  }
  const step = count > TELEMETRY_LIMIT ? (count - 1) / (TELEMETRY_LIMIT - 1) : 1;
  let index = 0;
  for (const { trip, from, to, first, offset, length } of ranges) {
    const bins = new Set();
    while (index < TELEMETRY_LIMIT && Math.round(index * step) < offset + length) {
      bins.add(first + Math.round(index++ * step) - offset);
    }
    if (bins.size) trip.series = binnedSeries(operation, energy, status, from, to, REPLAY_SERIES_LIMIT, bins);
  }
}

function binnedSeries(operation, energy, status, startTime, endTime, limit = 180, bins = null) {
  const start = lowerBound(operation.time, startTime), end = upperBound(operation.time, endTime), width = Math.max(1, Math.ceil((end - start) / limit)), rows = [];
  const energyAt = monotonicIndex(energy.time, operation.time[start]), statusAt = monotonicIndex(status.time, operation.time[start]);
  for (let base = start; base < end; base += width) {
    if (bins && !bins.has((base - start) / width)) continue;
    const stop = Math.min(end, base + width), samples = { speed: sampleStats(), power: sampleStats(), soc: sampleStats(), range: sampleStats(), temp: sampleStats(), accelerator: sampleStats(), brake: sampleStats(), longitudinal: sampleStats(), lateral: sampleStats(), steering: sampleStats(), gear: sampleStats(), frontRpm: sampleStats(), frontTorque: sampleStats(), frontRotorTemp: sampleStats(), rearRpm: sampleStats(), rearTorque: sampleStats(), rearRotorTemp: sampleStats(), tyreFl: sampleStats(), tyreFr: sampleStats(), tyreRl: sampleStats(), tyreRr: sampleStats(), doorDriver: sampleStats(), doorPassenger: sampleStats(), doorRearLeft: sampleStats(), doorRearRight: sampleStats(), windowFrontLeft: sampleStats(), windowFrontRight: sampleStats(), windowRearLeft: sampleStats(), windowRearRight: sampleStats(), trunk: sampleStats() };
    for (let i = base; i < stop; i++) {
      const timestamp = operation.time[i], ei = energyAt(timestamp), si = statusAt(timestamp), brake = val(operation, "brake_status", i), frontRotorTemp = val(energy, "front_rotor_temp_c", ei), rearRotorTemp = val(energy, "rear_rotor_temp_c", ei);
      observe(samples.speed, val(operation, "speed_kmh", i)); observe(samples.accelerator, val(operation, "accelerator_pct", i)); observe(samples.brake, finite(brake) && brake ? 100 : 0);
      observe(samples.longitudinal, val(operation, "longitudinal_accel", i)); observe(samples.lateral, val(operation, "lateral_accel", i)); observe(samples.steering, val(operation, "steering_angle_deg", i)); observe(samples.gear, val(operation, "gear_level", i));
      observe(samples.power, powerAt(energy, ei)); observe(samples.soc, val(energy, "soc_pct", ei)); observe(samples.range, val(energy, "displayed_range_km", ei)); observe(samples.temp, val(energy, "battery_temp_max_c", ei));
      observe(samples.frontRpm, val(energy, "front_motor_rpm", ei)); observe(samples.frontTorque, val(energy, "front_motor_torque_nm", ei)); observe(samples.frontRotorTemp, finite(frontRotorTemp) && frontRotorTemp > 0 ? frontRotorTemp : NaN);
      observe(samples.rearRpm, val(energy, "rear_motor_rpm", ei)); observe(samples.rearTorque, val(energy, "rear_motor_torque_nm", ei)); observe(samples.rearRotorTemp, finite(rearRotorTemp) && rearRotorTemp > 0 ? rearRotorTemp : NaN);
      observe(samples.tyreFl, val(status, "tyre_pressure_fl_kpa", si)); observe(samples.tyreFr, val(status, "tyre_pressure_fr_kpa", si)); observe(samples.tyreRl, val(status, "tyre_pressure_rl_kpa", si)); observe(samples.tyreRr, val(status, "tyre_pressure_rr_kpa", si));
      observe(samples.doorDriver, val(status, "driver_door_ajar", si)); observe(samples.doorPassenger, val(status, "passenger_door_ajar", si)); observe(samples.doorRearLeft, val(status, "rear_left_door_ajar", si)); observe(samples.doorRearRight, val(status, "rear_right_door_ajar", si)); observe(samples.trunk, val(status, "trunk_open_status", si));
      observe(samples.windowFrontLeft, val(status, "front_left_window_position", si)); observe(samples.windowFrontRight, val(status, "front_right_window_position", si)); observe(samples.windowRearLeft, val(status, "rear_left_window_position", si)); observe(samples.windowRearRight, val(status, "rear_right_window_position", si));
    }
    rows.push({ timestampUtc: iso(operation.time[base]), elapsedMinutes: rounded((operation.time[base] - startTime) / 60, 2), speedKmh: rounded(sampleAverage(samples.speed), 1), speedPeakKmh: rounded(samples.speed.max, 1), powerKw: rounded(sampleAverage(samples.power), 2), powerPeakKw: rounded(samples.power.max, 2), socPct: rounded(samples.soc.last, 1), displayedRangeKm: rounded(samples.range.last, 1), batteryTempC: rounded(samples.temp.max, 1), acceleratorPct: rounded(sampleAverage(samples.accelerator), 1), acceleratorPeakPct: rounded(samples.accelerator.max, 1), brakePct: rounded(sampleAverage(samples.brake), 1), longitudinalG: rounded(sampleAverage(samples.longitudinal), 3), lateralG: rounded(sampleAverage(samples.lateral), 3), steeringAngleDeg: rounded(sampleAverage(samples.steering), 1), gearLevel: rounded(samples.gear.last, 0), frontMotorRpm: rounded(sampleAverage(samples.frontRpm), 0), frontMotorTorqueNm: rounded(sampleAverage(samples.frontTorque), 1), frontRotorTempC: rounded(samples.frontRotorTemp.max, 1), rearMotorRpm: rounded(sampleAverage(samples.rearRpm), 0), rearMotorTorqueNm: rounded(sampleAverage(samples.rearTorque), 1), rearRotorTempC: rounded(samples.rearRotorTemp.max, 1), tyreFrontLeftKpa: rounded(sampleAverage(samples.tyreFl), 1), tyreFrontRightKpa: rounded(sampleAverage(samples.tyreFr), 1), tyreRearLeftKpa: rounded(sampleAverage(samples.tyreRl), 1), tyreRearRightKpa: rounded(sampleAverage(samples.tyreRr), 1), driverDoorOpen: rounded(samples.doorDriver.max, 0), passengerDoorOpen: rounded(samples.doorPassenger.max, 0), rearLeftDoorOpen: rounded(samples.doorRearLeft.max, 0), rearRightDoorOpen: rounded(samples.doorRearRight.max, 0), trunkState: rounded(samples.trunk.last, 0), frontLeftWindowPosition: rounded(samples.windowFrontLeft.last, 0), frontRightWindowPosition: rounded(samples.windowFrontRight.last, 0), rearLeftWindowPosition: rounded(samples.windowRearLeft.last, 0), rearRightWindowPosition: rounded(samples.windowRearRight.last, 0) });
  }
  return rows;
}

const finiteColumnAvailability = new WeakMap();
function columnHasFiniteValue(values) {
  if (!values?.length) return false;
  if (finiteColumnAvailability.has(values)) return finiteColumnAvailability.get(values);
  let available = false;
  for (let index = 0; index < values.length; index++) {
    if (!finite(values[index])) continue;
    available = true;
    break;
  }
  finiteColumnAvailability.set(values, available);
  return available;
}

function replayStateEvents(operation, status, startTime, endTime) {
  const events = new Map();
  const add = (timestamp, fields) => {
    if (!Object.keys(fields).length) return;
    const current = events.get(timestamp) || { timestampUtc: iso(timestamp) };
    events.set(timestamp, { ...current, ...fields });
  };
  const scan = (stream, mappings) => {
    const availableMappings = mappings.filter(({ source }) => columnHasFiniteValue(stream.columns[source]));
    if (!availableMappings.length) return;
    const start = lowerBound(stream.time, startTime), end = upperBound(stream.time, endTime), previous = {};
    for (const { source, target, map = (value) => value } of availableMappings) {
      const values = stream.columns[source] || [];
      for (let index = start - 1; index >= 0; index--) {
        if (!finite(values[index])) continue;
        previous[target] = map(values[index]);
        break;
      }
    }
    add(startTime, previous);
    for (let index = start; index < end; index++) {
      const changed = {};
      for (const { source, target, map = (value) => value } of availableMappings) {
        const value = stream.columns[source]?.[index];
        if (!finite(value)) continue;
        const normalized = map(value);
        if (previous[target] === normalized) continue;
        previous[target] = normalized;
        changed[target] = normalized;
      }
      add(stream.time[index], changed);
    }
  };
  scan(operation, [
    { source: "brake_status", target: "brakePct", map: (value) => value ? 100 : 0 },
    { source: "gear_level", target: "gearLevel" },
  ]);
  scan(status, [
    { source: "driver_door_ajar", target: "driverDoorOpen" },
    { source: "passenger_door_ajar", target: "passengerDoorOpen" },
    { source: "rear_left_door_ajar", target: "rearLeftDoorOpen" },
    { source: "rear_right_door_ajar", target: "rearRightDoorOpen" },
    { source: "trunk_open_status", target: "trunkState" },
    { source: "front_left_window_position", target: "frontLeftWindowPosition" },
    { source: "front_right_window_position", target: "frontRightWindowPosition" },
    { source: "rear_left_window_position", target: "rearLeftWindowPosition" },
    { source: "rear_right_window_position", target: "rearRightWindowPosition" },
  ]);
  return [...events.values()].sort((left, right) => Date.parse(left.timestampUtc) - Date.parse(right.timestampUtc));
}

function newContextBlock() {
  return { seconds: 0, distanceKm: 0, energyUsedKwh: 0, regeneratedKwh: 0, lowSeconds: 0, middleSeconds: 0, highSeconds: 0, stoppedSeconds: 0, dynamicSeconds: 0, stops: 0, energySeconds: 0, temperatureSeconds: 0, temperatureTotal: 0, minSpeed: Infinity, maxSpeed: -Infinity };
}

function observeContextBlock(block, speedKmh, previousSpeedKmh, seconds, energyKwh, longitudinalG, braking) {
  block.seconds += seconds;
  block.distanceKm += speedKmh * seconds / 3600;
  if (finite(energyKwh)) {
    block.energySeconds += seconds;
    block.energyDistanceKm = (block.energyDistanceKm || 0) + speedKmh * seconds / 3600;
    if (energyKwh >= 0) block.energyUsedKwh += energyKwh;
    else block.regeneratedKwh -= energyKwh;
  }
  if (speedKmh < 50) block.lowSeconds += seconds;
  if (speedKmh >= 35 && speedKmh < 95) block.middleSeconds += seconds;
  if (speedKmh >= 85) block.highSeconds += seconds;
  if (speedKmh < 3) block.stoppedSeconds += seconds;
  if (previousSpeedKmh >= 3 && speedKmh < 3) block.stops += 1;
  if ((finite(longitudinalG) && Math.abs(longitudinalG) >= .12) || braking) block.dynamicSeconds += seconds;
}

function finishContextBlock(block, trip, position) {
  if (!block.seconds || block.distanceKm < .005) return null;
  const share = (value) => value / block.seconds;
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const averageSpeedKmh = block.distanceKm / (block.seconds / 3600);
  const stoppedShare = share(block.stoppedSeconds), dynamicShare = share(block.dynamicSeconds), stableShare = 1 - dynamicShare;
  const scores = {
    urban: .55 * share(block.lowSeconds) + .2 * clamp(stoppedShare * 4) + .15 * clamp(dynamicShare * 3) + .1 * clamp((55 - averageSpeedKmh) / 30),
    road: .55 * share(block.middleSeconds) + .2 * clamp(1 - Math.abs(averageSpeedKmh - 65) / 35) + .15 * stableShare + .1 * (1 - stoppedShare),
    motorway: .65 * share(block.highSeconds) + .2 * clamp((averageSpeedKmh - 75) / 35) + .1 * stableShare + .05 * (1 - stoppedShare),
  };
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const margin = ranked[0][1] - ranked[1][1];
  let confidence = ranked[0][1] >= .65 && margin >= .25 ? "high" : ranked[0][1] >= .5 && margin >= .12 ? "medium" : "low";
  if (block.seconds < 45 && confidence === "high") confidence = "medium";
  if (block.seconds < 20) confidence = "low";
  const covered = block.energySeconds === block.seconds;
  const netEnergyKwh = covered ? block.energyUsedKwh - block.regeneratedKwh : NaN;
  return {
    segmentId: `${trip.tripId}-${position}`,
    tripId: trip.tripId,
    date: trip.date,
    startedAtUtc: new Date(Date.parse(trip.startedAtUtc) + position * 60_000).toISOString(),
    context: ranked[0][0],
    confidence,
    confidenceScore: rounded(ranked[0][1] * 100, 0),
    durationMinutes: rounded(block.seconds / 60, 2),
    distanceKm: rounded(block.distanceKm, 3),
    averageSpeedKmh: rounded(averageSpeedKmh, 1),
    energyUsedKwh: covered ? rounded(block.energyUsedKwh, 4) : null,
    regeneratedKwh: covered ? rounded(block.regeneratedKwh, 4) : null,
    netEnergyKwh: rounded(netEnergyKwh, 4),
    consumptionKwh100: rounded(block.distanceKm ? netEnergyKwh / block.distanceKm * 100 : NaN, 1),
    stopCount: block.stops,
    stableConsumption: covered && !block.invalidSpeed && block.seconds >= 40 && block.maxSpeed - block.minSpeed <= 10 && dynamicShare <= .1
      && block.energySeconds >= (block.endTime - block.startTime) * .9 && averageSpeedKmh >= 20 ? {
        temperatureC: block.temperatureSeconds >= block.seconds * .5 ? rounded(block.temperatureTotal / block.temperatureSeconds, 1) : null,
        coveragePct: rounded(block.energySeconds / (block.endTime - block.startTime) * 100, 1),
        distanceKm: rounded(block.energyDistanceKm, 4),
        seconds: block.energySeconds,
        dynamicSharePct: rounded(dynamicShare * 100, 1),
        gradePct: null,
      } : null,
  };
}

function buildTrips(operation, energy, status, local, compact = false) {
  const trips = [], contexts = [], speed = operation.columns.speed_kmh;
  for (const [startTime, endTime] of boundaries(operation.time, speed, 0.999, TRIP_BREAK)) {
    const start = lowerBound(operation.time, startTime), end = upperBound(operation.time, endTime), energyAt = monotonicIndex(energy.time, operation.time[start]), contextBlocks = new Map(); let sampled = 0, observed = 0, distance = 0, used = 0, regenerated = 0, moving = 0, gaps = 0, peakDrive = NaN, peakRegen = NaN, e1 = energyAt(operation.time[start]);
    for (let i = start + 1; i < end; i++) {
      const e2 = energyAt(operation.time[i]), dt = operation.time[i] - operation.time[i - 1]; if (dt <= 0 || dt > MAX_GAP) { if (dt > MAX_GAP) gaps++; e1 = e2; continue; }
      const s1 = finite(speed[i - 1]) ? speed[i - 1] : 0, s2 = finite(speed[i]) ? speed[i] : 0, avgSpeed = (s1 + s2) / 2; distance += avgSpeed * dt / 3600; if (avgSpeed >= MOVING) moving += dt;
      sampled += dt;
      const p1 = powerAt(energy, e1), p2 = powerAt(energy, e2);
      let amount = NaN;
      if (finite(p1) && finite(p2)) { observed += dt; const p = (p1 + p2) / 2; amount = p * dt / 3600; if (amount >= 0) used += amount; else regenerated -= amount; peakDrive = !finite(peakDrive) ? Math.max(p1, p2) : Math.max(peakDrive, p1, p2); peakRegen = !finite(peakRegen) ? Math.min(p1, p2) : Math.min(peakRegen, p1, p2); }
      const contextPosition = Math.floor((operation.time[i] - startTime) / 60), block = contextBlocks.get(contextPosition) || newContextBlock();
      observeContextBlock(block, avgSpeed, s1, dt, amount, val(operation, "longitudinal_accel", i), Boolean(val(operation, "brake_status", i)));
      block.minSpeed = Math.min(block.minSpeed, s1, s2);
      block.maxSpeed = Math.max(block.maxSpeed, s1, s2);
      block.invalidSpeed ||= !finite(speed[i - 1]) || !finite(speed[i]);
      block.startTime ??= operation.time[i - 1];
      block.endTime = operation.time[i];
      const temperature = val(energy, "battery_temp_max_c", e2);
      if (finite(temperature)) { block.temperatureSeconds += dt; block.temperatureTotal += temperature * dt; }
      contextBlocks.set(contextPosition, block);
      e1 = e2;
    }
    if (distance < .05) continue;
    // Compare power against the exact intervals used for distance. A gap
    // contributes neither distance nor energy. Missing power *within* a
    // measured interval still makes consumption unknown.
    if (!observed || observed !== sampled) used = regenerated = NaN;
    const eStart = lowerBound(energy.time, startTime), eEnd = upperBound(energy.time, endTime), sStart = lowerBound(status.time, startTime), sEnd = upperBound(status.time, endTime), gross = used + regenerated;
    const replayStart = startTime - REPLAY_CONTEXT_SECONDS, replayEnd = endTime + REPLAY_CONTEXT_SECONDS;
    const replaySeries = compact ? [] : binnedSeries(operation, energy, status, replayStart, replayEnd, REPLAY_SERIES_LIMIT);
    const startedAtUtc = iso(startTime), endedAtUtc = iso(endTime), series = replaySeries.filter((point) => point.timestampUtc >= startedAtUtc && point.timestampUtc <= endedAtUtc);
    const trip = { energyObservedSeconds: observed, energyCoveragePct: rounded(100 * observed / (endTime - startTime), 2), tripId: id("trip", startTime, endTime), date: local(startTime).date, startedAtUtc, endedAtUtc, durationMinutes: rounded((endTime - startTime) / 60, 1), movingMinutes: rounded(moving / 60, 1), distanceKm: rounded(distance), maxSpeedKmh: rounded(maxFinite(speed, start, end), 1), avgSpeedKmh: rounded(distance / ((endTime - startTime) / 3600), 1), zeroToHundredSeconds: bestZeroToHundredSeconds(operation.time, speed, start, end), energyUsedKwh: rounded(used, 3), netEnergyKwh: rounded(used - regenerated, 3), regeneratedKwh: rounded(regenerated, 3), regenerationSharePct: rounded(gross ? regenerated / gross * 100 : NaN, 1), consumptionKwh100: rounded((used - regenerated) / distance * 100), socStartPct: rounded(firstFinite(energy.columns.soc_pct, eStart, eEnd), 1), socEndPct: rounded(lastFinite(energy.columns.soc_pct, eStart, eEnd), 1), batteryTempMinC: rounded(minFinite(energy.columns.battery_temp_min_c, eStart, eEnd), 1), batteryTempMaxC: rounded(maxFinite(energy.columns.battery_temp_max_c, eStart, eEnd), 1), maxAccelerationG: rounded(maxFinite(operation.columns.longitudinal_accel, start, end), 3), maxBrakingG: rounded(Math.abs(Math.min(0, minFinite(operation.columns.longitudinal_accel, start, end))), 3), maxLateralG: rounded(maxAbsFinite(operation.columns.lateral_accel, start, end), 3), maxSteeringAngleDeg: rounded(maxAbsFinite(operation.columns.steering_angle_deg, start, end), 1), peakDrivePowerKw: rounded(peakDrive, 1), peakRegenPowerKw: rounded(finite(peakRegen) ? Math.abs(Math.min(0, peakRegen)) : NaN, 1), maxRearMotorRpm: rounded(maxFinite(energy.columns.rear_motor_rpm, eStart, eEnd), 0), maxRearTorqueNm: rounded(maxFinite(energy.columns.rear_motor_torque_nm, eStart, eEnd), 1), maxRearRotorTempC: rounded(maxPositiveFinite(energy.columns.rear_rotor_temp_c, eStart, eEnd), 1), tyrePressureMinKpa: rounded(Math.min(...["tyre_pressure_fl_kpa", "tyre_pressure_fr_kpa", "tyre_pressure_rl_kpa", "tyre_pressure_rr_kpa"].map((key) => minFinite(status.columns[key], sStart, sEnd)).filter(finite)), 1), tyrePressureMaxKpa: rounded(Math.max(...["tyre_pressure_fl_kpa", "tyre_pressure_fr_kpa", "tyre_pressure_rl_kpa", "tyre_pressure_rr_kpa"].map((key) => maxFinite(status.columns[key], sStart, sEnd)).filter(finite)), 1), gapCount: gaps, series, replaySeries, replayEvents: compact ? [] : replayStateEvents(operation, status, replayStart, replayEnd) };
    trip.maxFrontMotorRpm = rounded(maxFinite(energy.columns.front_motor_rpm, eStart, eEnd), 0);
    trip.maxFrontTorqueNm = rounded(maxFinite(energy.columns.front_motor_torque_nm, eStart, eEnd), 1);
    trip.maxFrontRotorTempC = rounded(maxPositiveFinite(energy.columns.front_rotor_temp_c, eStart, eEnd), 1);
    trips.push(trip);
    for (const [position, block] of contextBlocks) {
      const context = finishContextBlock(block, trip, position);
      if (!context) continue;
      if (context.stableConsumption) {
        context.stableConsumption.startTime = block.startTime;
        context.stableConsumption.endTime = block.endTime;
      }
      contexts.push(context);
    }
  }
  if (compact) sampleTripSeries(trips, operation, energy, status);
  return { trips, contexts };
}

function assignConsumptionGrades(contexts, tracks) {
  const byTrack = new Map(tracks.map((track) => [track.matchedTripId, track]));
  for (const context of contexts) {
    const track = byTrack.get(context.tripId);
    if (!context.stableConsumption) continue;
    const { startTime: start, endTime: end } = context.stableConsumption;
    delete context.stableConsumption.startTime;
    delete context.stableConsumption.endTime;
    if (!track) continue;
    const first = lowerBound(track.time, start), last = upperBound(track.time, end) - 1;
    if (last <= first || track.time[first] - start > 10 || end - track.time[last] > 10) continue;
    let distance = 0, contiguous = true;
    for (let i = first + 1; i <= last; i++) {
      if (track.segment[i] !== track.segment[i - 1] || track.time[i] - track.time[i - 1] > 15) { contiguous = false; break; }
      distance += distanceMeters(track.lat[i - 1], track.lon[i - 1], track.lat[i], track.lon[i]);
    }
    const grade = 100 * (track.elevation[last] - track.elevation[first]) / distance;
    if (contiguous && distance >= 100 && finite(grade) && Math.abs(grade) <= 25) context.stableConsumption.gradePct = rounded(grade, 1);
  }
}

function buildCharges(operation, energy, local) {
  const charges = [], chargePower = energy.columns.charge_power_kw;
  for (const [startTime, endTime] of boundaries(energy.time, chargePower, CHARGE_POWER, CHARGE_BREAK)) {
    const start = lowerBound(energy.time, startTime), end = upperBound(energy.time, endTime); let wall = 0, battery = 0, weighted = 0, integrated = 0, batterySeconds = 0, wallSeconds = 0;
    for (let i = start + 1; i < end; i++) { const dt = energy.time[i] - energy.time[i - 1]; if (dt <= 0 || dt > MAX_GAP) continue; if (finite(chargePower[i - 1]) && finite(chargePower[i])) wallSeconds += dt; const p = Math.max(0, ((finite(chargePower[i - 1]) ? chargePower[i - 1] : 0) + (finite(chargePower[i]) ? chargePower[i] : 0)) / 2); wall += p * dt / 3600; weighted += p * dt; integrated += dt; const b1 = powerAt(energy, i - 1), b2 = powerAt(energy, i); if (finite(b1) && finite(b2)) { batterySeconds += dt; battery += Math.max(0, -(b1 + b2) / 2) * dt / 3600; } }
    if (endTime - startTime < 30 && wall < .02) continue;
    const op = indexAt(operation.time, startTime), series = [], width = Math.max(1, Math.ceil((end - start) / 180));
    for (let base = start; base < end; base += width) {
      const stop = Math.min(end, base + width);
      const power = sampleStats(), volts = sampleStats(), amps = sampleStats();
      for (let i = base; i < stop; i++) {
        observe(power, chargePower[i]);
        observe(volts, energy.columns.pack_voltage_v[i]);
        observe(amps, -energy.columns.pack_current_a[i]);
      }
      series.push({
        elapsedMinutes: rounded((energy.time[base] - startTime) / 60, 1),
        powerKw: rounded(sampleAverage(power), 2), powerPeakKw: rounded(power.max, 2),
        socPct: rounded(lastFinite(energy.columns.soc_pct, base, stop), 1),
        voltageV: rounded(sampleAverage(volts), 1), currentA: rounded(sampleAverage(amps), 1),
        batteryTempC: rounded(maxFinite(energy.columns.battery_temp_max_c, base, stop), 1),
      });
    }
    const socStart = firstFinite(energy.columns.soc_pct, start, end), socEnd = lastFinite(energy.columns.soc_pct, start, end), maxPower = maxFinite(chargePower, start, end);
    if (batterySeconds !== endTime - startTime) battery = NaN;
    if (wallSeconds !== endTime - startTime) wall = NaN;
    charges.push({ energyObservedSeconds: batterySeconds, energyCoveragePct: rounded(100 * batterySeconds / (endTime - startTime), 2), chargeId: id("charge", startTime, endTime), date: local(startTime).date, startedAtUtc: iso(startTime), endedAtUtc: iso(endTime), durationMinutes: rounded((endTime - startTime) / 60, 1), wallEnergyKwh: rounded(wall), batteryEnergyKwh: rounded(battery), lossKwh: rounded(wall - battery), efficiencyPct: rounded(wall ? battery / wall * 100 : NaN, 1), maxPowerKw: rounded(maxPower, 1), avgPowerKw: rounded(integrated ? weighted / integrated : NaN, 1), socStartPct: rounded(socStart, 1), socEndPct: rounded(socEnd, 1), batteryTempStartC: rounded(firstFinite(energy.columns.battery_temp_max_c, start, end), 1), batteryTempEndC: rounded(lastFinite(energy.columns.battery_temp_max_c, start, end), 1), batteryTempMaxC: rounded(maxFinite(energy.columns.battery_temp_max_c, start, end), 1), odometerKm: rounded(op >= 0 ? val(operation, "odometer_km", op) : NaN, 0), chargeType: maxPower >= 20 ? "DC" : "AC", voltageMinV: rounded(minFinite(energy.columns.pack_voltage_v, start, end), 1), voltageMaxV: rounded(maxFinite(energy.columns.pack_voltage_v, start, end), 1), peakCurrentA: rounded(Math.abs(minFinite(energy.columns.pack_current_a, start, end)), 1), rangeStartKm: rounded(firstFinite(energy.columns.displayed_range_km, start, end), 1), rangeEndKm: rounded(lastFinite(energy.columns.displayed_range_km, start, end), 1), coldestCellIndex: rounded(lastFinite(energy.columns.coldest_cell_index, start, end), 0), hottestCellIndex: rounded(lastFinite(energy.columns.hottest_cell_index, start, end), 0), series });
  }
  return charges;
}

export function odometerCoverageGaps(operation) {
  const odometer = operation.columns.odometer_km || [];
  const gaps = [];
  for (let index = 1; index < operation.time.length; index++) {
    const durationSeconds = operation.time[index] - operation.time[index - 1];
    const before = Number(odometer[index - 1]), after = Number(odometer[index]);
    const missingDistanceKm = after - before;
    if (durationSeconds <= MAX_GAP || !finite(before) || !finite(after) || missingDistanceKm < .1) continue;
    gaps.push({
      family: "operation", field: "odometer_km", rule: "odometer_coverage_gap",
      severity: missingDistanceKm >= 5 ? "high" : "medium", affectedRows: 1, totalRows: operation.time.length,
      startedAtUtc: iso(operation.time[index - 1]), endedAtUtc: iso(operation.time[index]),
      durationMinutes: rounded(durationSeconds / 60, 1), missingDistanceKm: rounded(missingDistanceKm, 1),
    });
  }
  return gaps;
}

function batteryExposure(energy, local) {
  const days = new Map(), soc = energy.columns.soc_pct, temp = energy.columns.battery_temp_max_c;
  for (let i = 1; i < energy.time.length; i++) {
    const seconds = energy.time[i] - energy.time[i - 1];
    if (seconds <= 0 || seconds > MAX_GAP) continue;
    const date = local(energy.time[i - 1]).date;
    let row = days.get(date);
    if (!row) {
      row = { socSeconds: 0, lowSocSeconds: 0, highSocSeconds: 0, temperatureSeconds: 0, coldSeconds: 0, hotSeconds: 0 };
      days.set(date, row);
    }
    if (finite(soc?.[i - 1]) && finite(soc?.[i])) {
      row.socSeconds += seconds;
      if (soc[i - 1] <= 10 && soc[i] <= 10) row.lowSocSeconds += seconds;
      if (soc[i - 1] >= 90 && soc[i] >= 90) row.highSocSeconds += seconds;
    }
    if (finite(temp?.[i - 1]) && finite(temp?.[i])) {
      row.temperatureSeconds += seconds;
      if (temp[i - 1] <= 0 && temp[i] <= 0) row.coldSeconds += seconds;
      if (temp[i - 1] >= 40 && temp[i] >= 40) row.hotSeconds += seconds;
    }
  }
  return days;
}

// Rolling acceleration windows always contain exactly three finite values.
function middleOfThree(values) {
  const a = values[0], b = values[1], c = values[2];
  return Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));
}

function advanced(operation, energy, status, local) {
  const speedBands = ["0–30", "30–50", "50–90", "90–120", "120–150", "150+"], pedalBands = ["0–10", "10–25", "25–50", "50–75", "75–100"];
  const band = (v, limits, labels) => labels[limits.findIndex((x) => v < x)] ?? labels.at(-1), speed = new Map(), pedal = new Map(), heat = new Map(), gg = new Map(), events = new Map();
  const accelWindow = [], lateralWindow = [];
  // A given acceleration cell always has the same label. Avoid reformatting
  // both coordinates for every sample of a parked or steady vehicle.
  const cellLabels = new Map();
  let previous = null;
  const keepEvent = (date, kind, timestamp, value, speedKmh) => { if (value < .12) return; const key = `${date}|${kind}`, rows = events.get(key) || [], near = rows.findIndex((row) => Math.abs(row.timestamp - timestamp) < 60), candidate = { timestamp, value, speedKmh }; if (near >= 0) { if (value > rows[near].value) rows[near] = candidate; } else rows.push(candidate); rows.sort((a, b) => b.value - a.value); events.set(key, rows.slice(0, 8)); };
  for (let i = 0; i < operation.time.length; i++) {
    const timestamp = operation.time[i], elapsed = previous == null ? 1 : timestamp - previous, seconds = elapsed > 0 && elapsed <= 10 ? elapsed : 1, context = local(timestamp), speedKmh = val(operation, "speed_kmh", i), pedalPct = val(operation, "accelerator_pct", i), longitudinal = val(operation, "longitudinal_accel", i), lateral = val(operation, "lateral_accel", i);
    if (previous != null && (elapsed <= 0 || elapsed > 10)) { accelWindow.length = 0; lateralWindow.length = 0; } previous = timestamp;
    if (finite(speedKmh) && speedKmh >= 1) { const sb = band(speedKmh, [30, 50, 90, 120, 150], speedBands), sk = `${context.date}|${sb}`; speed.set(sk, (speed.get(sk) || 0) + seconds); const hk = `${context.date}|${context.weekday}|${context.hour}`; heat.set(hk, (heat.get(hk) || 0) + seconds); if (finite(pedalPct) && pedalPct > 0) { const pb = band(pedalPct, [10, 25, 50, 75], pedalBands), pk = `${context.date}|${pb}`; pedal.set(pk, (pedal.get(pk) || 0) + seconds); } }
    if (finite(longitudinal)) { accelWindow.push(longitudinal); if (accelWindow.length > 3) accelWindow.shift(); }
    if (finite(lateral)) { lateralWindow.push(lateral); if (lateralWindow.length > 3) lateralWindow.shift(); }
    if (finite(longitudinal) && finite(lateral) && Math.abs(longitudinal) <= 1.5 && Math.abs(lateral) <= 1.5) {
      const x = Math.round(lateral / .05), y = Math.round(longitudinal / .05);
      const cell = x * 61 + y;
      let label = cellLabels.get(cell);
      if (!label) {
        label = `${(x * .05).toFixed(2)}|${(y * .05).toFixed(2)}`;
        cellLabels.set(cell, label);
      }
      const key = `${context.date}|${label}`;
      gg.set(key, (gg.get(key) || 0) + seconds);
    }
    if (accelWindow.length === 3) { const smoothed = middleOfThree(accelWindow); keepEvent(context.date, "acceleration", timestamp, Math.max(0, smoothed), speedKmh); keepEvent(context.date, "braking", timestamp, Math.abs(Math.min(0, smoothed)), speedKmh); }
    if (lateralWindow.length === 3) keepEvent(context.date, "cornering", timestamp, Math.abs(middleOfThree(lateralWindow)), speedKmh);
  }
  const tyres = new Map(); let lastTyre = 0;
  for (let i = 0; i < status.time.length; i++) { if (status.time[i] - lastTyre < 300) continue; lastTyre = status.time[i]; const date = local(status.time[i]).date, row = tyres.get(date) || { fl: [], fr: [], rl: [], rr: [], temp: [] }, ei = indexAt(energy.time, status.time[i]); [["fl", "tyre_pressure_fl_kpa"], ["fr", "tyre_pressure_fr_kpa"], ["rl", "tyre_pressure_rl_kpa"], ["rr", "tyre_pressure_rr_kpa"]].forEach(([target, key]) => { const value = val(status, key, i); if (finite(value)) row[target].push(value); }); const temp = val(energy, "battery_temp_min_c", ei); if (finite(temp)) row.temp.push(temp); tyres.set(date, row); }
  const battery = new Map(), rangeSamples = [], exposure = batteryExposure(energy, local); let lastRange = 0;
  const cols = energy.columns;
  for (let i = 0; i < energy.time.length; i++) {
    const timestamp = energy.time[i], date = local(timestamp).date;
    let row = battery.get(date);
    if (!row) {
      row = { socMin: Infinity, socMax: -Infinity, min: Infinity, max: -Infinity, spread: -Infinity, range: [] };
      battery.set(date, row);
    }
    const soc = cols.soc_pct[i], tempMin = cols.battery_temp_min_c[i], tempMax = cols.battery_temp_max_c[i], displayed = cols.displayed_range_km[i];
    if (finite(soc)) {
      row.socMin = Math.min(row.socMin, soc);
      row.socMax = Math.max(row.socMax, soc);
    }
    if (finite(tempMin)) row.min = Math.min(row.min, tempMin);
    if (finite(tempMax)) row.max = Math.max(row.max, tempMax);
    if (finite(tempMin) && finite(tempMax)) row.spread = Math.max(row.spread, tempMax - tempMin);
    if (finite(soc) && finite(displayed) && soc >= 30 && soc <= 95 && timestamp - lastRange >= 600) {
      lastRange = timestamp;
      const implied = displayed / soc * 100;
      if (implied >= 200 && implied <= 800) {
        row.range.push(implied);
        rangeSamples.push({ date, timestampUtc: iso(timestamp), socPct: rounded(soc, 1), displayedRangeKm: rounded(displayed, 1), impliedFullRangeKm: rounded(implied, 1) });
      }
    }
  }
  return {
    speed: [...speed].map(([key, seconds]) => { const [date, bandName] = key.split("|"); return { date, band: bandName, seconds: Math.round(seconds) }; }),
    pedal: [...pedal].map(([key, seconds]) => { const [date, bandName] = key.split("|"); return { date, band: bandName, seconds: Math.round(seconds) }; }),
    gg: [...gg].map(([key, seconds]) => { const [date, lateralG, longitudinalG] = key.split("|"); return { date, lateralG: Number(lateralG), longitudinalG: Number(longitudinalG), seconds: Math.round(seconds) }; }),
    events: [...events].flatMap(([key, rows]) => { const [date, kind] = key.split("|"); return rows.slice(0, 5).map((row) => ({ date, kind, timestampUtc: iso(row.timestamp), valueG: rounded(row.value, 3), speedKmh: rounded(row.speedKmh, 1) })); }),
    heatmap: [...heat].map(([key, seconds]) => { const [date, weekdayIndex, hourIndex] = key.split("|"); return { date, weekdayIndex: Number(weekdayIndex), hourIndex: Number(hourIndex), drivingMinutes: rounded(seconds / 60, 1) }; }),
    tyres: [...tyres].sort().map(([date, row]) => { const fl = median(row.fl), fr = median(row.fr), rl = median(row.rl), rr = median(row.rr), values = [fl, fr, rl, rr].filter(finite); return { date, frontLeftKpa: rounded(fl, 1), frontRightKpa: rounded(fr, 1), rearLeftKpa: rounded(rl, 1), rearRightKpa: rounded(rr, 1), averageKpa: rounded(average(values), 1), frontImbalanceKpa: rounded(finite(fl) && finite(fr) ? Math.abs(fl - fr) : NaN, 1), rearImbalanceKpa: rounded(finite(rl) && finite(rr) ? Math.abs(rl - rr) : NaN, 1), batteryTempMinC: rounded(median(row.temp), 1), samples: Math.max(row.fl.length, row.fr.length, row.rl.length, row.rr.length) }; }),
    batteryDaily: [...battery].sort().map(([date, row]) => ({ date, ...exposure.get(date), socMinPct: rounded(row.socMin, 1), socMaxPct: rounded(row.socMax, 1), batteryTempMinC: rounded(row.min, 1), batteryTempMaxC: rounded(row.max, 1), temperatureSpreadMaxC: rounded(row.spread, 1), impliedRangeMedianKm: rounded(median(row.range), 1), impliedRangeP10Km: rounded(percentile(row.range, .1), 1), impliedRangeP90Km: rounded(percentile(row.range, .9), 1), impliedRangeSamples: row.range.length })),
    rangeSamples,
  };
}

// Overview only. Require stationary samples and unchanged odometer
// readings on both sides of the entire local day. Missing days, partial
// boundary days and gaps with unknown mileage remain unclassified.
export function stationaryDays(operation, local = timeContext()) {
  const { time, columns: { speed_kmh: speed, odometer_km: odo } } = operation;
  if (!speed || !odo) return [];
  const dates = [];
  let start = 0;
  while (start < time.length) {
    const date = local(time[start]).date;
    let end = start + 1;
    while (end < time.length && local(time[end]).date === date) end++;
    let before = start - 1, after = end;
    while (before >= 0 && !finite(odo[before])) before--;
    while (after < time.length && !finite(odo[after])) after++;
    const km = odo[before];
    if (km > 0 && finite(km) && odo[after] === km) {
      let stopped = false, stable = false, consistent = true;
      for (let i = start; i < end; i++) {
        if ((finite(speed[i]) && speed[i] !== 0) || (finite(odo[i]) && odo[i] !== km)) {
          consistent = false;
          break;
        }
        stopped ||= speed[i] === 0;
        stable ||= odo[i] === km;
      }
      if (consistent && stopped && stable) dates.push(date);
    }
    start = end;
  }
  return dates;
}

function dailyTotals(trips, journeys, charges) {
  const days = new Map();
  function day(date) {
    if (!days.has(date)) days.set(date, { date, trips: 0, journeys: 0, charges: 0, drivingSeconds: 0,
      distanceKm: 0, energyUsedKwh: 0, netEnergyKwh: 0, regeneratedKwh: 0, wallEnergyKwh: 0, batteryEnergyKwh: 0 });
    return days.get(date);
  }
  for (const trip of trips) {
    const row = day(trip.date);
    row.trips++;
    row.distanceKm += trip.distanceKm;
    row.drivingSeconds += durationSeconds(trip);
    if (trip.gapCount) row.gapCount = (row.gapCount ?? 0) + trip.gapCount;
    for (const field of ["energyUsedKwh", "netEnergyKwh", "regeneratedKwh"]) row[field] += trip[field] ?? NaN;
  }
  for (const journey of journeys) day(journey.date).journeys++;
  for (const charge of charges) {
    const row = day(charge.date);
    row.charges++;
    row.wallEnergyKwh += charge.wallEnergyKwh ?? NaN;
    row.batteryEnergyKwh += charge.batteryEnergyKwh ?? NaN;
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date)).map(row => ({
    ...row, drivingHours: row.drivingSeconds / 3600, distanceKm: rounded(row.distanceKm),
    energyUsedKwh: rounded(row.energyUsedKwh, 3), netEnergyKwh: rounded(row.netEnergyKwh, 3),
    regeneratedKwh: rounded(row.regeneratedKwh, 3), batteryEnergyKwh: rounded(row.batteryEnergyKwh, 3),
    wallEnergyKwh: rounded(row.wallEnergyKwh, 3),
    consumptionKwh100: rounded(row.distanceKm ? row.netEnergyKwh / row.distanceKm * 100 : NaN),
  }));
}

export function buildSnapshot(state, report = () => {}, compact = false) {
  if (state?.segmented && state.snapshot) return state.snapshot;
  const { operation, energy, status } = state.streams; if (!operation || !energy || !status) throw new Error("missing_families");
  const local = timeContext(); report(74, "native_analytics", "Trips and charging sessions");
  const tripBuild = buildTrips(operation, energy, status, local, compact), trips = tripBuild.trips, contexts = tripBuild.contexts, charges = buildCharges(operation, energy, local);
  const journeys = []; let current = [];
  for (const trip of trips) { const previous = current.at(-1); if (!previous || new Date(trip.startedAtUtc) / 1000 - new Date(previous.endedAtUtc) / 1000 <= JOURNEY_BREAK) current.push(trip); else { journeys.push(current); current = [trip]; } } if (current.length) journeys.push(current);
  const journeyRows = journeys.map((group) => { const first = group[0], last = group.at(-1), distance = sum(group, "distanceKm"), net = sum(group, "netEnergyKwh"), regenerated = sum(group, "regeneratedKwh"), used = sum(group, "energyUsedKwh"), duration = (new Date(last.endedAtUtc) - new Date(first.startedAtUtc)) / 60000; return { journeyId: id("journey", new Date(first.startedAtUtc) / 1000, new Date(last.endedAtUtc) / 1000), date: first.date, startedAtUtc: first.startedAtUtc, endedAtUtc: last.endedAtUtc, durationMinutes: rounded(duration, 1), drivingMinutes: rounded(sum(group, "durationMinutes"), 1), stoppedMinutes: rounded(duration - sum(group, "durationMinutes"), 1), distanceKm: rounded(distance), netEnergyKwh: rounded(net, 3), regeneratedKwh: rounded(regenerated, 3), energyUsedKwh: rounded(used, 3), regenerationSharePct: rounded(used + regenerated ? regenerated / (used + regenerated) * 100 : NaN, 1), consumptionKwh100: rounded(distance ? net / distance * 100 : NaN), maxSpeedKmh: rounded(Math.max(...group.map((row) => row.maxSpeedKmh || 0)), 1), tripIds: group.map((row) => row.tripId) }; });
  const gpsData = gpsSnapshot(state.gpsTracks || [], journeyRows, trips), enrichedJourneyRows = gpsData.journeys;
  assignConsumptionGrades(contexts, gpsData.selectedTracks);
  state.gpsSelectedTracks = gpsData.selectedTracks;
  report(82, "native_analytics", "Daily, battery and driving metrics");
  const advancedData = advanced(operation, energy, status, local);
  const daily = dailyTotals(trips, journeyRows, charges);
  const health = charges.map((row) => ({ row, gain: (row.socEndPct || 0) - (row.socStartPct || 0) })).filter(({ row, gain }) => gain >= 20 && row.batteryEnergyKwh).map(({ row, gain }) => ({ date: row.date, capacityKwh: row.batteryEnergyKwh / gain * 100, socGainPct: gain })).filter((row) => row.capacityKwh >= 45 && row.capacityKwh <= 100).sort((a, b) => a.date.localeCompare(b.date));
  const baseline = median(health.slice(0, 3).map((row) => row.capacityKwh)); health.forEach((row, i) => { row.capacityKwh = rounded(row.capacityKwh); row.rollingCapacityKwh = rounded(median(health.slice(Math.max(0, i - 2), i + 1).map((item) => item.capacityKwh))); row.relativeSohPct = rounded(finite(baseline) ? row.rollingCapacityKwh / baseline * 100 : NaN, 1); });
  const parking = [];
  for (let i = 1; i < trips.length; i++) { const before = trips[i - 1], after = trips[i], startTime = new Date(before.endedAtUtc) / 1000, endTime = new Date(after.startedAtUtc) / 1000, hours = (endTime - startTime) / 3600; if (hours < .25 || charges.some((row) => new Date(row.startedAtUtc) / 1000 < endTime && new Date(row.endedAtUtc) / 1000 > startTime)) continue; const start = upperBound(energy.time, startTime), end = lowerBound(energy.time, endTime); let amount = 0, observed = 0; for (let j = start + 1; j < end; j++) { const dt = energy.time[j] - energy.time[j - 1]; if (dt <= 0 || dt > MAX_GAP) continue; const p1 = powerAt(energy, j - 1), p2 = powerAt(energy, j); if (finite(p1) && finite(p2)) { amount += Math.max(0, (p1 + p2) / 2) * dt / 3600; observed += dt; } } const loss = finite(before.socEndPct) && finite(after.socStartPct) ? Math.max(0, before.socEndPct - after.socStartPct) : NaN; parking.push({ stopId: id("stop", startTime, endTime), startedAtUtc: before.endedAtUtc, endedAtUtc: after.startedAtUtc, durationHours: rounded(hours, 1), socStartPct: before.socEndPct, socEndPct: after.socStartPct, socLossPct: rounded(loss, 1), socLossPerHour: rounded(finite(loss) ? loss / hours : NaN, 3), socLossPerDay: rounded(finite(loss) && hours >= 6 ? loss / hours * 24 : NaN, 2), energyKwh: observed ? rounded(amount, 3) : null, averageWatts: rounded(observed ? amount / (observed / 3600) * 1000 : NaN, 0), observedSeconds: observed, coveragePct: rounded((endTime - startTime) ? observed / (endTime - startTime) * 100 : 0, 1), confidence: observed >= (endTime - startTime) * .8 ? "high" : observed >= (endTime - startTime) * .4 ? "medium" : "low" }); }
  const monthly = new Map(), weekday = Array.from({ length: 7 }, (_, index) => ({ weekday: index, trips: 0, distanceKm: 0 })), hours = Array.from({ length: 24 }, (_, hour) => ({ hour, trips: 0 }));
  daily.forEach((row) => { const key = row.date.slice(0, 7), target = monthly.get(key) || { month: key, distanceKm: 0, netEnergyKwh: 0, trips: 0, journeys: 0, charges: 0 }; target.distanceKm += row.distanceKm || 0; target.netEnergyKwh += row.netEnergyKwh ?? NaN; target.trips += row.trips; target.journeys += row.journeys; target.charges += row.charges; monthly.set(key, target); });
  trips.forEach((row) => { const context = local(new Date(row.startedAtUtc) / 1000); weekday[context.weekday].trips++; weekday[context.weekday].distanceKm += row.distanceKm || 0; hours[context.hour].trips++; });
  const qualityEvents = odometerCoverageGaps(operation);
  for (const [family, stream] of Object.entries(state.streams)) { if (stream.stats.duplicates) qualityEvents.push({ family, field: null, rule: "duplicate_timestamp", severity: "low", affectedRows: stream.stats.duplicates, totalRows: stream.stats.inputRows }); if (stream.stats.invalidTimers) qualityEvents.push({ family, field: "timer", rule: "invalid_timer", severity: "high", affectedRows: stream.stats.invalidTimers, totalRows: stream.stats.inputRows }); if (stream.stats.wasUnsorted) qualityEvents.push({ family, field: "timer", rule: "unsorted_rows", severity: "low", affectedRows: 1, totalRows: stream.stats.inputRows }); for (const [field, count] of Object.entries(stream.stats.invalidFields || {})) qualityEvents.push({ family, field, rule: "invalid_values", severity: "low", affectedRows: count, totalRows: stream.stats.inputRows }); }
  const distance = sum(trips, "distanceKm"), net = sum(trips, "netEnergyKwh"), wall = sum(charges, "wallEnergyKwh"), batteryEnergy = sum(charges, "batteryEnergyKwh");
  report(96, "native_snapshot", "Preparing dashboard");
  return { format: "xpeng-analytics-dashboard/v2", generatedAtUtc: new Date().toISOString(), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "local", overview: { activeDays: daily.filter((row) => row.trips || row.charges).length, tripCount: trips.length, journeyCount: journeyRows.length, chargeCount: charges.length, distanceKm: rounded(distance), drivingHours: sum(daily, "drivingSeconds") / 3600, netEnergyKwh: rounded(net), regeneratedKwh: rounded(sum(trips, "regeneratedKwh")), consumptionKwh100: rounded(distance ? net / distance * 100 : NaN), maxSpeedKmh: rounded(Math.max(...trips.map((row) => row.maxSpeedKmh || 0)), 1), wallEnergyKwh: rounded(wall), batteryEnergyKwh: rounded(batteryEnergy), chargeEfficiencyPct: rounded(wall ? batteryEnergy / wall * 100 : NaN, 1), maxChargePowerKw: rounded(Math.max(...charges.map((row) => row.maxPowerKw || 0)), 1), firstUtc: trips.at(0)?.startedAtUtc || null, lastUtc: trips.at(-1)?.endedAtUtc || null }, daily, trips: trips.slice().reverse(), journeys: enrichedJourneyRows.slice().reverse(), journeyGroups: validateJourneyGroups(state.journeyGroups), charges: charges.slice().reverse(), driving: { speed: advancedData.speed, pedal: advancedData.pedal, gg: advancedData.gg, events: advancedData.events, contexts }, battery: { capacityKwh: rounded(median(health.map((row) => row.capacityKwh))), latestRelativeSohPct: health.at(-1)?.relativeSohPct ?? null, qualifiedCharges: health.length, history: health, parking: parking.reverse(), daily: advancedData.batteryDaily, rangeSamples: advancedData.rangeSamples, tyres: advancedData.tyres }, activity: { monthly: [...monthly.values()].map((row) => ({ ...row, distanceKm: rounded(row.distanceKm), netEnergyKwh: rounded(row.netEnergyKwh) })), weekday: weekday.map((row) => ({ ...row, distanceKm: rounded(row.distanceKm) })), hours, heatmap: advancedData.heatmap }, gps: gpsData.gps, customCharts: validateCustomCharts(state.customCharts), quality: { stationaryDays: stationaryDays(operation, local), edges: {
    driving: activeEdges(operation, "speed_kmh", MOVING - .001),
    charging: activeEdges(energy, "charge_power_kw", CHARGE_POWER),
  }, coverage: Object.entries(state.streams).map(([family, stream]) => { const emptyColumns = stream.stats?.emptyColumns || [], availableColumns = Object.keys(stream.columns).filter((column) => !emptyColumns.includes(column)); return { family, rows: stream.time.length, firstUtc: iso(stream.time[0]), lastUtc: iso(stream.time.at(-1)), totalColumns: Object.keys(stream.columns).length, availableColumns, emptyColumns, unknownColumns: stream.stats?.unknownColumns || [] }; }), events: qualityEvents }, imports: state.imports, rawArchives: normaliseRawArchiveRegistry(state.rawArchives, state.imports), gpsImports: state.gpsImports || [] };
}

async function gzip(buffer) { const stream = new Blob([buffer]).stream().pipeThrough(new CompressionStream("gzip")); return new Uint8Array(await new Response(stream).arrayBuffer()); }
async function gunzip(buffer) {
  const input = new ReadableStream({ start(controller) { controller.enqueue(buffer); controller.close(); } });
  const stream = input.pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
async function hash(bytes) { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((v) => v.toString(16).padStart(2, "0")).join(""); }

function gpsTracksForHistory(state) {
  const storedTracks = Array.isArray(state.gpsTracks) ? state.gpsTracks : [];
  const selectedTracks = Array.isArray(state.gpsSelectedTracks) && state.gpsSelectedTracks.length
    ? state.gpsSelectedTracks
    : storedTracks.filter((track) => track.matchedTripId);
  const latestTelemetry = Math.max(...Object.values(state.streams || {}).map((stream) => Number(stream?.time?.at?.(-1))).filter(finite));
  const pendingBoundary = finite(latestTelemetry) ? latestTelemetry - GPS_PENDING_RETENTION_SECONDS : -Infinity;
  const pendingTracks = storedTracks.filter((track) => {
    if (track.matchedTripId) return false;
    const endedAt = Number(track.time?.at?.(-1));
    return finite(endedAt) && endedAt >= pendingBoundary;
  });
  const unique = new Map();
  for (const track of [...selectedTracks, ...pendingTracks]) if (track?.trackId && !unique.has(track.trackId)) unique.set(track.trackId, track);
  return [...unique.values()];
}

async function exportLegacyHistory(state, report = () => {}) {
  const chunks = [], streams = {}, gpsTracks = [], historyGpsTracks = gpsTracksForHistory(state); let offset = 0, completed = 0;
  const total = Object.values(state.streams).reduce((n, stream) => n + 1 + Object.keys(stream.columns).length, 0) + historyGpsTracks.length * 6;
  const add = async (name, array) => { const raw = new Uint8Array(array.buffer, array.byteOffset, array.byteLength), compressed = await gzip(raw); const record = { name, offset, bytes: compressed.byteLength, rawBytes: raw.byteLength, sha256: await hash(compressed) }; chunks.push(compressed); offset += compressed.byteLength; report(10 + (++completed / total) * 82, "history_export", name); return record; };
  for (const [family, stream] of Object.entries(state.streams)) { const record = { stats: stream.stats, model: stream.model, time: await add(`${family}/time`, stream.time), columns: {} }; for (const [name, column] of Object.entries(stream.columns)) record.columns[name] = await add(`${family}/${name}`, column); streams[family] = record; }
  for (const track of historyGpsTracks) {
    const base = `gps/${track.trackId}`;
    gpsTracks.push({
      trackId: track.trackId,
      sourceName: track.sourceName,
      creator: track.creator,
      importedAtUtc: track.importedAtUtc,
      originalStartUtc: track.originalStartUtc,
      originalEndUtc: track.originalEndUtc,
      requestedTrimMeters: track.requestedTrimMeters,
      trimMeters: track.trimMeters,
      sourceTrackId: track.sourceTrackId,
      matchedTripId: track.matchedTripId,
      ignoredDuplicates: track.ignoredDuplicates,
      ignoredSourceIds: track.ignoredSourceIds,
      stats: track.stats,
      time: await add(`${base}/time`, track.time),
      lat: await add(`${base}/lat`, track.lat),
      lon: await add(`${base}/lon`, track.lon),
      elevation: await add(`${base}/elevation`, track.elevation),
      speedMps: await add(`${base}/speed`, track.speedMps),
      segment: await add(`${base}/segment`, track.segment),
    });
  }
  const legacyMagic = new Uint8Array([...HISTORY_MAGIC_PREFIX, LEGACY_HISTORY_VERSION]);
  const manifest = new TextEncoder().encode(JSON.stringify({ format: HISTORY_FORMAT, version: LEGACY_HISTORY_VERSION, exportedAtUtc: new Date().toISOString(), model: state.model, imports: state.imports, rawArchives: normaliseRawArchiveRegistry(state.rawArchives, state.imports), streams, gps: { imports: state.gpsImports || [], tracks: gpsTracks }, customCharts: validateCustomCharts(state.customCharts), journeyGroups: validateJourneyGroups(state.journeyGroups), ownership: validateOwnershipMetadata(state.ownership) }));
  const length = new Uint8Array(4); new DataView(length.buffer).setUint32(0, manifest.byteLength, false);
  return new Blob([legacyMagic, length, manifest, ...chunks]).arrayBuffer();
}

async function importLegacyHistory(source, report = () => {}) {
  const sourceSize = sourceLength(source), header = await readSourceRange(source, 0, Math.min(12, sourceSize));
  const magicVersion = header[7];
  if (header.length < 12 || !HISTORY_MAGIC_PREFIX.every((value, i) => header[i] === value) || ![3, 4, 5, 6].includes(magicVersion)) throw new Error("history_version");
  const manifestLength = new DataView(header.buffer, header.byteOffset + 8, 4).getUint32(0, false);
  if (manifestLength > 2_000_000 || 12 + manifestLength > sourceSize) throw new Error("history_integrity");
  const manifestBytes = await readSourceRange(source, 12, 12 + manifestLength);
  let manifest;
  try {
    manifest = JSON.parse(new TextDecoder().decode(manifestBytes));
  } catch {
    throw new Error("history_integrity");
  }
  if (manifest.format !== HISTORY_FORMAT || manifest.version !== magicVersion || !SUPPORTED_HISTORY_VERSIONS.includes(manifest.version)) throw new Error("history_version");
  if (!manifest.streams || !["operation", "energy", "status"].every((family) => manifest.streams[family])) throw new Error("history_integrity");
  const gpsRecords = manifest.version >= 4 && Array.isArray(manifest.gps?.tracks) ? manifest.gps.tracks : [];
  const payloadStart = 12 + manifestLength, streams = {}; let completed = 0;
  const total = ["operation", "energy", "status"].reduce((count, family) => {
    const allowed = new Set(SPECS[family].map(([, target]) => target));
    const columns = manifest.streams[family]?.columns;
    return count + 1 + (columns && typeof columns === "object" ? Object.keys(columns).filter((name) => allowed.has(name)).length : 0);
  }, 0) + gpsRecords.length * 6;
  const read = async (record, Type) => {
    if (!record || typeof record !== "object" || !Number.isSafeInteger(record.offset) || !Number.isSafeInteger(record.bytes) || !Number.isSafeInteger(record.rawBytes) || record.offset < 0 || record.bytes < 0 || record.rawBytes < 0 || payloadStart + record.offset + record.bytes > sourceSize || record.rawBytes % Type.BYTES_PER_ELEMENT) throw new Error("history_integrity");
    const compressed = await readSourceRange(source, payloadStart + record.offset, payloadStart + record.offset + record.bytes);
    if (await hash(compressed) !== record.sha256) throw new Error("history_integrity");
    let raw;
    try {
      raw = await gunzip(compressed);
    } catch {
      throw new Error("history_integrity");
    }
    if (raw.byteLength !== record.rawBytes || raw.byteOffset % Type.BYTES_PER_ELEMENT) throw new Error("history_integrity");
    report(8 + (++completed / total) * 84, "history_read", record.name);
    return new Type(raw.buffer, raw.byteOffset, raw.byteLength / Type.BYTES_PER_ELEMENT);
  };
  for (const family of ["operation", "energy", "status"]) {
    const record = manifest.streams[family];
    if (!record || typeof record !== "object" || !record.columns || typeof record.columns !== "object") throw new Error("history_integrity");
    const stream = { family, model: record.model || manifest.model, stats: record.stats && typeof record.stats === "object" ? record.stats : {}, time: await read(record.time, Uint32Array), columns: {} };
    for (let index = 1; index < stream.time.length; index++) if (stream.time[index] <= stream.time[index - 1]) throw new Error("history_integrity");
    const allowed = new Set(SPECS[family].map(([, target]) => target));
    for (const [name, column] of Object.entries(record.columns)) {
      if (!allowed.has(name)) continue;
      stream.columns[name] = await read(column, Float32Array);
      if (stream.columns[name].length !== stream.time.length) throw new Error("history_integrity");
    }
    const missingColumns = [];
    for (const name of allowed) {
      if (stream.columns[name]) continue;
      stream.columns[name] = new Float32Array(stream.time.length).fill(NaN);
      missingColumns.push(name);
    }
    stream.stats.emptyColumns = [...new Set([...(Array.isArray(stream.stats.emptyColumns) ? stream.stats.emptyColumns : []), ...missingColumns])];
    streams[family] = stream;
  }
  const gpsTracks = [];
  for (const record of gpsRecords) {
    const track = {
      trackId: String(record.trackId || ""), sourceName: String(record.sourceName || "GPX"), creator: String(record.creator || "GPX"), importedAtUtc: record.importedAtUtc || null,
      originalStartUtc: record.originalStartUtc || null, originalEndUtc: record.originalEndUtc || null, requestedTrimMeters: Number(record.requestedTrimMeters ?? record.trimMeters ?? 0), trimMeters: Number(record.trimMeters || 0), sourceTrackId: record.sourceTrackId || null, matchedTripId: record.matchedTripId || null, ignoredDuplicates: Number(record.ignoredDuplicates || 0), ignoredSourceIds: Array.isArray(record.ignoredSourceIds) ? record.ignoredSourceIds.map(String) : [], stats: record.stats || {},
      time: await read(record.time, Uint32Array), lat: await read(record.lat, Float64Array), lon: await read(record.lon, Float64Array), elevation: await read(record.elevation, Float32Array), speedMps: await read(record.speedMps, Float32Array), segment: await read(record.segment, Uint16Array),
    };
    const length = track.time.length;
    if (!track.trackId || length < 2 || ![track.lat, track.lon, track.elevation, track.speedMps, track.segment].every((array) => array.length === length)) throw new Error("history_integrity");
    for (let index = 0; index < length; index++) {
      if ((index && track.time[index] <= track.time[index - 1]) || !finite(track.lat[index]) || !finite(track.lon[index]) || Math.abs(track.lat[index]) > 90 || Math.abs(track.lon[index]) > 180) throw new Error("history_integrity");
    }
    gpsTracks.push(track);
  }
  const imports = Array.isArray(manifest.imports) ? manifest.imports : [];
  return { inputManifest: manifest, format: HISTORY_FORMAT, version: HISTORY_VERSION, sourceHistoryVersion: manifest.version, model: manifest.model || "", imports, rawArchives: normaliseRawArchiveRegistry(manifest.rawArchives, imports), streams, gpsTracks, gpsSelectedTracks: [], gpsImports: Array.isArray(manifest.gps?.imports) ? manifest.gps.imports : [], customCharts: validateCustomCharts(manifest.version >= 5 ? manifest.customCharts : []), journeyGroups: validateJourneyGroups(manifest.version >= 6 ? manifest.journeyGroups : []), ownership: validateOwnershipMetadata(manifest.ownership) };
}

const SEGMENTED_HISTORY_FORMAT = "xpeng-analytics-segmented-history";
const detailSnapshotCache = [];

export function clearDetailCache() { detailSnapshotCache.length = 0; }

function monthKey(timestamp) {
  return finite(timestamp) ? new Date(timestamp * 1000).toISOString().slice(0, 7) : null;
}

function recordShardKey(record) {
  return monthKey(Date.parse(record.startedAtUtc) / 1000) || String(record.date).slice(0, 7);
}

function monthRange(key) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(key || ""));
  if (!match) throw new Error("history_integrity");
  const start = Date.UTC(Number(match[1]), Number(match[2]) - 1, 1) / 1000;
  const end = Date.UTC(Number(match[1]), Number(match[2]), 1) / 1000;
  return { start, end };
}

function copyRange(array, start, end) {
  return new array.constructor(array.subarray(start, end));
}

function sliceTrack(track, startTime, endTime, key) {
  const start = lowerBound(track.time, startTime), end = lowerBound(track.time, endTime);
  if (end - start < 2) return null;
  return {
    ...track,
    // A stored monthly slice already has an identity. Keep it across rebuilds.
    trackId: track.trackId.endsWith(`@${key}`) ? track.trackId : `${track.trackId}@${key}`,
    sourceTrackId: track.sourceTrackId || track.trackId,
    // A matched GPX slice already has its private endpoints removed.
    matchedTripId: track.matchedTripId || null,
    time: copyRange(track.time, start, end),
    lat: copyRange(track.lat, start, end),
    lon: copyRange(track.lon, start, end),
    elevation: copyRange(track.elevation, start, end),
    speedMps: copyRange(track.speedMps, start, end),
    segment: copyRange(track.segment, start, end),
  };
}

function sliceRawState(state, key, { start, end } = monthRange(key)) {
  const streams = {};
  for (const family of ["operation", "energy", "status"]) {
    const stream = state.streams[family], from = lowerBound(stream.time, start), to = lowerBound(stream.time, end), columns = {};
    for (const [, name] of SPECS[family]) columns[name] = stream.columns[name] ? copyRange(stream.columns[name], from, to) : new Float32Array(to - from).fill(NaN);
    streams[family] = { ...stream, time: copyRange(stream.time, from, to), columns, stats: { ...(stream.stats || {}), uniqueRows: to - from, mergedRows: to - from } };
  }
  const gpsTracks = (state.gpsTracks || []).map((track) => sliceTrack(track, start, end, key)).filter(Boolean);
  return { format: HISTORY_FORMAT, version: HISTORY_VERSION, streams, imports: [], rawArchives: [], model: state.model || "", gpsTracks, gpsSelectedTracks: [], gpsImports: [], customCharts: [], journeyGroups: [], ownership: validateOwnershipMetadata() };
}

function emptyRawMonthState(model = "") {
  const streams = {};
  for (const family of ["operation", "energy", "status"]) streams[family] = { family, model, time: new Uint32Array(0), columns: Object.fromEntries(SPECS[family].map(([, target]) => [target, new Float32Array(0)])), stats: { inputRows: 0, uniqueRows: 0, mergedRows: 0, emptyColumns: SPECS[family].map(([, target]) => target), unknownColumns: [] } };
  return { format: HISTORY_FORMAT, version: HISTORY_VERSION, streams, imports: [], rawArchives: [], model, gpsTracks: [], gpsSelectedTracks: [], gpsImports: [], customCharts: [], journeyGroups: [], ownership: validateOwnershipMetadata() };
}

function rawMonthKeys(state) {
  const keys = new Set();
  for (const stream of Object.values(state.streams || {})) {
    if (!stream?.time?.length) continue;
    let cursor = Number(stream.time[0]), last = Number(stream.time.at(-1));
    while (cursor <= last) {
      const key = monthKey(cursor); keys.add(key);
      cursor = monthRange(key).end;
    }
  }
  for (const track of state.gpsTracks || []) {
    if (!track.time?.length) continue;
    let cursor = Number(track.time[0]), last = Number(track.time.at(-1));
    while (cursor <= last) { const key = monthKey(cursor); keys.add(key); cursor = monthRange(key).end; }
  }
  return [...keys].filter(Boolean).sort();
}

function coverageMonths(startUtc, endUtc) {
  const start = Date.parse(startUtc || "") / 1000, end = Date.parse(endUtc || "") / 1000, keys = [];
  if (!finite(start) || !finite(end) || end < start) return keys;
  let cursor = start;
  while (cursor <= end) { const key = monthKey(cursor); keys.push(key); cursor = monthRange(key).end; }
  return [...new Set(keys)];
}

function archiveCoverageAlreadyAnalysed(state, archive) {
  if (!state?.segmented) return false;
  const keys = coverageMonths(archive?.sourceStartUtc, archive?.sourceEndUtc);
  if (!keys.length) return false;
  const shards = new Map((state.shards || []).map((shard) => [shard.key, shard]));
  return keys.every((key) => Number(shards.get(key)?.summary?.quality?.analysisVersion || 0) >= ANALYSIS_VERSION);
}

// Include even single-sample activity at a month boundary. It can extend
// a neighbouring session despite not producing a standalone trip/charge.
function activeEdges(stream, field, threshold) {
  const values = stream.columns[field];
  if (!values) return null;
  let first = 0, last = stream.time.length - 1;
  while (first <= last && !(values[first] > threshold && finite(values[first]))) first++;
  if (first > last) return null;
  while (last > first && !(values[last] > threshold && finite(values[last]))) last--;
  return [stream.time[first], stream.time[last]];
}

function compactSnapshot(snapshot) {
  const detailedTelemetry = (snapshot.trips || []).flatMap((trip) => trip.series || []), telemetryLimit = TELEMETRY_LIMIT, telemetry = [];
  if (detailedTelemetry.length <= telemetryLimit) telemetry.push(...detailedTelemetry);
  else { const step = (detailedTelemetry.length - 1) / (telemetryLimit - 1); for (let index = 0; index < telemetryLimit; index++) telemetry.push(detailedTelemetry[Math.round(index * step)]); }
  const trips = (snapshot.trips || []).map(({ series, replaySeries, replayEvents, ...trip }) => ({ ...trip, detailLoaded: false }));
  const journeys = (snapshot.journeys || []).map((journey) => ({
    ...journey,
    detailLoaded: false,
    gps: journey.gps ? { ...journey.gps, segments: undefined, available: true } : null,
  }));
  const charges = (snapshot.charges || []).map(({ series, ...charge }) => ({ ...charge, ...chargeCurveSummary(series), detailLoaded: false }));
  return { ...snapshot, telemetry, trips, journeys, charges };
}

function uniqueRows(rows, key) {
  const found = new Map();
  for (const row of rows) if (row?.[key] != null) found.set(row[key], row);
  return [...found.values()];
}

function combineQualityEvents(events) {
  const output = [], summaries = new Map();
  for (const source of events) {
    const event = ["invalid_values", "unsorted_rows", "duplicate_timestamp"].includes(source.rule) ? { ...source, severity: "low" } : source;
    if (event.rule === "odometer_coverage_gap") {
      const duplicate = output.some((row) => row.rule === event.rule && row.startedAtUtc === event.startedAtUtc && row.endedAtUtc === event.endedAtUtc);
      if (!duplicate) output.push(event);
      continue;
    }
    const key = `${event.family}|${event.field || ""}|${event.rule}|${event.severity}`;
    const current = summaries.get(key);
    if (!current) summaries.set(key, { ...event });
    else summaries.set(key, { ...current, affectedRows: Math.max(Number(current.affectedRows || 0), Number(event.affectedRows || 0)), totalRows: Math.max(Number(current.totalRows || 0), Number(event.totalRows || 0)) });
  }
  return [...output, ...summaries.values()];
}

// Keep UTC payloads and their hashes independent. For analysis only, finish
// an interrupted local day, journey or charging session in the left window.
// A cut is never placed between two samples belonging to the same event.
function analysisCut(left, right) {
  const local = timeContext();
  const last = Math.max(...Object.values(left.streams).map(s => s.time.at(-1) ?? -Infinity));
  const first = Math.min(...Object.values(right.streams).map(s => s.time[0] ?? Infinity));
  if (!finite(last) || !finite(first)) return null;
  let cut = first;
  if (local(last).date === local(first).date) {
    const next = new Date(first * 1000);
    next.setHours(24, 0, 0, 0);
    cut = next.getTime() / 1000;
  }
  const spans = [];
  for (const [family, field, threshold, gap] of [
    ["operation", "speed_kmh", MOVING - .001, JOURNEY_BREAK],
    ["energy", "charge_power_kw", CHARGE_POWER, CHARGE_BREAK],
  ]) {
    const before = left.streams[family], after = right.streams[family];
    let lastActive = -Infinity;
    for (let i = before.time.length - 1; i >= 0 && before.time[i] >= first - gap; i--) {
      if (before.columns[field][i] > threshold) { lastActive = before.time[i]; break; }
    }
    for (const [start, end] of boundaries(after.time, after.columns[field], threshold, gap)) {
      spans.push([start - lastActive <= gap ? lastActive : start, end]);
      lastActive = end;
    }
  }
  for (const [start, end] of spans.sort((a,b) => a[0] - b[0])) {
    if (start < cut && end >= cut) cut = end + 1;
  }
  return cut > first ? cut : null;
}

async function analysisRaw(view, report) {
  let raw = await loadShard(view, report);
  if (view.from) raw = sliceRawState(raw, view.key, { start: view.from, end: Infinity });
  if (view.tail) {
    const next = await loadShard(view.tail, report);
    const prefix = sliceRawState(next, view.tail.key, { start: 0, end: view.until });
    raw = mergeRawStates(raw, prefix);
  }
  return raw;
}

// Keep a referenced fragment's ID when the corrected elapsed interval
// now spans two old records. Preserve the source metadata unchanged.
function useExistingIds(snapshot, references) {
  if (!references?.size) return snapshot;
  const aliases = new Map();
  for (const [kind, field, rows] of [["journey", "journeyId", snapshot.journeys], ["trip", "tripId", snapshot.trips], ["charge", "chargeId", snapshot.charges]]) {
    for (const row of rows || []) {
      if (references.has(row[field])) continue;
      const start = Date.parse(row.startedAtUtc) / 1000, end = Date.parse(row.endedAtUtc) / 1000;
      for (const key of references) {
        const [type, a, b] = key.split("_");
        if (type !== kind || !(Number(a) >= start && Number(b) <= end)) continue;
        aliases.set(row[field], key);
        row[field] = key;
        break;
      }
    }
  }
  for (const journey of snapshot.journeys || []) journey.tripIds = journey.tripIds.map(key => aliases.get(key) || key);
  for (const row of [...(snapshot.driving?.contexts || []), ...(snapshot.gps?.tracks || [])]) {
    if (aliases.has(row.tripId)) row.tripId = aliases.get(row.tripId);
    if (aliases.has(row.matchedTripId)) row.matchedTripId = aliases.get(row.matchedTripId);
  }
  return snapshot;
}

function separateMonths(left, right, last, first, local) {
  if (!finite(first) || !finite(last) || first <= last || local(first).date === local(last).date) return false;
  const before = left.summary.quality.edges, after = right.summary.quality.edges;
  if (!before || !after) return false;
  return [["driving", JOURNEY_BREAK], ["charging", CHARGE_BREAK]].every(([kind, gap]) => {
    const a = before[kind], b = after[kind];
    return a === null || b === null || (finite(a?.[1]) && finite(b?.[0]) &&
      a[1] <= last && b[0] >= first && b[0] - a[1] > gap);
  });
}

async function analyseMonths(shards, metadata, report) {
  const local = timeContext();
  const views = shards.map(({ key, payload, summary }) => ({ key, payload, summary }));
  for (let i = 1; i < views.length; i++) {
    const left = views[i-1], right = views[i];
    const stamps = (view, field) => view.summary.quality.coverage.map(row => Date.parse(row[field])).filter(finite);
    const first = Math.min(...stamps(right, "firstUtc")), last = Math.max(...stamps(left, "lastUtc"));
    if (first - last > 26 * 3600000 || monthRange(left.key).end !== monthRange(right.key).start) continue;
    // The verified monthly indices can rule out a join. Ambiguous cases
    // still go through the full calendar and cross-boundary reconstruction.
    if (separateMonths(left, right, last / 1000, first / 1000, local)) continue;
    const cut = analysisCut(await loadShard(left, report), await loadShard(right, report));
    if (cut != null) {
      left.tail = shards[i];
      left.until = right.from = cut;
    }
  }
  const analysis = [];
  for (const view of views) {
    if (view.from || view.tail) {
      const raw = await analysisRaw(view, report);
      if (!Object.values(raw.streams).some(stream => stream.time.length) && !raw.gpsTracks.length) continue;
      view.references = new Set([
        ...metadata.ownership.journeyLabels.map(row => row.id),
        ...metadata.ownership.chargeCategories.map(row => row.id),
        ...metadata.journeyGroups.flatMap(group => [...group.tripIds, ...group.journeyIds]),
      ]);
      view.summary = compactSnapshot(useExistingIds(buildSnapshot(raw, report, true), view.references));
      view.summary.quality = { ...view.summary.quality, analysisVersion: ANALYSIS_VERSION, consumptionCurveReady: true, batteryExposureReady: true };
    }
    analysis.push(view);
  }
  const snapshot = combineSnapshots(analysis, metadata);
  snapshot.storage.months = shards.length;
  return { analysis, snapshot };
}

function combineSnapshots(shards, metadata = {}) {
  const snapshots = shards.map((shard) => shard.summary).filter(Boolean), rows = (path) => snapshots.flatMap((snapshot) => path.reduce((value, name) => value?.[name], snapshot) || []);
  const trips = uniqueRows(rows(["trips"]), "tripId").sort((a, b) => String(b.startedAtUtc).localeCompare(String(a.startedAtUtc)));
  const journeys = uniqueRows(rows(["journeys"]), "journeyId").sort((a, b) => String(b.startedAtUtc).localeCompare(String(a.startedAtUtc)));
  const charges = uniqueRows(rows(["charges"]), "chargeId").sort((a, b) => String(b.startedAtUtc).localeCompare(String(a.startedAtUtc)));
  const daily = dailyTotals(trips, journeys, charges);
  const distance = sum(trips, "distanceKm"), net = sum(trips, "netEnergyKwh"), regenerated = sum(trips, "regeneratedKwh"), wall = sum(charges, "wallEnergyKwh"), batteryEnergy = sum(charges, "batteryEnergyKwh");
  const health = charges.map((row) => ({ row, gain: Number(row.socEndPct || 0) - Number(row.socStartPct || 0) })).filter(({ row, gain }) => gain >= 20 && row.batteryEnergyKwh).map(({ row, gain }) => ({ date: row.date, capacityKwh: row.batteryEnergyKwh / gain * 100, socGainPct: gain })).filter((row) => row.capacityKwh >= 45 && row.capacityKwh <= 100).sort((a, b) => a.date.localeCompare(b.date));
  const baseline = median(health.slice(0, 3).map((row) => row.capacityKwh));
  health.forEach((row, index) => { row.capacityKwh = rounded(row.capacityKwh); row.rollingCapacityKwh = rounded(median(health.slice(Math.max(0, index - 2), index + 1).map((item) => item.capacityKwh))); row.relativeSohPct = rounded(finite(baseline) ? row.rollingCapacityKwh / baseline * 100 : NaN, 1); });
  const monthly = new Map();
  for (const row of daily) { const key = String(row.date).slice(0, 7), target = monthly.get(key) || { month: key, distanceKm: 0, netEnergyKwh: 0, trips: 0, journeys: 0, charges: 0 }; target.distanceKm += Number(row.distanceKm || 0); target.netEnergyKwh += row.netEnergyKwh ?? NaN; target.trips += Number(row.trips || 0); target.journeys += Number(row.journeys || 0); target.charges += Number(row.charges || 0); monthly.set(key, target); }
  const weekday = Array.from({ length: 7 }, (_, index) => ({ weekday: index, trips: 0, distanceKm: 0 })), hours = Array.from({ length: 24 }, (_, hour) => ({ hour, trips: 0 }));
  for (const snapshot of snapshots) {
    for (const row of snapshot.activity?.weekday || []) { const target = weekday[Number(row.weekday)]; if (target) { target.trips += Number(row.trips || 0); target.distanceKm += Number(row.distanceKm || 0); } }
    for (const row of snapshot.activity?.hours || []) { const target = hours[Number(row.hour)]; if (target) target.trips += Number(row.trips || 0); }
  }
  const coverage = ["operation", "energy", "status"].map((family) => {
    const parts = rows(["quality", "coverage"]).filter((row) => row.family === family), available = new Set(parts.flatMap((row) => row.availableColumns || [])), empty = new Set(parts.flatMap((row) => row.emptyColumns || [])), unknown = new Set(parts.flatMap((row) => row.unknownColumns || []));
    return { family, rows: parts.reduce((total, row) => total + Number(row.rows || 0), 0), firstUtc: parts.map((row) => row.firstUtc).filter(Boolean).sort().at(0) || null, lastUtc: parts.map((row) => row.lastUtc).filter(Boolean).sort().at(-1) || null, totalColumns: Math.max(0, ...parts.map((row) => Number(row.totalColumns || 0))), availableColumns: [...available], emptyColumns: [...empty].filter((name) => !available.has(name)), unknownColumns: [...unknown] };
  });
  const gpsTracks = uniqueRows(rows(["gps", "tracks"]), "trackId");
  const mappedTripIds = new Set(journeys.filter((journey) => journey.gps).flatMap((journey) => journey.tripIds || []));
  return {
    format: "xpeng-analytics-dashboard/v3", generatedAtUtc: new Date().toISOString(), timezone: snapshots[0]?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || "local",
    overview: { activeDays: daily.filter((row) => row.trips || row.charges).length, tripCount: trips.length, journeyCount: journeys.length, chargeCount: charges.length, distanceKm: rounded(distance), drivingHours: sum(daily, "drivingSeconds") / 3600, netEnergyKwh: rounded(net), regeneratedKwh: rounded(regenerated), consumptionKwh100: rounded(distance ? net / distance * 100 : NaN), maxSpeedKmh: rounded(Math.max(0, ...trips.map((row) => Number(row.maxSpeedKmh || 0))), 1), wallEnergyKwh: rounded(wall), batteryEnergyKwh: rounded(batteryEnergy), chargeEfficiencyPct: rounded(wall ? batteryEnergy / wall * 100 : NaN, 1), maxChargePowerKw: rounded(Math.max(0, ...charges.map((row) => Number(row.maxPowerKw || 0))), 1), firstUtc: trips.at(-1)?.startedAtUtc || null, lastUtc: trips[0]?.endedAtUtc || null },
    daily, telemetry: rows(["telemetry"]), trips, journeys, journeyGroups: validateJourneyGroups(metadata.journeyGroups), charges,
    driving: { speed: rows(["driving", "speed"]), pedal: rows(["driving", "pedal"]), gg: rows(["driving", "gg"]), events: rows(["driving", "events"]), contexts: rows(["driving", "contexts"]),
      pendingConsumptionMonths: shards.filter((shard) => !shard.summary.quality?.consumptionCurveReady && shard.summary.trips?.length).map((shard) => shard.key) },
    battery: { capacityKwh: rounded(median(health.map((row) => row.capacityKwh))), latestRelativeSohPct: health.at(-1)?.relativeSohPct ?? null, qualifiedCharges: health.length, history: health, parking: rows(["battery", "parking"]).sort((a, b) => String(b.startedAtUtc).localeCompare(String(a.startedAtUtc))), daily: uniqueRows(rows(["battery", "daily"]), "date").sort((a, b) => String(a.date).localeCompare(String(b.date))), rangeSamples: rows(["battery", "rangeSamples"]), tyres: uniqueRows(rows(["battery", "tyres"]), "date").sort((a, b) => String(a.date).localeCompare(String(b.date))) },
    activity: { monthly: [...monthly.values()].map((row) => ({ ...row, distanceKm: rounded(row.distanceKm), netEnergyKwh: rounded(row.netEnergyKwh) })), weekday: weekday.map((row) => ({ ...row, distanceKm: rounded(row.distanceKm) })), hours, heatmap: rows(["activity", "heatmap"]) },
    gps: { tracks: gpsTracks, matchedCount: journeys.filter((row) => row.gps).length, matchedTripCount: mappedTripIds.size, duplicateCount: snapshots.reduce((total, snapshot) => total + Number(snapshot.gps?.duplicateCount || 0), 0), ignoredTrackCount: snapshots.reduce((total, snapshot) => total + Number(snapshot.gps?.ignoredTrackCount || 0), 0), diagnosticCounts: { partial: gpsTracks.filter((row) => row.partialMatch).length, sparse: gpsTracks.filter((row) => row.sparseRecording).length, clockAdjusted: gpsTracks.filter((row) => Number(row.clockOffsetMinutes)).length } },
    customCharts: validateCustomCharts(metadata.customCharts), ownership: validateOwnershipMetadata(metadata.ownership), quality: { stationaryDays: rows(["quality", "stationaryDays"]), analysisVersion: shards.every((shard) => Number(shard.summary?.quality?.analysisVersion || 0) >= ANALYSIS_VERSION) ? ANALYSIS_VERSION : 1, coverage, events: combineQualityEvents(rows(["quality", "events"])), pendingExposureMonths: shards.filter((shard) => !shard.summary.quality?.batteryExposureReady && shard.summary.battery?.daily?.length).map((shard) => shard.key) }, imports: metadata.imports || [], rawArchives: normaliseRawArchiveRegistry(metadata.rawArchives, metadata.imports), gpsImports: metadata.gpsImports || [], storage: { segmented: true, months: shards.length },
  };
}

export async function loadConsumptionMonth(state, month, kind = "consumption") {
  const shard = (state?.analysis || state?.shards)?.find((row) => row.key === month);
  if (!shard) return [];
  const snapshot = await loadShardSnapshot(shard);
  if (kind === "batteryExposure") return snapshot.battery.daily;
  return snapshot.driving.contexts.filter((row) => row.stableConsumption);
}

async function createShard(rawState, key, report = () => {}) {
  const shardState = sliceRawState(rawState, key), full = buildSnapshot(shardState, report, true), summary = compactSnapshot(full), payload = new Blob([await exportLegacyHistory(shardState)]);
  summary.quality = { ...summary.quality, intervalCoverage: true, intervalVersion: INTERVAL_VERSION, analysisVersion: ANALYSIS_VERSION, consumptionCurveReady: true, batteryExposureReady: true };
  return { key, summary, payload, rawBytes: Object.values(shardState.streams).reduce((total, stream) => total + stream.time.byteLength + Object.values(stream.columns).reduce((sumBytes, column) => sumBytes + column.byteLength, 0), 0) };
}

async function toSegmentedState(rawState, report = () => {}) {
  const keys = rawMonthKeys(rawState), shards = [];
  for (let index = 0; index < keys.length; index++) { report(70 + index / Math.max(1, keys.length) * 24, "history_segment", keys[index]); shards.push(await createShard(rawState, keys[index], report)); }
  const metadata = { imports: rawState.imports || [], rawArchives: normaliseRawArchiveRegistry(rawState.rawArchives, rawState.imports), gpsImports: rawState.gpsImports || [], customCharts: rawState.customCharts || [], journeyGroups: rawState.journeyGroups || [], ownership: validateOwnershipMetadata(rawState.ownership) };
  return { processingRevision: rawState.inputManifest ? 0 : PROCESSING_REVISION, inputManifest: rawState.inputManifest, format: HISTORY_FORMAT, version: HISTORY_VERSION, sourceHistoryVersion: rawState.sourceHistoryVersion || rawState.version || LEGACY_HISTORY_VERSION, segmented: true, model: rawState.model || "", shards, ...metadata, ...await analyseMonths(shards, metadata, report) };
}

async function loadShard(shard, report = () => {}) {
  // Do not materialise arbitrarily large months for a detail request.
  const source = shard.payload.size <= 32 * 1024 * 1024
    ? new Uint8Array(await shard.payload.arrayBuffer()) : shard.payload;
  return importLegacyHistory(source, report);
}

const CSV_FAMILIES = ["operation", "energy", "status"];
const CSV_FILENAMES = { operation: "driving_operation.csv", energy: "driving_power_energy.csv", status: "driving_status.csv" };
const SAFE_EXPORT_COLUMN = /^[a-z][a-z0-9_]{0,80}$/;
const SENSITIVE_EXPORT_COLUMNS = new Set(["vin"]);

function csvSourceAliases(family) {
  return Object.fromEntries((SPECS[family] || []).map(([source, target, aliases]) => [target, [...new Set([source, ...(aliases || [])])]]));
}

function exportQualityWarnings(snapshot) {
  const events = snapshot?.quality?.events || [], warnings = new Set();
  if (events.some((row) => row.rule === "duplicate_timestamp")) warnings.add("duplicate_timestamps_deduplicated");
  if (events.some((row) => row.rule === "unsorted_rows")) warnings.add("unsorted_rows_reordered");
  if (events.some((row) => row.rule === "invalid_values" || row.rule === "invalid_timer")) warnings.add("invalid_values_omitted");
  if (events.some((row) => row.rule === "odometer_coverage_gap")) warnings.add("telemetry_coverage_gaps_detected");
  return [...warnings];
}

export async function exportConsolidatedCsv(state, options = {}, report = () => {}) {
  const segmented = state.segmented ? state : await toSegmentedState(state, report);
  const shards = segmented.shards || [], schema = Object.fromEntries(CSV_FAMILIES.map((family) => [family, new Set()]));
  const empty = Object.fromEntries(CSV_FAMILIES.map((family) => [family, new Set()]));
  const unknown = Object.fromEntries(CSV_FAMILIES.map((family) => [family, new Set()]));
  const unsafe = Object.fromEntries(CSV_FAMILIES.map((family) => [family, new Set()]));
  const coverage = Object.fromEntries(CSV_FAMILIES.map((family) => [family, { rows: 0, firstUtc: null, lastUtc: null, model: "" }]));

  for (let index = 0; index < shards.length; index++) {
    const raw = await loadShard(shards[index], report);
    for (const family of CSV_FAMILIES) {
      const stream = raw.streams?.[family]; if (!stream) continue;
      const emptyColumns = new Set(stream.stats?.emptyColumns || []);
      for (const name of Object.keys(stream.columns || {})) {
        if (!SAFE_EXPORT_COLUMN.test(name) || SENSITIVE_EXPORT_COLUMNS.has(name)) unsafe[family].add(name);
        else if (emptyColumns.has(name)) empty[family].add(name);
        else { schema[family].add(name); empty[family].delete(name); }
      }
      for (const name of stream.stats?.unknownColumns || []) unknown[family].add(name);
      const target = coverage[family], count = Number(stream.time?.length || 0);
      target.rows += count; target.model ||= stream.model || raw.model || segmented.model || "";
      if (count) {
        const first = iso(stream.time[0]), last = iso(stream.time.at(-1));
        if (!target.firstUtc || first < target.firstUtc) target.firstUtc = first;
        if (!target.lastUtc || last > target.lastUtc) target.lastUtc = last;
      }
    }
    report(3 + (index + 1) / Math.max(1, shards.length) * 17, "csv_export", `Schema · ${shards[index].key}`);
  }

  const files = [], fileMetadata = [];
  for (let familyIndex = 0; familyIndex < CSV_FAMILIES.length; familyIndex++) {
    const family = CSV_FAMILIES[familyIndex], columns = [...schema[family]].sort((a, b) => a.localeCompare(b));
    const builder = new ExportFileBuilder(CSV_FILENAMES[family]);
    builder.appendText(["timestamp_utc", "timer_unix", "vmodel", ...columns].map(csvCell).join(",") + "\r\n");
    let written = 0;
    for (let shardIndex = 0; shardIndex < shards.length; shardIndex++) {
      const raw = await loadShard(shards[shardIndex], report), stream = raw.streams?.[family];
      if (!stream?.time?.length) continue;
      let buffer = [];
      for (let row = 0; row < stream.time.length; row++) {
        const values = [iso(stream.time[row]), stream.time[row], stream.model || raw.model || segmented.model || ""];
        for (const name of columns) values.push(stream.columns?.[name]?.[row]);
        buffer.push(values.map(csvCell).join(",")); written++;
        if (buffer.length >= 1024) { builder.appendText(buffer.join("\r\n") + "\r\n"); buffer = []; }
      }
      if (buffer.length) builder.appendText(buffer.join("\r\n") + "\r\n");
      const completed = familyIndex * shards.length + shardIndex + 1, total = CSV_FAMILIES.length * Math.max(1, shards.length);
      report(20 + completed / total * 66, "csv_export", `${family} · ${shards[shardIndex].key}`);
    }
    const file = builder.finish({ family, rows: written, columns }); files.push(file);
    fileMetadata.push({ family, filename: file.name, rows: written, bytes: file.bytes, sha256: file.sha256, firstUtc: coverage[family].firstUtc, lastUtc: coverage[family].lastUtc, columns: ["timestamp_utc", "timer_unix", "vmodel", ...columns], sourceAliases: csvSourceAliases(family), emptyColumnsOmitted: [...empty[family]].filter((name) => !schema[family].has(name)).sort(), unknownSourceColumnsOmitted: [...unknown[family]].sort(), unsafeColumnsOmitted: [...unsafe[family]].sort() });
  }

  const omittedUnknown = fileMetadata.some((file) => file.unknownSourceColumnsOmitted.length), omittedUnsafe = fileMetadata.some((file) => file.unsafeColumnsOmitted.length);
  const manifest = {
    format: "xpeng-analytics-consolidated-csv/v1",
    exportedAtUtc: new Date().toISOString(),
    applicationVersion: String(options.applicationVersion || "unknown"),
    source: { historyFormat: segmented.format, historyVersion: segmented.version, model: segmented.model || "", importCount: segmented.imports?.length || 0, monthShardCount: shards.length },
    csv: { encoding: "UTF-8", delimiter: ",", lineEnding: "CRLF", decimalSeparator: ".", timestamps: "UTC ISO 8601 and Unix seconds", missingValue: "empty cell", formulaInjectionProtection: "Text beginning with =, +, -, or @ is prefixed with an apostrophe." },
    files: fileMetadata,
    warnings: [...exportQualityWarnings(segmented.snapshot), ...(omittedUnknown ? ["unknown_source_columns_not_retained_by_importer"] : []), ...(omittedUnsafe ? ["unsafe_or_sensitive_columns_omitted"] : [])],
    notes: ["Rows are ordered by timestamp and duplicate timestamps retain the most recently imported observation.", "Column names are stable XPENG Analytics field names; source aliases are listed per file.", "Blank cells represent unavailable, invalid, or omitted values."],
  };
  const manifestBuilder = new ExportFileBuilder("manifest.json", "application/json;charset=utf-8");
  manifestBuilder.appendText(JSON.stringify(manifest, null, 2) + "\n");
  const manifestFile = manifestBuilder.finish();
  report(92, "csv_export", "Creating ZIP");
  const payload = createStoredZip([...files, manifestFile]);
  const date = new Date().toISOString().slice(0, 10);
  report(100, "csv_export_complete", "Done");
  return { filename: `xpeng-consolidated-csv-${date}.zip`, payload, manifest };
}

async function loadShardSnapshot(shard, report = () => {}, chargesOnly = false) {
  const cachedIndex = detailSnapshotCache.findIndex((entry) => entry.view === shard);
  if (cachedIndex >= 0) {
    const [cached] = detailSnapshotCache.splice(cachedIndex, 1);
    if (chargesOnly || !cached.chargesOnly) {
      detailSnapshotCache.push(cached);
      return cached.snapshot;
    }
  }
  const raw = await analysisRaw(shard, report);
  const snapshot = chargesOnly
    ? { charges: buildCharges(raw.streams.operation, raw.streams.energy, timeContext()) }
    : buildSnapshot(raw);
  useExistingIds(snapshot, shard.references);
  detailSnapshotCache.push({ view: shard, snapshot, chargesOnly });
  while (detailSnapshotCache.length > 2) detailSnapshotCache.shift();
  return snapshot;
}

function mergeRawStates(existing, fresh) {
  const streams = {};
  for (const family of ["operation", "energy", "status"]) streams[family] = mergeStream(existing.streams[family], fresh.streams[family]);
  const gps = new Map();
  for (const track of [...(existing.gpsTracks || []), ...(fresh.gpsTracks || [])]) gps.set(track.trackId, track);
  return { ...existing, version: HISTORY_VERSION, streams, model: fresh.model || existing.model, gpsTracks: [...gps.values()], gpsSelectedTracks: [] };
}

async function updateSegmentedWithRaw(state, fresh, report = () => {}) {
  const freshKeys = rawMonthKeys(fresh), byKey = new Map(state.shards.map((shard) => [shard.key, shard]));
  for (let index = 0; index < freshKeys.length; index++) {
    const key = freshKeys[index], freshMonth = sliceRawState(fresh, key), oldShard = byKey.get(key), merged = oldShard ? mergeRawStates(await loadShard(oldShard, report), freshMonth) : freshMonth;
    report(72 + index / Math.max(1, freshKeys.length) * 23, "history_segment", key);
    byKey.set(key, await createShard(merged, key, report));
  }
  const metadata = { imports: state.imports, rawArchives: state.rawArchives, gpsImports: state.gpsImports, customCharts: state.customCharts, journeyGroups: state.journeyGroups, ownership: validateOwnershipMetadata(state.ownership) }, shards = [...byKey.values()].sort((a, b) => a.key.localeCompare(b.key));
  return { ...state, shards, ...await analyseMonths(shards, metadata, report) };
}

// One GPX can supply several independently trimmed trips.
// Older monthly histories can have multiple distinct slices of one source
// without matchedTripId. Keep their stored IDs, including legacy suffixes.
const gpsSliceKey = track => track.matchedTripId
  ? JSON.stringify([track.sourceTrackId || track.trackId, track.matchedTripId])
  : JSON.stringify([track.trackId]);

async function updateSegmentedWithGps(state, gpsState, report = () => {}) {
  const keys = rawMonthKeys(gpsState), byKey = new Map(state.shards.map((shard) => [shard.key, shard]));
  for (let index = 0; index < keys.length; index++) {
    const key = keys[index], { start, end } = monthRange(key), oldShard = byKey.get(key);
    const raw = oldShard ? await loadShard(oldShard, report) : emptyRawMonthState(state.model), incoming = (gpsState.gpsTracks || []).map((track) => sliceTrack(track, start, end, key)).filter(Boolean), tracks = new Map((raw.gpsTracks || []).map((track) => [gpsSliceKey(track), track]));
    for (const track of incoming) tracks.set(gpsSliceKey(track), track);
    raw.gpsTracks = [...tracks.values()]; raw.gpsSelectedTracks = [];
    report(72 + index / Math.max(1, keys.length) * 23, "history_segment", key);
    byKey.set(key, await createShard(raw, key, report));
  }
  const metadata = { imports: state.imports, rawArchives: state.rawArchives, gpsImports: state.gpsImports, customCharts: state.customCharts, journeyGroups: state.journeyGroups, ownership: validateOwnershipMetadata(state.ownership) }, shards = [...byKey.values()].sort((a, b) => a.key.localeCompare(b.key));
  return { ...state, shards, ...await analyseMonths(shards, metadata, report) };
}

export async function importArchive(state, source, filename, report = () => {}, processingProfile = {}) {
  const digest = await sourceDigest(source);
  const existing = (state.imports || []).find((item) => item.sha256 === digest);
  if (existing && archiveCoverageAlreadyAnalysed(state, existing)) return { state, skipped: true, archiveSha256: digest, totalRows: 0, sourceStartUtc: existing.sourceStartUtc || null, sourceEndUtc: existing.sourceEndUtc || null };
  if (!state.segmented && Object.keys(state.streams || {}).length) state = await toSegmentedState(state, report);
  const freshResult = await importArchiveRaw(emptyState(), source, filename, report, processingProfile, digest);
  const model = compatibleModel(state.model, freshResult.state.model);
  if (!existing && state.imports?.length && processingProfile?.confirmVehicle &&
      !await processingProfile.confirmVehicle(filename)) throw new Error("cancelled");
  if (!state.segmented) {
    const segmented = await toSegmentedState(freshResult.state, report);
    return { ...freshResult, state: segmented };
  }
  const imported = freshResult.state.imports[0], metadata = { imports: [imported, ...(state.imports || []).filter((item) => item.sha256 !== imported.sha256)], rawArchives: mergeRawArchiveRegistry(state.rawArchives, freshResult.state.rawArchives), gpsImports: state.gpsImports || [], customCharts: state.customCharts || [], journeyGroups: state.journeyGroups || [], ownership: validateOwnershipMetadata(state.ownership) };
  const base = { ...state, model, ...metadata };
  return { ...freshResult, state: await updateSegmentedWithRaw(base, freshResult.state, report) };
}

export async function importGps(state, source, filename, options = {}, report = () => {}, knownDigest = null) {
  if (!state.segmented && Object.keys(state.streams || {}).length) state = await toSegmentedState(state, report);
  if (!state.segmented) return importGpsRaw(state, source, filename, options, report, knownDigest);
  const gpsResult = await importGpsRaw(emptyState(), source, filename, options, report, knownDigest), imported = gpsResult.state.gpsImports[0];
  const latestTelemetry = Date.parse(state.snapshot?.overview?.lastUtc || "") / 1000, pendingBoundary = finite(latestTelemetry) ? latestTelemetry - GPS_PENDING_RETENTION_SECONDS : -Infinity;
  gpsResult.state.gpsTracks = (gpsResult.state.gpsTracks || []).filter((track) => {
    const start = Number(track.time?.[0]), end = Number(track.time?.at?.(-1));
    const overlapsJourney = (state.snapshot?.journeys || []).some((journey) => Date.parse(journey.endedAtUtc) / 1000 >= start && Date.parse(journey.startedAtUtc) / 1000 <= end);
    return overlapsJourney || end >= pendingBoundary;
  });
  const base = { ...state, gpsImports: [imported, ...(state.gpsImports || []).filter((item) => item.sha256 !== imported.sha256)] };
  const updated = await updateSegmentedWithGps(base, gpsResult.state, report);
  return { ...gpsResult, state: updated };
}

// The RAW index describes date ranges, not their contents. An export can
// cover both endpoints and still omit an entire trip, or an individual sample.
function verifyRefreshCoverage(before, after) {
  for (const family of CSV_FAMILIES) {
    const original = before.streams[family];
    if (!original.time.length) continue;
    const updated = after?.streams[family];
    if (!updated || updated.time.length < original.time.length) throw new Error("missing_raw_sources_samples");
    const columns = Object.entries(original.columns).map(([name, values]) => [values, updated.columns[name]]);
    let next = 0;
    for (let i = 0; i < original.time.length; i++, next++) {
      const timestamp = original.time[i];
      while (updated.time[next] < timestamp) next++;
      if (updated.time[next] !== timestamp) throw new Error("missing_raw_sources_timestamp");
      for (let j = 0; j < columns.length; j++) {
        const pair = columns[j];
        if (Number.isFinite(pair[0][i]) && pair[0][i] !== pair[1]?.[next]) throw new Error("missing_raw_sources_value");
      }
    }
  }
}

async function carryForwardGps(previous, rebuilt, report = () => {}, knownGps = new Set()) {
  const tracks = [];
  if (previous?.segmented) {
    for (let index = 0; index < previous.shards.length; index++) {
      const shard = previous.shards[index];
      const raw = await loadShard(shard, report);
      const replacement = rebuilt.shards.find((item) => item.key === shard.key);
      const updated = replacement && await loadShard(replacement, report);
      compatibleModel(raw.model, updated?.model);
      verifyRefreshCoverage(raw, updated);
      tracks.push(...(raw.gpsTracks || []));
      report(78 + (index + 1) / Math.max(1, previous.shards.length) * 8, "drive_history_refresh", shard.key);
    }
  } else tracks.push(...(previous?.gpsTracks || []));
  // A file can be present as pending slices or as a rejected duplicate
  // without appearing in the dashboard's list of selected routes.
  for (const track of tracks) {
    for (const id of [track.sourceTrackId || track.trackId, ...(track.ignoredSourceIds || [])]) {
      const prefix = /^gps_([a-f0-9]{16})_/.exec(id);
      if (prefix) knownGps.add(prefix[1]);
    }
  }
  const gpsImports = previous.gpsImports || [];
  const base = { ...rebuilt, gpsImports, snapshot: { ...rebuilt.snapshot, gpsImports } };
  return tracks.length ? updateSegmentedWithGps(base, { gpsTracks: tracks }, report) : base;
}

export async function rebuildHistoryFromSources(historySource, xpengSources = [], gpsSources = [], report = () => {}, processingProfile = {}) {
  let context = await beginHistoryRebuild(historySource, (percent, phase, detail) => report(2 + percent * .06, phase, detail));
  for (let index = 0; index < xpengSources.length; index++) {
    const source = xpengSources[index];
    const start = 8 + index / xpengSources.length * 62;
    const span = 62 / xpengSources.length;
    context = await addHistoryRebuildSource(context, source, "xpeng", (percent, _phase, detail) => report(start + percent / 100 * span, "drive_history_refresh", `${index + 1}/${xpengSources.length} · ${detail || source.name || "XPENG ZIP"}`), processingProfile);
  }
  if (gpsSources.length) {
    for (let index = 0; index < gpsSources.length; index++) {
      const source = gpsSources[index];
      const start = 72 + index / gpsSources.length * 16;
      const span = 16 / gpsSources.length;
      context = await addHistoryRebuildSource(context, source, "gps", (percent, _phase, detail) => report(start + percent / 100 * span, "drive_history_refresh", `${index + 1}/${gpsSources.length} · ${detail || source.name || "GPS"}`), processingProfile);
    }
  }
  return finishHistoryRebuild(context, report);
}

export async function beginHistoryRebuild(historySource, report = () => {}) {
  const previous = await importHistory(historySource, report);
  return { previous, rebuilt: emptyState(), xpengSourceCount: 0, gpsCarried: false };
}

export async function addHistoryRebuildSource(context, source, kind, report = () => {}, processingProfile = {}) {
  if (!context?.previous || !context?.rebuilt) throw new Error("history_integrity");
  const input = source.file ?? source.blob ?? source;
  const filename = source.name || source.file?.name || (kind === "gps" ? "gps-source.gpx" : "xpeng-source.zip");
  if (kind === "gps") {
    const knownGps = context.knownGps || new Set();
    const rebuilt = context.gpsCarried ? context.rebuilt : await carryForwardGps(context.previous, context.rebuilt, report, knownGps);
    const digest = await sourceDigest(input);
    // Keep existing slices and trimming decisions when Drive has the same source.
    if (source.expectedDigest && digest !== source.expectedDigest) throw new Error("history_integrity");
    const prior = rebuilt.gpsImports.find(record => record.sha256 === digest);
    if (source.expectedDigest && !prior) throw new Error("missing_raw_sources");
    if (prior && knownGps.has(digest.slice(0, 16))) {
      return { ...context, rebuilt, knownGps, gpsCarried: true };
    }
    const result = await importGps(rebuilt, input, filename, { trimMeters: prior?.trimMeters || 0 }, report, digest);
    // A previously unselected alternative may now score higher. Only accept
    // enrichment that preserves the user's existing route choices.
    const keepsRoutes = (before, after) => {
      const ids = new Set(after.gps.tracks.map(row => row.trackId));
      return before.gps.tracks.every(row => ids.has(row.trackId));
    };
    if (prior && (!keepsRoutes(rebuilt.snapshot, result.state.snapshot) || rebuilt.shards.some(shard => {
      const next = result.state.shards.find(item => item.key === shard.key);
      return !next || (next !== shard && !keepsRoutes(shard.summary, next.summary));
    }))) return { ...context, rebuilt, knownGps, gpsCarried: true };
    return { ...context, rebuilt: result.state, knownGps, gpsCarried: true };
  }
  if (context.gpsCarried) throw new Error("history_integrity");
  if (!context.xpengSourceCount && processingProfile?.confirmVehicle &&
      !await processingProfile.confirmVehicle(filename)) throw new Error("cancelled");
  const result = await importArchive(context.rebuilt, input, filename, report, processingProfile);
  if (source.expectedDigest && result.archiveSha256 !== source.expectedDigest) throw new Error("history_integrity");
  if (!context.previous.imports.some(row => row.sha256 === result.archiveSha256)) throw new Error("missing_raw_sources");
  compatibleModel(context.previous.model, result.state.model);
  return { ...context, rebuilt: result.state, xpengSourceCount: context.xpengSourceCount + 1 };
}

async function verifyRetainedGps(previous, rebuilt, report) {
  if (!previous.gpsImports.length && !previous.snapshot.gps.tracks.length) return;
  for (const shard of previous.shards) {
    const before = await loadShard(shard, report);
    if (!before.gpsTracks.length) continue;
    const target = rebuilt.shards.find(item => item.key === shard.key);
    if (!target) throw new Error("missing_raw_sources_gps");
    const after = await loadShard(target, report);
    const tracks = new Map(after.gpsTracks.map(track => [gpsSliceKey(track), track]));
    for (const original of before.gpsTracks) {
      const match = tracks.get(gpsSliceKey(original));
      if (!match || match.requestedTrimMeters !== original.requestedTrimMeters || match.trimMeters !== original.trimMeters) throw new Error("missing_raw_sources_gps");
      for (const field of ["time", "lat", "lon", "elevation", "speedMps", "segment"]) {
        if (match[field].length !== original[field].length ||
            original[field].some((value, i) => !Object.is(value, match[field][i]))) throw new Error("missing_raw_sources_gps");
      }
    }
  }
}

export async function finishHistoryRebuild(context, report = () => {}) {
  if (!context?.xpengSourceCount) throw new Error("missing_raw_sources");
  const { previous } = context;
  let rebuilt = context.rebuilt;
  const digests = new Set(rebuilt.imports.map(source => source.sha256));
  if (!previous.imports.length || !digests.size) throw new Error("missing_raw_sources");
  if (previous.imports.some(source => !digests.has(source.sha256))) {
    // Older Drive retention kept a subset of imports. Only a staged, consented
    // rebuild may use it. carryForwardGps verifies all streams, even without GPS.
    if (!context.reduced || !previous.segmented || !previous.shards.length ||
        !previous.model || previous.model.toUpperCase() !== rebuilt.model?.toUpperCase() ||
        [...digests].some(hash => !previous.imports.some(row => row.sha256 === hash))) {
      throw new Error("missing_raw_sources");
    }
  }
  if (!context.gpsCarried) rebuilt = await carryForwardGps(previous, rebuilt, report);
  // Reject even a fully covered timeline if edits would lose their targets.
  for (const [collection, id] of [["trips", "tripId"], ["journeys", "journeyId"], ["charges", "chargeId"]]) {
    const ids = new Set(rebuilt.snapshot[collection].map(row => row[id]));
    if (previous.snapshot[collection].some(row => !ids.has(row[id]))) throw new Error("missing_raw_sources_activity");
  }
  await verifyRetainedGps(previous, rebuilt, report);
  // Keep the user's original names, import dates and extension fields.
  const gpsImports = rebuilt.gpsImports.map(row => previous.gpsImports.find(old => old.sha256 === row.sha256) ?? row);
  rebuilt = { ...rebuilt, imports: previous.imports, gpsImports,
    snapshot: { ...rebuilt.snapshot, imports: previous.imports, gpsImports } };
  rebuilt = setRawArchives(rebuilt, mergeRawArchiveRegistry(rebuilt.rawArchives, previous.rawArchives));
  rebuilt = setCustomCharts(rebuilt, previous.customCharts);
  rebuilt = setJourneyGroups(rebuilt, previous.journeyGroups);
  rebuilt = setOwnershipMetadata(rebuilt, previous.ownership);
  report(99, "drive_history_refresh", "Finalising refreshed history");
  return { ...rebuilt, processingRevision: PROCESSING_REVISION, inputManifest: previous.inputManifest, version: HISTORY_VERSION, sourceHistoryVersion: HISTORY_VERSION };
}

// Keep opaque fields out of calculations. Overlay validated edits only at the
// serialization boundary. Match records by identity so deletions stay deleted.
function preserveFields(previous, current) {
  if (!previous || !current || typeof previous !== "object" || typeof current !== "object") return current;
  if (Array.isArray(current)) {
    if (!Array.isArray(previous)) return current;
    const key = row => row?.id ?? row?.groupId ?? row?.key ?? row?.sha256;
    const prior = new Map(previous.map(row => [key(row), row]));
    return current.map(row => key(row) == null ? row : preserveFields(prior.get(key(row)), row));
  }
  if (Array.isArray(previous)) return current;
  const output = { ...previous };
  for (const [field, value] of Object.entries(current)) {
    output[field] = preserveFields(previous[field], value);
  }
  return output;
}

async function exportSegmentedHistory(state, report = () => {}) {
  const chunks = [], shardRecords = []; let offset = 0;
  for (let index = 0; index < state.shards.length; index++) {
    const shard = state.shards[index], summaryRaw = new TextEncoder().encode(JSON.stringify(shard.summary)), summary = await gzip(summaryRaw), payload = shard.payload;
    const summaryRecord = { offset, bytes: summary.byteLength, rawBytes: summaryRaw.byteLength, sha256: await hash(summary) }; chunks.push(summary); offset += summary.byteLength;
    const payloadBytes = new Uint8Array(await payload.arrayBuffer()), payloadRecord = { offset, bytes: payloadBytes.byteLength, sha256: await hash(payloadBytes) }; chunks.push(payload); offset += payloadBytes.byteLength;
    shardRecords.push({ key: shard.key, rawBytes: shard.rawBytes || 0, summary: summaryRecord, payload: payloadRecord });
    report(8 + (index + 1) / Math.max(1, state.shards.length) * 88, "history_export", shard.key);
  }
  // Legacy stream offsets are relative to the old container.
  const { streams, gps, ...prior } = state.inputManifest || {};
  const manifest = new TextEncoder().encode(JSON.stringify(preserveFields(prior, { appVersion: APP_VERSION, processingRevision: state.processingRevision ?? 0, format: SEGMENTED_HISTORY_FORMAT, version: HISTORY_VERSION, exportedAtUtc: new Date().toISOString(), model: state.model, imports: state.imports || [], rawArchives: normaliseRawArchiveRegistry(state.rawArchives, state.imports), gpsImports: state.gpsImports || [], customCharts: validateCustomCharts(state.customCharts), journeyGroups: validateJourneyGroups(state.journeyGroups), ownership: validateOwnershipMetadata(state.ownership), shards: shardRecords })));
  const length = new Uint8Array(4); new DataView(length.buffer).setUint32(0, manifest.byteLength, false);
  return new Blob([HISTORY_MAGIC, length, manifest, ...chunks], { type: "application/octet-stream" });
}

async function importSegmentedHistory(source, manifest, manifestLength, report = () => {}) {
  if (!Array.isArray(manifest.shards) || !manifest.shards.length) throw new Error("history_integrity");
  const sourceSize = sourceLength(source), payloadStart = 12 + manifestLength, shards = [];
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  let indicesUpdated = false;
  async function verified(item) {
    const start = payloadStart + item.offset;
    const bytes = await readSourceRange(source, start, start + item.bytes);
    if (await hash(bytes) !== item.sha256) throw new Error("history_integrity");
    return bytes;
  }
  async function readIndex(item) {
    try {
      const raw = await gunzip(await verified(item));
      if (item.rawBytes != null && item.rawBytes !== raw.length) throw new Error();
      return JSON.parse(new TextDecoder().decode(raw));
    } catch { throw new Error("history_integrity"); }
  }
  for (let index = 0; index < manifest.shards.length; index++) {
    const record = manifest.shards[index], summaryRecord = record?.summary, payloadRecord = record?.payload;
    for (const item of [summaryRecord, payloadRecord]) if (!item || !Number.isSafeInteger(item.offset) || !Number.isSafeInteger(item.bytes) || item.offset < 0 || item.bytes < 0 || payloadStart + item.offset + item.bytes > sourceSize) throw new Error("history_integrity");
    // Overlap index inflation with payload verification inside this worker.
    // Keep large months sequential and never queue a second raw month.
    let [summary, payloadBytes] = summaryRecord.bytes + payloadRecord.bytes <= 8 * 1024 * 1024
      ? await Promise.all([readIndex(summaryRecord), verified(payloadRecord)])
      : [await readIndex(summaryRecord), await verified(payloadRecord)];
    const start = payloadStart + payloadRecord.offset, end = start + payloadRecord.bytes;
    // Keep only the compressed range, so selected records can still open on demand.
    const payload = source instanceof Blob ? source.slice(start, end) : new Blob([payloadBytes]);
    // Old indices treated absent current as zero or discarded measured
    // intervals around a gap. Rebuild from the verified monthly payload.
    const quality = summary.quality;
    if (!quality?.intervalCoverage || quality.intervalVersion !== INTERVAL_VERSION ||
        quality.analysisVersion !== ANALYSIS_VERSION || summary.timezone !== timezone) {
      indicesUpdated = true;
      // The entire compressed month was just read and authenticated. A
      // subarray avoids thousands of additional File.slice() reads.
      const raw = await importLegacyHistory(payloadBytes, report);
      summary = compactSnapshot(buildSnapshot(raw, report, true));
      summary.quality = { ...summary.quality, intervalCoverage: true, intervalVersion: INTERVAL_VERSION, analysisVersion: ANALYSIS_VERSION, consumptionCurveReady: true, batteryExposureReady: true };
    } else if (!Array.isArray(quality.stationaryDays)) {
      // Older compact indices only list active days. Inspect the verified
      // payload when parked telemetry exists outside the driving calendar.
      const driven = new Set(summary.daily.filter(day => day.trips).map(day => day.date));
      quality.stationaryDays = summary.battery?.daily?.some(day => !driven.has(day.date))
        ? stationaryDays((await importLegacyHistory(payloadBytes, report)).streams.operation) : [];
    }
    shards.push({ key: record.key, rawBytes: Number(record.rawBytes || 0), summary, payload });
    report(8 + (index + 1) / manifest.shards.length * 86, "history_read", record.key);
  }
  const imports = Array.isArray(manifest.imports) ? manifest.imports : [];
  const metadata = { imports, rawArchives: normaliseRawArchiveRegistry(manifest.rawArchives, imports), gpsImports: Array.isArray(manifest.gpsImports) ? manifest.gpsImports : [], customCharts: validateCustomCharts(manifest.customCharts), journeyGroups: validateJourneyGroups(manifest.journeyGroups), ownership: validateOwnershipMetadata(manifest.ownership) };
  return { indicesUpdated, processingRevision: Number.isSafeInteger(manifest.processingRevision) ? manifest.processingRevision : 0, inputManifest: manifest, format: HISTORY_FORMAT, version: HISTORY_VERSION, sourceHistoryVersion: Number(manifest.version || HISTORY_VERSION), segmented: true, model: manifest.model || "", shards, ...metadata, ...await analyseMonths(shards, metadata, report) };
}

export async function exportHistory(state, report = () => {}) {
  const segmented = state.segmented ? state : await toSegmentedState(state, report);
  return exportSegmentedHistory(segmented, report);
}

export async function importHistory(source, report = () => {}) {
  const sourceSize = sourceLength(source), header = await readSourceRange(source, 0, Math.min(12, sourceSize));
  if (header.length < 12 || !HISTORY_MAGIC_PREFIX.every((value, index) => header[index] === value) || !SUPPORTED_HISTORY_VERSIONS.includes(header[7])) throw new Error("history_version");
  const manifestLength = new DataView(header.buffer, header.byteOffset + 8, 4).getUint32(0, false);
  if (manifestLength > 64_000_000 || 12 + manifestLength > sourceSize) throw new Error("history_integrity");
  let manifest;
  try { manifest = JSON.parse(new TextDecoder().decode(await readSourceRange(source, 12, 12 + manifestLength))); } catch { throw new Error("history_integrity"); }
  if (!manifest || typeof manifest !== "object") throw new Error("history_integrity");
  if (manifest.format === SEGMENTED_HISTORY_FORMAT && manifest.version === header[7] && SUPPORTED_HISTORY_VERSIONS.includes(manifest.version)) return importSegmentedHistory(source, manifest, manifestLength, report);
  const legacy = await importLegacyHistory(source, report);
  return toSegmentedState(legacy, report);
}

export async function loadRecordDetails(state, request = {}, report = () => {}) {
  if (!state?.segmented) return { trips: state?.snapshot?.trips || [], journeys: state?.snapshot?.journeys || [], charges: state?.snapshot?.charges || [] };
  const journeyIds = new Set(request.journeyIds || []), tripIds = new Set(request.tripIds || []), chargeIds = new Set(request.chargeIds || []), keys = new Set();
  const curveIds = new Set(request.chargeCurveIds || []);
  const chargesOnly = !journeyIds.size && !tripIds.size && (chargeIds.size > 0 || curveIds.size > 0);
  const curves = new Map();
  const views = state.analysis || state.shards;
  const keyFor = record => {
    const time = Date.parse(record.startedAtUtc) / 1000;
    return views.find(view => view.tail && time >= monthRange(view.key).end && time < view.until)?.key || recordShardKey(record);
  };
  const requestedJourneyTripIds = new Set();
  for (const journey of state.snapshot.journeys || []) {
    if (!journeyIds.has(journey.journeyId)) continue;
    keys.add(keyFor(journey));
    for (const tripId of journey.tripIds || []) requestedJourneyTripIds.add(tripId);
  }
  for (const trip of state.snapshot.trips || []) if (tripIds.has(trip.tripId) || requestedJourneyTripIds.has(trip.tripId)) keys.add(keyFor(trip));
  for (const charge of state.snapshot.charges || []) {
    if (chargeIds.has(charge.chargeId) || curveIds.has(charge.chargeId)) keys.add(keyFor(charge));
    if (curveIds.has(charge.chargeId)) curves.set(charge.chargeId, { personalCurve: [], lowSocMinutes: null });
  }
  const details = { trips: [], journeys: [], charges: [] };
  for (const key of keys) {
    const shard = views.find((candidate) => candidate.key === key); if (!shard) continue;
    const full = await loadShardSnapshot(shard, report, chargesOnly);
    if (!chargesOnly) {
      const shardJourneyTripIds = new Set(full.journeys.filter((journey) => journeyIds.has(journey.journeyId)).flatMap((journey) => journey.tripIds || []));
      details.trips.push(...full.trips.filter((trip) => tripIds.has(trip.tripId) || shardJourneyTripIds.has(trip.tripId)).map((trip) => ({ ...trip, detailLoaded: true })));
      details.journeys.push(...full.journeys.filter((journey) => journeyIds.has(journey.journeyId)).map((journey) => ({ ...journey, detailLoaded: true })));
    }
    details.charges.push(...full.charges.filter((charge) => chargeIds.has(charge.chargeId)).map((charge) => ({ ...charge, detailLoaded: true })));
    for (const charge of full.charges) {
      if (curves.has(charge.chargeId)) curves.set(charge.chargeId, chargeCurveSummary(charge.series));
    }
  }
  details.chargeCurves = [...curves].map(([chargeId, summary]) => ({ chargeId, ...summary }));
  return details;
}

export function isNativeHistory(bytes) { return bytes.length >= HISTORY_MAGIC.length && HISTORY_MAGIC_PREFIX.every((value, index) => bytes[index] === value) && SUPPORTED_HISTORY_VERSIONS.includes(bytes[7]); }
