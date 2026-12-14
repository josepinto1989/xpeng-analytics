import { staging, storageKey } from "./environment.js";
import { driveRegistryUpdates } from "./raw-archive-registry.js";

const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const DRIVE_API = "https://www.googleapis.com/drive/v3";
const DRIVE_UPLOAD_API = "https://www.googleapis.com/upload/drive/v3";
const FOLDER_MIME = "application/vnd.google-apps.folder";
const HISTORY_MIME = "application/vnd.xpeng.analytics-history";
const FOLDER_NAME = "XPENG Analytics";
const HISTORY_NAME = "xpeng-analytics-history.xpeng";
const HISTORY_APP_PROPERTY = "xpengAnalyticsHistory";
const HISTORY_APP_PROPERTY_VALUE = "1";
const BACKUP_ROLE_PROPERTY = "backupRole";
const BACKUP_ROLE_CURRENT = "current";
const BACKUP_ROLE_RECOVERY = "recovery";
const COVERAGE_START_PROPERTY = "coverageStart";
const COVERAGE_END_PROPERTY = "coverageEnd";
const HISTORY_VERSION_PROPERTY = "historyVersion";
const IMPORT_COUNT_PROPERTY = "importCount";
const ORIGINAL_FOLDER_NAME = "Raw Files";
const LEGACY_ORIGINAL_FOLDER_NAME = "Original XPENG exports";
const ORIGINAL_ARCHIVE_PROPERTY = "xpengOriginalExport";
const ORIGINAL_ARCHIVE_PROPERTY_VALUE = "1";
const ORIGINAL_DIGEST_PROPERTY = "sourceSha256";
const ORIGINAL_COVERAGE_START_PROPERTY = "sourceCoverageStart";
const ORIGINAL_COVERAGE_END_PROPERTY = "sourceCoverageEnd";
const GPS_FOLDER_NAME = "Original GPX files";
const GPS_ARCHIVE_PROPERTY = "xpengOriginalGps";
const GPS_ARCHIVE_PROPERTY_VALUE = "1";
const SESSION_KEY = storageKey("xpeng-analytics.drive-session.v2");
const UPLOAD_CHUNK_BYTES = 8 * 1024 * 1024;
const SETTINGS_KEY = storageKey("xpeng-analytics.google-drive.v2");
const GIS_SCRIPT = "https://accounts.google.com/gsi/client";

const defaultStorage = typeof localStorage === "undefined" ? null : localStorage;
const defaultClientId = !staging && typeof import.meta !== "undefined" ? (import.meta.env?.VITE_GOOGLE_CLIENT_ID || "").trim() : "";

function readJson(storage, key) {
  try { return JSON.parse(storage?.getItem(key) || "null") || {}; } catch { return {}; }
}

function writeJson(storage, key, value) {
  try { storage?.setItem(key, JSON.stringify(value)); } catch { /* Preferences are best-effort. */ }
}

function escapeDriveQuery(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function driveQuery(parameters) {
  const query = new URLSearchParams(parameters);
  return query.toString();
}

function parseDriveError(response, payload) {
  const reason = payload?.error?.errors?.[0]?.reason || payload?.error?.status || "";
  const message = payload?.error?.message || `${response.status} ${response.statusText}`;
  const error = new Error(message);
  if (["storageQuotaExceeded", "quotaExceeded"].includes(reason)) error.code = "driveQuota";
  else if (["rateLimitExceeded", "userRateLimitExceeded", "sharingRateLimitExceeded"].includes(reason) || response.status === 429) error.code = "driveRateLimit";
  else if (response.status === 401 || response.status === 403) error.code = "driveAuthorisation";
  else if (response.status === 404) error.code = "driveFileMissing";
  else error.code = "driveNetwork";
  return error;
}

async function responsePayload(response) {
  const text = await response.text();
  if (!text) return null;
  try { return JSON.parse(text); } catch { return text; }
}

export function googleDriveConfiguration(clientId = defaultClientId) {
  return { configured: !staging && Boolean(clientId), clientId };
}

export function readGoogleDriveSettings(storage = defaultStorage, permissionId = null) {
  const cached = permissionId && readJson(storage, SETTINGS_KEY);
  const stored = cached && cached.permissionId === permissionId ? cached : {};
  return {
    autoSync: false,
    archiveOriginals: false,
    archiveGps: false,
    folderId: typeof stored.folderId === "string" ? stored.folderId : null,
    originalFolderId: typeof stored.originalFolderId === "string" ? stored.originalFolderId : null,
    gpsFolderId: typeof stored.gpsFolderId === "string" ? stored.gpsFolderId : null,
    fileId: typeof stored.fileId === "string" ? stored.fileId : null,
    modifiedTime: typeof stored.modifiedTime === "string" ? stored.modifiedTime : null,
    size: Number(stored.size || 0),
    coverageStartUtc: typeof stored.coverageStartUtc === "string" ? stored.coverageStartUtc : null,
    coverageEndUtc: typeof stored.coverageEndUtc === "string" ? stored.coverageEndUtc : null,
    historyVersion: Number(stored.historyVersion || 0),
  };
}

export function createGoogleDriveClient({
  clientId = defaultClientId,
  fetchImpl = globalThis.fetch?.bind(globalThis),
  storage = defaultStorage,
  loadIdentity = null,
} = {}) {
  let session;
  const configured = () => !staging && Boolean(clientId && fetchImpl);
  const required = () => {
    if (!session?.isAuthorised()) throw reconnect();
    return session;
  };
  const disconnect = () => {
    session?.close(true);
    session = null;
  };
  // Each attempt owns its token, signal and destination. Never install a
  // replacement token in a closure reachable by an earlier asynchronous task.
  const authorise = async (options) => {
    if (!configured()) throw Object.assign(new Error("Drive unavailable"), { code: "driveNotConfigured" });
    session?.close();
    const id = crypto.randomUUID();
    try {
      storage.setItem(SESSION_KEY, id);
    } catch { throw reconnect(); }
    const attempt = createSession({ clientId, fetchImpl, storage, loadIdentity, id });
    session = attempt;
    try {
      await attempt.authorise(options);
      if (required() !== attempt) throw reconnect();
      return true;
    } catch (error) {
      attempt.close();
      throw error;
    }
  };

  const invoke = (method) => async (...args) => {
    const current = required();
    const result = await current[method](...args);
    if (required() !== current) throw reconnect();
    return result;
  };
  return {
    configured, authorise, disconnect,
    invalidate: () => session?.close(),
    isAuthorised: () => Boolean(session?.isAuthorised()),
    context: () => session?.isAuthorised() ? session : null,
    identity: () => required().identity(),
    settings: () => required().settings(),
    clearConsent: () => session?.clearConsent(),
    allowNextBackup: () => required().allowNextBackup(),
    setAutoSync: (value) => required().setAutoSync(value),
    setArchiveOriginals: (value) => required().setArchiveOriginals(value),
    setArchiveGps: (value) => required().setArchiveGps(value),
    refreshBackup: invoke("refreshBackup"),
    listBackups: invoke("listBackups"),
    listOriginalExports: invoke("listOriginalExports"),
    listGpsExports: invoke("listGpsExports"),
    uploadOriginalExport: invoke("uploadOriginalExport"),
    uploadGpsExport: invoke("uploadGpsExport"),
    downloadOriginalExport: invoke("downloadOriginalExport"),
    deleteOriginalExport: invoke("deleteOriginalExport"),
    uploadHistory: invoke("uploadHistory"),
    downloadHistory: invoke("downloadHistory"),
  };
}

export const driveSessionKey = SESSION_KEY;
const reconnect = () => Object.assign(new Error("Drive session changed"), { code: "driveReconnect" });

function createSession({ clientId, fetchImpl, storage, loadIdentity, id }) {
  const controller = new AbortController();
  let accessToken, expiresAt, user, identityPromise, settings, once = false;
  const valid = () => {
    try {
      return !controller.signal.aborted && storage.getItem(SESSION_KEY) === id;
    } catch { return false; }
  };
  const check = () => {
    if (!valid() || !accessToken || !(Date.now() < expiresAt - 60_000)) throw reconnect();
  };
  const close = (revoke = false) => {
    const token = accessToken;
    controller.abort();
    accessToken = null;
    if (token && revoke) globalThis.google?.accounts?.oauth2?.revoke?.(token, () => {});
  };
  const persist = (updates) => {
    check();
    settings = { ...settings, ...updates };
    const { autoSync, archiveOriginals, archiveGps, ...destination } = settings;
    writeJson(storage, SETTINGS_KEY, { ...destination, permissionId: user.permissionId });
    return { ...settings };
  };

  const loadGoogleIdentity = async () => {
    if (loadIdentity) return loadIdentity();
    if (globalThis.google?.accounts?.oauth2) return globalThis.google;
    if (identityPromise) return identityPromise;
    identityPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${GIS_SCRIPT}"]`);
      const script = existing || document.createElement("script");
      const onLoad = () => globalThis.google?.accounts?.oauth2 ? resolve(globalThis.google) : reject(Object.assign(new Error("Google Identity Services did not initialise."), { code: "driveUnavailable" }));
      const onError = () => reject(Object.assign(new Error("Google Identity Services could not be loaded."), { code: "driveUnavailable" }));
      script.addEventListener("load", onLoad, { once: true });
      script.addEventListener("error", onError, { once: true });
      if (!existing) {
        script.src = GIS_SCRIPT;
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
    });
    return identityPromise;
  };

  const authorise = async ({ prompt = "select_account" } = {}) => {
    const googleApi = await loadGoogleIdentity();
    if (!valid()) throw reconnect();
    await new Promise((resolve, reject) => {
      let settled = false;
      const callback = (response) => {
        if (settled) return;
        settled = true;
        if (response?.error || !response?.access_token) {
          reject(Object.assign(new Error(response?.error_description || response?.error || "Google authorisation was not completed."), { code: response?.error === "access_denied" ? "driveAccessDenied" : "driveAuthorisation" }));
          return;
        }
        if (!valid()) return reject(reconnect());
        accessToken = response.access_token;
        expiresAt = Date.now() + Math.max(60, Number(response.expires_in || 3600)) * 1000;
        resolve(true);
      };
      const error_callback = (response) => {
        if (settled) return;
        settled = true;
        reject(Object.assign(new Error(response?.message || response?.type || "Google authorisation was not completed."), { code: response?.type === "popup_closed" ? "driveAccessDenied" : "driveAuthorisation" }));
      };
      const tokenClient = googleApi.accounts.oauth2.initTokenClient({ client_id: clientId, scope: DRIVE_SCOPE, callback, error_callback });
      tokenClient.requestAccessToken({ prompt });
    });
    user = await account();
    check();
    if (typeof user?.permissionId !== "string" || !user.permissionId.trim()) throw reconnect();
    settings = readGoogleDriveSettings(storage, user.permissionId);
  };

  const request = async (url, options = {}, allowedStatuses = []) => {
    check();
    let response;
    try {
      response = await fetchImpl(url, { ...options, signal: controller.signal, headers: { Authorization: `Bearer ${accessToken}`, ...(options.headers || {}) } });
    } catch (cause) {
      check();
      throw Object.assign(new Error("Google Drive could not be reached.", { cause }), { code: "driveNetwork" });
    }
    check();
    if (!response.ok && !allowedStatuses.includes(response.status)) {
      const error = parseDriveError(response, await responsePayload(response));
      if (error.code === "driveAuthorisation") close();
      throw error;
    }
    return response;
  };

  const uploadedBytes = (response) => {
    const range = response?.headers?.get("Range") || response?.headers?.get("range") || "";
    const match = range.match(/bytes=0-(\d+)/i);
    return match ? Number(match[1]) + 1 : 0;
  };

  const resumableUpload = async (uploadUrl, blob, mimeType = HISTORY_MIME, onProgress = () => {}) => {
    if (!(blob instanceof Blob) || !blob.size) throw Object.assign(new Error("The upload is empty."), { code: "driveUpload" });
    let offset = 0;
    let lastError = null;
    onProgress(0);
    for (let attempt = 0; attempt < 3 && offset < blob.size; attempt += 1) {
      try {
        while (offset < blob.size) {
          const end = Math.min(blob.size, offset + UPLOAD_CHUNK_BYTES);
          const body = blob.slice(offset, end);
          const headers = { "Content-Type": mimeType, "Content-Range": `bytes ${offset}-${end - 1}/${blob.size}` };
          const response = await request(uploadUrl, { method: "PUT", headers, body }, [308]);
          if (response.ok) { onProgress(1); return response; }
          const acknowledged = uploadedBytes(response);
          if (acknowledged <= offset) throw Object.assign(new Error("Google Drive did not acknowledge the uploaded chunk."), { code: "driveNetwork" });
          offset = acknowledged;
          onProgress(Math.min(1, offset / Math.max(1, blob.size)));
        }
      } catch (error) {
        lastError = error;
        if (!["driveNetwork", "driveRateLimit"].includes(error.code)) throw error;
        try {
          const status = await request(uploadUrl, {
            method: "PUT",
            headers: { "Content-Length": "0", "Content-Range": `bytes */${blob.size}` },
          }, [308]);
          if (status.ok) { onProgress(1); return status; }
          offset = uploadedBytes(status);
          onProgress(Math.min(1, offset / Math.max(1, blob.size)));
        } catch (statusError) {
          lastError = statusError;
        }
      }
    }
    throw Object.assign(new Error(lastError?.message || "The resumable upload did not complete."), { code: lastError?.code || "driveUpload" });
  };

  const listFiles = async (q) => {
    const fields = "nextPageToken,files(id,name,mimeType,modifiedTime,createdTime,size,parents,appProperties)";
    const files = [];
    let pageToken;
    do {
      const query = driveQuery({ q, spaces: "drive", fields, orderBy: "modifiedTime desc", pageSize: "1000", ...(pageToken && { pageToken }) });
      const response = await request(`${DRIVE_API}/files?${query}`);
      const page = await response.json();
      files.push(...(page.files || []));
      pageToken = page.nextPageToken;
    } while (pageToken);
    return files;
  };

  const account = async () => {
    const response = await request(`${DRIVE_API}/about?fields=user(permissionId,displayName,emailAddress,photoLink)`);
    return (await response.json()).user || null;
  };

  const fileMetadata = (file) => ({
    ...file,
    role: file?.appProperties?.[BACKUP_ROLE_PROPERTY] || (file?.name === HISTORY_NAME ? BACKUP_ROLE_CURRENT : BACKUP_ROLE_RECOVERY),
    coverageStartUtc: file?.appProperties?.[COVERAGE_START_PROPERTY] || null,
    coverageEndUtc: file?.appProperties?.[COVERAGE_END_PROPERTY] || null,
    historyVersion: Number(file?.appProperties?.[HISTORY_VERSION_PROPERTY] || 0),
    importCount: Number(file?.appProperties?.[IMPORT_COUNT_PROPERTY] || 0),
  });

  const backupProperties = (role, metadata = {}) => ({
    [HISTORY_APP_PROPERTY]: HISTORY_APP_PROPERTY_VALUE,
    [BACKUP_ROLE_PROPERTY]: role,
    ...(metadata.coverageStartUtc ? { [COVERAGE_START_PROPERTY]: String(metadata.coverageStartUtc) } : {}),
    ...(metadata.coverageEndUtc ? { [COVERAGE_END_PROPERTY]: String(metadata.coverageEndUtc) } : {}),
    ...(metadata.historyVersion ? { [HISTORY_VERSION_PROPERTY]: String(metadata.historyVersion) } : {}),
    ...(Number.isFinite(Number(metadata.importCount)) ? { [IMPORT_COUNT_PROPERTY]: String(Number(metadata.importCount)) } : {}),
  });

  const findFolder = async () => {
    if (settings.folderId) {
      try {
        const response = await request(`${DRIVE_API}/files/${encodeURIComponent(settings.folderId)}?fields=id,name,mimeType,trashed`);
        const folder = await response.json();
        if (!folder.trashed && folder.mimeType === FOLDER_MIME) return folder;
      } catch (error) {
        if (error.code !== "driveFileMissing") throw error;
      }
    }
    const folders = await listFiles(`name='${escapeDriveQuery(FOLDER_NAME)}' and mimeType='${FOLDER_MIME}' and trashed=false`);
    if (!folders.length) return null;
    persist({ folderId: folders[0].id });
    return folders[0];
  };

  const ensureFolder = async () => {
    const existing = await findFolder();
    if (existing) return existing;
    const response = await request(`${DRIVE_API}/files?fields=id,name,mimeType`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: FOLDER_NAME, mimeType: FOLDER_MIME }),
    });
    const folder = await response.json();
    persist({ folderId: folder.id });
    return folder;
  };

  const findOriginalFolder = async () => {
    if (settings.originalFolderId) {
      try {
        const response = await request(`${DRIVE_API}/files/${encodeURIComponent(settings.originalFolderId)}?fields=id,name,mimeType,parents,trashed`);
        const folder = await response.json();
        if (!folder.trashed && folder.mimeType === FOLDER_MIME) return folder;
      } catch (error) {
        if (error.code !== "driveFileMissing") throw error;
        persist({ originalFolderId: null });
      }
    }
    const parent = await ensureFolder();
    let folders = await listFiles(`name='${escapeDriveQuery(ORIGINAL_FOLDER_NAME)}' and mimeType='${FOLDER_MIME}' and '${escapeDriveQuery(parent.id)}' in parents and trashed=false`);
    if (!folders.length) folders = await listFiles(`name='${escapeDriveQuery(LEGACY_ORIGINAL_FOLDER_NAME)}' and mimeType='${FOLDER_MIME}' and '${escapeDriveQuery(parent.id)}' in parents and trashed=false`);
    if (!folders.length) return null;
    persist({ originalFolderId: folders[0].id });
    return folders[0];
  };

  const ensureOriginalFolder = async () => {
    const existing = await findOriginalFolder();
    if (existing) return existing;
    const parent = await ensureFolder();
    const response = await request(`${DRIVE_API}/files?fields=id,name,mimeType,parents`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: ORIGINAL_FOLDER_NAME, mimeType: FOLDER_MIME, parents: [parent.id] }),
    });
    const folder = await response.json();
    persist({ originalFolderId: folder.id });
    return folder;
  };

  const findGpsFolder = async () => {
    if (settings.gpsFolderId) {
      try {
        const response = await request(`${DRIVE_API}/files/${encodeURIComponent(settings.gpsFolderId)}?fields=id,name,mimeType,parents,trashed`);
        const folder = await response.json();
        if (!folder.trashed && folder.mimeType === FOLDER_MIME) return folder;
      } catch (error) {
        if (error.code !== "driveFileMissing") throw error;
        persist({ gpsFolderId: null });
      }
    }
    const parent = await ensureFolder();
    const folders = await listFiles(`name='${escapeDriveQuery(GPS_FOLDER_NAME)}' and mimeType='${FOLDER_MIME}' and '${escapeDriveQuery(parent.id)}' in parents and trashed=false`);
    if (!folders.length) return null;
    persist({ gpsFolderId: folders[0].id });
    return folders[0];
  };

  const ensureGpsFolder = async () => {
    const existing = await findGpsFolder();
    if (existing) return existing;
    const parent = await ensureFolder();
    const response = await request(`${DRIVE_API}/files?fields=id,name,mimeType,parents`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: GPS_FOLDER_NAME, mimeType: FOLDER_MIME, parents: [parent.id] }),
    });
    const folder = await response.json();
    persist({ gpsFolderId: folder.id });
    return folder;
  };

  const rememberBackup = (file, fallbackFolderId = null) => {
    if (!file) return null;
    persist({
      fileId: file.id,
      folderId: file.parents?.[0] || fallbackFolderId || settings.folderId || null,
      modifiedTime: file.modifiedTime || null,
      size: Number(file.size || 0),
      coverageStartUtc: file.appProperties?.[COVERAGE_START_PROPERTY] || file.coverageStartUtc || null,
      coverageEndUtc: file.appProperties?.[COVERAGE_END_PROPERTY] || file.coverageEndUtc || null,
      historyVersion: Number(file.appProperties?.[HISTORY_VERSION_PROPERTY] || file.historyVersion || 0),
    });
    return fileMetadata(file);
  };

  const findBackup = async () => {
    const latest = (await listBackups()).find((file) => file.role === BACKUP_ROLE_CURRENT);
    return rememberBackup(latest);
  };

  const listBackups = async () => {
    const marked = await listFiles(`appProperties has { key='${HISTORY_APP_PROPERTY}' and value='${HISTORY_APP_PROPERTY_VALUE}' } and trashed=false`);
    const named = marked.some((file) => file.name === HISTORY_NAME)
      ? []
      : await listFiles(`name='${escapeDriveQuery(HISTORY_NAME)}' and trashed=false`);
    const unique = new Map([...marked, ...named].map((file) => [file.id, fileMetadata(file)]));
    // Include a just-created file even while Drive search is catching up.
    if (settings.fileId && !unique.has(settings.fileId)) {
      try {
        const response = await request(`${DRIVE_API}/files/${encodeURIComponent(settings.fileId)}?fields=id,name,modifiedTime,createdTime,size,parents,trashed,appProperties`);
        const file = await response.json();
        if (!file.trashed && file.name === HISTORY_NAME) unique.set(file.id, fileMetadata(file));
      } catch (error) {
        if (error.code !== "driveFileMissing") throw error;
      }
    }
    const files = [...unique.values()].sort((a, b) => String(b.modifiedTime || b.createdTime || "").localeCompare(String(a.modifiedTime || a.createdTime || "")) || b.id.localeCompare(a.id));
    const newest = files.find((file) => file.role === BACKUP_ROLE_CURRENT);
    return files.map((file) => file === newest ? file : { ...file, role: BACKUP_ROLE_RECOVERY });
  };

  const originalMetadata = (file) => ({
    ...file,
    digest: file?.appProperties?.[ORIGINAL_DIGEST_PROPERTY] || null,
    coverageStartUtc: file?.appProperties?.[ORIGINAL_COVERAGE_START_PROPERTY] || null,
    coverageEndUtc: file?.appProperties?.[ORIGINAL_COVERAGE_END_PROPERTY] || null,
  });

  const listOriginalExports = async () => {
    const files = await listFiles(`appProperties has { key='${ORIGINAL_ARCHIVE_PROPERTY}' and value='${ORIGINAL_ARCHIVE_PROPERTY_VALUE}' } and trashed=false`);
    return files.map(originalMetadata).sort((a, b) => String(b.createdTime || b.modifiedTime || "").localeCompare(String(a.createdTime || a.modifiedTime || "")));
  };

  const listGpsExports = async () => {
    const files = await listFiles(`appProperties has { key='${GPS_ARCHIVE_PROPERTY}' and value='${GPS_ARCHIVE_PROPERTY_VALUE}' } and trashed=false`);
    return files.map(originalMetadata).sort((a, b) => String(b.createdTime || b.modifiedTime || "").localeCompare(String(a.createdTime || a.modifiedTime || "")));
  };

  const optimiseOriginalExports = async (additionalFiles = []) => {
    const discovered = await listOriginalExports();
    const unique = new Map([...additionalFiles, ...discovered].filter(Boolean).map((file) => [file.id, originalMetadata(file)]));
    const allFiles = [...unique.values()];
    // Overlapping dates are insufficient evidence of an identical original,
    // especially for two cars in one account. Deduplicate by digest on upload.
    const updates = driveRegistryUpdates(additionalFiles);
    return { originals: allFiles, retired: [], registryUpdates: updates };
  };

  const uploadOriginalExport = async (file, { sha256, coverageStartUtc = null, coverageEndUtc = null, onProgress = () => {} } = {}) => {
    if (!settings.archiveOriginals) throw reconnect();
    if (!(file instanceof Blob) || !file.size || !sha256) throw Object.assign(new Error("The original XPENG export is invalid."), { code: "driveOriginalInvalid" });
    const digest = String(sha256).toLowerCase();
    const existing = (await listOriginalExports()).find((candidate) => candidate.digest === digest);
    if (existing) { onProgress(1); return { skipped: true, file: existing, ...(await optimiseOriginalExports([existing])) }; }
    const folder = await ensureOriginalFolder();
    const appProperties = {
      [ORIGINAL_ARCHIVE_PROPERTY]: ORIGINAL_ARCHIVE_PROPERTY_VALUE,
      [ORIGINAL_DIGEST_PROPERTY]: digest,
      ...(coverageStartUtc ? { [ORIGINAL_COVERAGE_START_PROPERTY]: String(coverageStartUtc) } : {}),
      ...(coverageEndUtc ? { [ORIGINAL_COVERAGE_END_PROPERTY]: String(coverageEndUtc) } : {}),
    };
    const mimeType = file.type || "application/zip";
    const metadata = { name: file.name || `xpeng-export-${new Date().toISOString().slice(0, 10)}.zip`, mimeType, parents: [folder.id], appProperties };
    const start = await request(`${DRIVE_UPLOAD_API}/files?uploadType=resumable&fields=id,name,modifiedTime,createdTime,size,parents,appProperties`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": mimeType,
        "X-Upload-Content-Length": String(file.size),
      },
      body: JSON.stringify(metadata),
    });
    const uploadUrl = start.headers.get("Location");
    if (!uploadUrl) throw Object.assign(new Error("Google Drive did not return an upload location."), { code: "driveUpload" });
    const completed = await resumableUpload(uploadUrl, file, mimeType, onProgress);
    const uploaded = originalMetadata({ ...(await completed.json()), appProperties });
    return { skipped: false, file: uploaded, ...(await optimiseOriginalExports([uploaded])) };
  };

  const uploadGpsExport = async (file, { sha256, onProgress = () => {} } = {}) => {
    if (!settings.archiveGps) throw reconnect();
    if (!(file instanceof Blob) || !file.size || !sha256) throw Object.assign(new Error("The original GPS source is invalid."), { code: "driveGpsInvalid" });
    const digest = String(sha256).toLowerCase();
    const existing = (await listGpsExports()).find((candidate) => candidate.digest === digest);
    if (existing) { onProgress(1); return { skipped: true, file: existing, gpsOriginals: await listGpsExports() }; }
    const folder = await ensureGpsFolder();
    const appProperties = { [GPS_ARCHIVE_PROPERTY]: GPS_ARCHIVE_PROPERTY_VALUE, [ORIGINAL_DIGEST_PROPERTY]: digest };
    const lower = String(file.name || "").toLowerCase();
    const mimeType = file.type || (lower.endsWith(".gpx") ? "application/gpx+xml" : lower.endsWith(".csv") ? "text/csv" : "application/zip");
    const metadata = { name: file.name || `gps-source-${new Date().toISOString().slice(0, 10)}.gpx`, mimeType, parents: [folder.id], appProperties };
    const start = await request(`${DRIVE_UPLOAD_API}/files?uploadType=resumable&fields=id,name,modifiedTime,createdTime,size,parents,appProperties`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": mimeType,
        "X-Upload-Content-Length": String(file.size),
      },
      body: JSON.stringify(metadata),
    });
    const uploadUrl = start.headers.get("Location");
    if (!uploadUrl) throw Object.assign(new Error("Google Drive did not return an upload location."), { code: "driveUpload" });
    const completed = await resumableUpload(uploadUrl, file, mimeType, onProgress);
    const uploaded = originalMetadata({ ...(await completed.json()), appProperties });
    const gpsOriginals = [uploaded, ...(await listGpsExports()).filter((candidate) => candidate.id !== uploaded.id)];
    return { skipped: false, file: uploaded, gpsOriginals };
  };

  const downloadOriginalExport = async (fileId) => {
    const response = await request(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?fields=id,name,modifiedTime,createdTime,size,parents,trashed,appProperties`);
    const file = originalMetadata(await response.json());
    const managedOriginal = file.appProperties?.[ORIGINAL_ARCHIVE_PROPERTY] === ORIGINAL_ARCHIVE_PROPERTY_VALUE || file.appProperties?.[GPS_ARCHIVE_PROPERTY] === GPS_ARCHIVE_PROPERTY_VALUE;
    if (file.trashed || !managedOriginal) throw Object.assign(new Error("The original source file was not found."), { code: "driveFileMissing" });
    const content = await request(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?alt=media`);
    return { file, blob: await content.blob() };
  };

  const deleteOriginalExport = async (fileId) => {
    const row = await request(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?fields=id,trashed,appProperties`);
    const file = await row.json();
    if (file.trashed || !(file.appProperties?.[ORIGINAL_ARCHIVE_PROPERTY] === ORIGINAL_ARCHIVE_PROPERTY_VALUE ||
        file.appProperties?.[GPS_ARCHIVE_PROPERTY] === GPS_ARCHIVE_PROPERTY_VALUE)) {
      throw Object.assign(new Error("No matching original"), { code: "driveFileMissing" });
    }
    await request(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?fields=id,trashed`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trashed: true }),
    });
    const [originals, gpsOriginals] = await Promise.all([listOriginalExports(), listGpsExports()]);
    return { originals, gpsOriginals };
  };

  // Append-only. A timeout, partial transfer or concurrent writer can never
  // replace the last good object. Previous versions remain available by ID.
  const uploadHistory = async (blob, historyMetadata = {}, onProgress = () => {}) => {
    if (!once && !settings.autoSync) throw reconnect();
    once = false;
    const folder = await ensureFolder();
    const appProperties = backupProperties(BACKUP_ROLE_CURRENT, historyMetadata);
    const metadata = { name: HISTORY_NAME, mimeType: HISTORY_MIME, parents: [folder.id], appProperties };
    const endpoint = `${DRIVE_UPLOAD_API}/files?uploadType=resumable&fields=id,name,modifiedTime,size,parents`;
    const start = await request(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": HISTORY_MIME,
        "X-Upload-Content-Length": String(blob.size),
      },
      body: JSON.stringify(metadata),
    });
    const uploadUrl = start.headers.get("Location");
    if (!uploadUrl) throw Object.assign(new Error("Google Drive did not return an upload location."), { code: "driveUpload" });
    const completed = await resumableUpload(uploadUrl, blob, HISTORY_MIME, onProgress);
    const file = await completed.json();
    if (!file.id || Number(file.size) !== blob.size) throw Object.assign(new Error("Incomplete backup"), { code: "driveUpload" });
    const enriched = fileMetadata({ ...file, appProperties });
    persist({ fileId: file.id, folderId: folder.id, modifiedTime: file.modifiedTime || new Date().toISOString(), size: Number(file.size || blob.size), coverageStartUtc: enriched.coverageStartUtc, coverageEndUtc: enriched.coverageEndUtc, historyVersion: enriched.historyVersion });
    return { ...settings, file: enriched, backups: await listBackups() };
  };

  const downloadHistory = async (fileId = null) => {
    let file = null;
    if (fileId) {
      const response = await request(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?fields=id,name,modifiedTime,createdTime,size,parents,trashed,appProperties`);
      const candidate = await response.json();
      if (!candidate.trashed) file = fileMetadata(candidate);
    } else file = await findBackup();
    if (!file) throw Object.assign(new Error("No XPENG Analytics backup was found."), { code: "driveNoBackup" });
    const response = await request(`${DRIVE_API}/files/${encodeURIComponent(file.id)}?alt=media`);
    const blob = await response.blob();
    if (Number(file.size) && Number(file.size) !== blob.size) throw Object.assign(new Error("Incomplete download"), { code: "driveDownload" });
    if (!fileId) persist({ fileId: file.id, modifiedTime: file.modifiedTime || settings.modifiedTime, size: Number(file.size || blob.size), coverageStartUtc: file.coverageStartUtc, coverageEndUtc: file.coverageEndUtc, historyVersion: file.historyVersion });
    return { file, blob };
  };

  const refreshBackup = async () => {
    const file = await findBackup();
    const [backups, originals, gpsOriginals] = await Promise.all([listBackups(), listOriginalExports(), listGpsExports()]);
    return { ...settings, exists: Boolean(file), file, user, backups, originals, gpsOriginals };
  };

  return {
    authorise, close,
    isAuthorised: () => Boolean(valid() && user?.permissionId && accessToken && Date.now() < expiresAt - 60_000),
    identity: () => ({ ...user }),
    allowNextBackup: () => { once = true; },
    clearConsent: () => {
      once = false;
      if (settings) Object.assign(settings, { autoSync: false, archiveOriginals: false, archiveGps: false });
    },
    settings: () => ({ ...settings }),
    setAutoSync: (autoSync) => persist({ autoSync: Boolean(autoSync) }),
    setArchiveOriginals: (archiveOriginals) => persist({ archiveOriginals: Boolean(archiveOriginals) }),
    setArchiveGps: (archiveGps) => persist({ archiveGps: Boolean(archiveGps) }),
    refreshBackup,
    listBackups,
    listOriginalExports,
    listGpsExports,
    optimiseOriginalExports,
    uploadOriginalExport,
    uploadGpsExport,
    downloadOriginalExport,
    deleteOriginalExport,
    uploadHistory,
    downloadHistory,
  };
}

export const googleDriveConstants = { DRIVE_SCOPE, FOLDER_NAME, HISTORY_NAME, HISTORY_MIME, HISTORY_APP_PROPERTY, HISTORY_APP_PROPERTY_VALUE, BACKUP_ROLE_PROPERTY, BACKUP_ROLE_CURRENT, BACKUP_ROLE_RECOVERY, COVERAGE_START_PROPERTY, COVERAGE_END_PROPERTY, HISTORY_VERSION_PROPERTY, IMPORT_COUNT_PROPERTY, ORIGINAL_FOLDER_NAME, LEGACY_ORIGINAL_FOLDER_NAME, ORIGINAL_ARCHIVE_PROPERTY, ORIGINAL_ARCHIVE_PROPERTY_VALUE, ORIGINAL_DIGEST_PROPERTY, ORIGINAL_COVERAGE_START_PROPERTY, ORIGINAL_COVERAGE_END_PROPERTY, GPS_FOLDER_NAME, GPS_ARCHIVE_PROPERTY, GPS_ARCHIVE_PROPERTY_VALUE };
export const googleDriveTestHelpers = { escapeDriveQuery, driveQuery, SETTINGS_KEY };
