import { rawCandidates, verifyCandidates } from "./drive-optimisation.js";
import SupportLink from "./SupportLink.jsx";
import { staging, storageKey } from "./environment.js";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { defaultLocale, translator } from "./i18n.js";
import { initialDashboardMode, readPreference, savePreference } from "./dashboard-preferences.js";
import { APP_VERSION } from "./version.js";
import { classifyLocalFiles, createImportPlan } from "./file-selection.js";
import TutorialOverlay from "./TutorialOverlay.jsx";
import { completeTutorialMode, nextTutorialMode, readTutorialState, shouldShowDashboardTutorialForHistory, tutorialStates, writeTutorialState } from "./onboarding.js";
import { driveSessionKey, createGoogleDriveClient, googleDriveConfiguration, readGoogleDriveSettings } from "./google-drive.js";
import { buildDriveBackupMetadata } from "./drive-backup-metadata.js";
import { planHistoryRefresh } from "./drive-history-refresh.js";
import { mergeRawArchiveRegistry } from "./raw-archive-registry.js";
import { PROCESSING_REVISION, CURRENT_HISTORY_VERSION, HISTORY_SIGNATURE_BYTES, MAX_LEGACY_HISTORY_BYTES, identifyHistory } from "./history-version.js";
import { forgetUploadedSessionArchives, rememberSessionArchive, sessionArchivesToUpload } from "./session-archive-cache.js";
import {
  deletePersistentHistory,
  importReminderDays,
  importReminderEnabled,
  latestImportAt,
  readPersistentHistory,
  rememberHistoryEnabled,
  reminderDue,
  requestDurableStorage,
  savePersistentHistory,
  setImportReminderDays,
  setImportReminderEnabled,
  setRememberHistoryEnabled,
  storageEstimate,
  supportsPersistentHistory,
} from "./persistent-history.js";

const Dashboard = React.lazy(() => import("./Dashboard.jsx"));
const BETA_CHANNEL = staging;
const ISSUE_URL = BETA_CHANNEL ? "https://github.com/josepinto1989/xpeng-analytics-staging/issues" : "https://github.com/josepinto1989/xpeng-analytics/issues";

function BetaBanner({ t }) {
  if (!BETA_CHANNEL) return null;
  return <aside className="beta-channel-banner"><strong>Staging · {t("betaChannelTitle")}</strong><span>{t("betaChannelBody")}</span></aside>;
}

const phaseKeys = {
  runtime_load: "phaseRuntimeLoad",
  engine_init: "phaseEngineInit",
  archive_write: "phaseArchiveWrite",
  archive_import: "phaseArchiveImport",
  analytics_rebuild: "phaseAnalyticsRebuild",
  validation: "phaseValidation",
  history_read: "phaseHistoryRead",
  history_export: "phaseHistoryExport",
  history_export_complete: "phaseHistoryExportComplete",
  csv_export: "phaseCsvExport",
  csv_export_complete: "phaseCsvExportComplete",
  persistent_history_save: "phasePersistentHistorySave",
  persistent_history_saved: "phasePersistentHistorySaved",
  drive_backup_save: "phaseDriveBackupSave",
  drive_backup_saved: "phaseDriveBackupSaved",
  drive_backup_open: "phaseDriveBackupOpen",
  drive_original_archive: "phaseDriveOriginalArchive",
  drive_history_refresh: "phaseDriveHistoryRefresh",
  complete: "phaseComplete",
  reset: "phaseReset",
  native_ready: "phaseNativeReady",
  native_scan: "phaseNativeScan",
  native_parse: "phaseNativeParse",
  native_merge: "phaseNativeMerge",
  native_analytics: "phaseNativeAnalytics",
  native_snapshot: "phaseNativeSnapshot",
  history_segment: "phaseHistorySegment",
  gps_parse: "phaseGpsParse",
  gps_match: "phaseGpsMatch",
};

const errorKeys = {
  vehicle_mismatch: "vehicleMismatch",
  invalid_archive: "errorInvalidArchive",
  missing_families: "errorMissingFamilies",
  invalid_data: "errorInvalidData",
  out_of_memory: "errorMemory",
  invalid_history: "errorInvalidHistory",
  history_version: "errorHistoryVersion",
  history_integrity: "errorHistoryIntegrity",
  refresh_save_failed: "persistentHistorySaveError",
  persistent_history_conflict: "historyConflict",
  missing_raw_sources: "driveRefreshCoverageUnavailable",
  missing_raw_sources_samples: "error_missing_raw_sources_samples",
  missing_raw_sources_timestamp: "error_missing_raw_sources_timestamp",
  missing_raw_sources_value: "error_missing_raw_sources_value",
  missing_raw_sources_gps: "error_missing_raw_sources_gps",
  missing_raw_sources_activity: "error_missing_raw_sources_activity",
  engine_error: "errorEngine",
  unknown_error: "errorUnknown",
  cancelled: "errorCancelled",
  invalid_selection: "errorInvalidSelection",
  multiple_histories: "errorMultipleHistories",
  invalid_gpx: "errorInvalidGpx",
  gps_trim_too_large: "errorGpsTrimTooLarge",
  csv_export_too_large: "errorCsvExportTooLarge",
};

function formatNumber(value, locale, options = {}) {
  return new Intl.NumberFormat(locale, options).format(Number(value ?? 0));
}

function formatDateRange(startUtc, endUtc, locale) {
  if (!startUtc || !endUtc) return null;
  const formatter = new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short", year: "numeric" });
  return `${formatter.format(new Date(startUtc))} — ${formatter.format(new Date(endUtc))}`;
}

function createWorker() {
  return new Worker(new URL("./engine/worker.js", import.meta.url), {
    type: "module",
    name: "xpeng-analytics-native-processor",
  });
}

function createLegacyWorker() {
  const base = new URL(import.meta.env.BASE_URL, window.location.href);
  const workerUrl = new URL("import-worker.js", base);
  workerUrl.searchParams.set("v", APP_VERSION);
  return new Worker(workerUrl, {
    type: "module",
    name: "xpeng-analytics-processor",
  });
}

function isMobileDevice() {
  if (typeof navigator.userAgentData?.mobile === "boolean") return navigator.userAgentData.mobile;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "") || window.matchMedia?.("(pointer: coarse) and (max-width: 1024px)")?.matches;
}

function processingProfile() {
  const gib = 1024 ** 3;
  const reported = Number(navigator.deviceMemory || 0);
  const heap = Number(globalThis.performance?.memory?.jsHeapSizeLimit || 0);
  const mobile = isMobileDevice();
  const inferred = heap ? heap * .42 : reported ? reported * gib * .12 : mobile ? 420 * 1024 ** 2 : 1.5 * gib;
  const memoryBudgetBytes = Math.max(mobile ? 300 * 1024 ** 2 : 900 * 1024 ** 2, Math.min(mobile ? 640 * 1024 ** 2 : 2.5 * gib, inferred));
  return { mode: mobile ? "mobile" : "desktop", memoryBudgetBytes };
}

const themeStorageKey = storageKey("xpeng-analytics-theme");
const initialTheme = () => {
  try {
    const stored = globalThis.localStorage?.getItem(themeStorageKey);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // Storage can be unavailable in private or restricted browser contexts.
  }
  return "light";
};
export default function App() {
  const [locale, setLocale] = useState(() => readPreference("locale", ["en", "pt-PT"], defaultLocale()));
  const [startingDashboardMode] = useState(initialDashboardMode);
  const [dashboardMode, setDashboardMode] = useState(startingDashboardMode);
  const [theme, setTheme] = useState(initialTheme);
  const [tutorialStatus, setTutorialStatus] = useState(() => readTutorialState());
  const [tutorialMode, setTutorialMode] = useState(null);
  const [dashboardTutorialEligible, setDashboardTutorialEligible] = useState(null);
  const [engineReady, setEngineReady] = useState(false);
  const [detailTransportFailed, setDetailTransportFailed] = useState(false);
  const [busy, setBusy] = useState(true);
  const [progress, setProgress] = useState({ percent: 2, phase: "runtime_load" });
  const [snapshot, setSnapshot] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [persistence, setPersistence] = useState({
    supported: supportsPersistentHistory(),
    loading: true,
    enabled: false,
    hasSavedHistory: false,
    saving: false,
    savedAtUtc: null,
    lastImportAtUtc: null,
    byteLength: 0,
    importCount: 0,
    durable: false,
    reminderEnabled: false,
    reminderDays: 30,
    reminderDue: false,
    error: null,
  });
  const [drive, setDrive] = useState(() => {
    const settings = readGoogleDriveSettings();
    return {
      configured: googleDriveConfiguration().configured,
      connected: false,
      busy: false,
      autoSync: settings.autoSync,
      archiveOriginals: settings.archiveOriginals,
      archiveGps: settings.archiveGps,
      hasBackup: Boolean(settings.fileId),
      modifiedTime: settings.modifiedTime,
      byteLength: settings.size,
      coverageStartUtc: settings.coverageStartUtc,
      coverageEndUtc: settings.coverageEndUtc,
      historyVersion: settings.historyVersion,
      account: null,
      backups: [],
      originals: [],
      gpsOriginals: [],
      originalArchiveBusy: false,
      originalArchiveError: null,
      error: null,
    };
  });
  const [committingRefresh, setCommittingRefresh] = useState(false);
  const [refreshSuggested, setRefreshSuggested] = useState(false);
  const [refreshRecovery, setRefreshRecovery] = useState(null);
  const [driveRefreshPrompt, setDriveRefreshPrompt] = useState(null);
  const inputRef = useRef(null);
  const workerRef = useRef(null);
  const workerModeRef = useRef("native");
  const stageHistoryWorkerRef = useRef(null);
  const stagedHistoryRef = useRef(null);
  const queueRef = useRef([]);
  const historyFollowupQueueRef = useRef([]);
  const additionalQueueRef = useRef([]);
  const activeFileRef = useRef(null);
  const cancelRequestedRef = useRef(false);
  const dragDepthRef = useRef(0);
  const snapshotRef = useRef(null);
  const persistenceEnabledRef = useRef(false);
  const savedHistoryRef = useRef(null);
  const startupRestoreAttemptedRef = useRef(false);
  const restoringSavedHistoryRef = useRef(false);
  const exportPurposeRef = useRef(null);
  const driveClientRef = useRef(null);
  if (!driveClientRef.current) driveClientRef.current = createGoogleDriveClient();
  const driveConnectedRef = useRef(false);
  const driveAutoSyncRef = useRef(drive.autoSync);
  const driveAfterPersistenceRef = useRef(false);
  const driveArchiveOriginalsRef = useRef(drive.archiveOriginals);
  const driveArchiveGpsRef = useRef(drive.archiveGps);
  const pendingOriginalArchivesRef = useRef([]);
  const restoringDriveRef = useRef(false);
  const driveRefreshQueueRef = useRef(null);
  const processDriveRefreshNextRef = useRef(null);
  const driveExportRef = useRef(null);
  const driveReadRef = useRef(null);
  const driveChoicesReviewed = useRef(false);
  const clearDriveConsent = () => {
    driveClientRef.current.clearConsent();
    driveAutoSyncRef.current = driveArchiveOriginalsRef.current = driveArchiveGpsRef.current = false;
    driveAfterPersistenceRef.current = false;
    driveExportRef.current = null;
    setDrive((current) => ({ ...current, autoSync: false, archiveOriginals: false, archiveGps: false }));
  };
  const suspendDrive = () => {
    driveChoicesReviewed.current = false;
    clearDriveConsent();
    driveConnectedRef.current = false;
    setDriveRefreshPrompt(null);
    setDrive((current) => ({
      ...current, connected: false, account: null, hasBackup: false, modifiedTime: null,
      historyVersion: 0, byteLength: 0, coverageStartUtc: null, coverageEndUtc: null,
      busy: false, backups: [], originals: [], gpsOriginals: [], originalArchiveBusy: false, originalArchiveError: null, error: null,
    }));
  };
  useEffect(() => {
    const changed = (event) => {
      if ((event.key === driveSessionKey || event.key === null) && !driveClientRef.current.isAuthorised() && driveConnectedRef.current) {
        driveClientRef.current.invalidate();
        suspendDrive();
        if (driveReadRef.current && !driveRefreshQueueRef.current?.committing) stagedHistoryRef.current?.cancel();
      }
    };
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);

  const tutorialAutoStartedRef = useRef({ landing: false, dashboard: false });
  const detailRequestsRef = useRef(new Set());
  const t = useMemo(() => translator(locale), [locale]);
  const translatorRef = useRef(t);
  translatorRef.current = t;
  const tutorialSteps = useMemo(() => tutorialMode === "dashboard" && dashboardMode === "simple" ? [
    { target: [".dashboard-topbar"], title: t("v3Overview"), body: t("v3GuideModes") },
    { target: [".period-bar"], title: t("tutorialFiltersTitle"), body: t("tutorialFiltersBody") },
    { target: [".simple-nav-mobile", ".dashboard-sidebar nav"], title: t("tutorialNavigationTitle"), body: t("v3GuidePages") },
    { target: [".settings-trigger"], title: t("tutorialSettingsTitle"), body: t("tutorialSettingsBody") },
  ] : tutorialMode === "dashboard" ? [
    { target: [".dashboard-topbar"], title: t("tutorialDashboardTitle"), body: t("tutorialDashboardBody") },
    { target: [".period-bar", ".mobile-nav"], title: t("tutorialFiltersTitle"), body: t("tutorialFiltersBody") },
    { target: ["[data-tutorial='driving']", ".mobile-nav"], title: t("tutorialNavigationTitle"), body: t("tutorialNavigationBody") },
    { target: ["[data-tutorial='energy']", ".mobile-nav"], title: t("tutorialVehicleTitle"), body: t("productGuideEnergy") },
    { target: ["[data-tutorial='tools']", ".mobile-nav"], title: t("tutorialToolsTitle"), body: t("productGuideTools") },
    { target: ["[data-tutorial='data']"], title: t("tutorialDataTitle"), body: t("tutorialDataBody") },
    { target: [".settings-trigger"], title: t("tutorialSettingsTitle"), body: t("tutorialSettingsBody") },
  ] : [
    { target: [".hero-copy"], title: t("tutorialWelcomeTitle"), body: t("tutorialWelcomeBody") },
    { target: [".data-source-card"], title: t("tutorialGetDataTitle"), body: t("tutorialGetDataBody") },
    { target: [".landing-drop-zone"], title: t("tutorialImportTitle"), body: t("tutorialImportBody") },
    { target: [".start-options"], title: t("tutorialContinueTitle"), body: t("tutorialContinueBody") },
    { target: [".gpx-next-step"], title: t("tutorialPortableTitle"), body: t("tutorialPortableBody") },
  ], [dashboardMode, tutorialMode, t]);

  useEffect(() => {
    if (busy || persistence.loading || tutorialMode) return;
    const mode = nextTutorialMode(tutorialStatus, Boolean(snapshot), dashboardTutorialEligible === true);
    if (!mode || tutorialAutoStartedRef.current[mode]) return;
    tutorialAutoStartedRef.current[mode] = true;
    const timer = setTimeout(() => setTutorialMode(mode), 350);
    return () => clearTimeout(timer);
  }, [busy, dashboardTutorialEligible, persistence.loading, snapshot, tutorialMode, tutorialStatus]);

  const skipTutorial = () => {
    const next = writeTutorialState(tutorialStates.DISMISSED);
    setTutorialStatus(next);
    setTutorialMode(null);
  };
  const finishTutorial = () => {
    const next = writeTutorialState(completeTutorialMode(tutorialMode));
    setTutorialStatus(next);
    setTutorialMode(null);
  };
  const startTutorial = () => setTutorialMode(snapshot ? "dashboard" : "landing");

  useEffect(() => {
    document.documentElement.lang = locale;
    savePreference("locale", locale);
  }, [locale]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      globalThis.localStorage?.setItem(themeStorageKey, theme);
    } catch {
      // The selected theme still applies to the current session.
    }
  }, [theme]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const supported = supportsPersistentHistory();
      const enabled = supported && rememberHistoryEnabled();
      const reminderEnabled = importReminderEnabled();
      const reminderDays = importReminderDays();
      let record = null;
      let estimate = { usage: null, quota: null };
      let persistenceError = null;
      try {
        [record, estimate] = await Promise.all([
          enabled ? readPersistentHistory() : Promise.resolve(null),
          storageEstimate(),
        ]);
      } catch (loadError) {
        console.error("Could not read the saved local history:", loadError);
        persistenceError = "persistentHistoryLoadError";
      }
      if (!active) return;
      persistenceEnabledRef.current = enabled;
      savedHistoryRef.current = record;
      setPersistence({
        supported,
        loading: false,
        enabled,
        hasSavedHistory: Boolean(record?.blob),
        saving: false,
        savedAtUtc: record?.savedAtUtc || null,
        lastImportAtUtc: record?.lastImportAtUtc || null,
        byteLength: Number(record?.byteLength || record?.blob?.size || 0),
        importCount: Number(record?.importCount || 0),
        durable: false,
        reminderEnabled,
        reminderDays,
        reminderDue: reminderDue(record?.lastImportAtUtc, reminderEnabled, reminderDays),
        usage: estimate.usage,
        quota: estimate.quota,
        error: persistenceError,
      });
    };
    load();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const onMessage = (event) => {
      const message = event.data ?? {};
      if (driveRefreshQueueRef.current && message.requestId && message.type === "error") {
        detailRequestsRef.current.delete(message.requestId);
        return;
      }
      if (message.type === "confirm_vehicle") {
        const accepted = window.confirm(translatorRef.current("confirmSameVehicle").replace("{file}", message.filename));
        (stagedHistoryRef.current?.worker || workerRef.current).postMessage({ type: "vehicle_decision", accepted });
        return;
      }
      if (message.type === "progress") {
        if (driveRefreshQueueRef.current && !driveRefreshQueueRef.current.recovery) return;
        const exportingForDrive = exportPurposeRef.current === "drive" && ["history_export", "history_export_complete"].includes(message.phase);
        setProgress(exportingForDrive
          ? { percent: 5 + Math.min(100, message.percent ?? 0) * .62, phase: "drive_backup_save", detail: message.detail || "" }
          : { percent: message.percent ?? 0, phase: message.phase, detail: message.detail || "" });
      } else if (message.type === "ready") {
        setEngineReady(true);
        setBusy(false);
        setProgress({ percent: 0, phase: null });
      } else if (message.type === "imported") {
        const importedFile = activeFileRef.current;
        if (importedFile?.name?.toLowerCase().endsWith(".zip")) {
          pendingOriginalArchivesRef.current = rememberSessionArchive(pendingOriginalArchivesRef.current, { kind: "xpeng", file: importedFile, sha256: message.result?.archiveSha256, coverageStartUtc: message.result?.sourceStartUtc, coverageEndUtc: message.result?.sourceEndUtc });
        }
        setDashboardTutorialEligible(true);
        snapshotRef.current = message.snapshot;
        setSnapshot(message.snapshot);
        setHistory((current) => [{
          name: activeFileRef.current?.name ?? "—",
          status: message.result.skipped ? "alreadyImported" : "added",
          rows: message.result.totalRows ?? 0,
          sourceStartUtc: message.result?.sourceStartUtc || null,
          sourceEndUtc: message.result?.sourceEndUtc || null,
        }, ...current]);
        requestAnimationFrame(() => setTimeout(processNext, 0));
      } else if (message.type === "history_imported") {
        driveChoicesReviewed.current = false;
        clearDriveConsent();
        pendingOriginalArchivesRef.current = [];
        driveReadRef.current = null;
        setRefreshSuggested(message.engine === "native" && message.metadata?.processingRevision !== PROCESSING_REVISION);
        setRefreshRecovery(null);
        const sourceHistoryVersion = Number(message.metadata?.sourceVersion ?? message.metadata?.version ?? 0);
        setDashboardTutorialEligible(shouldShowDashboardTutorialForHistory(sourceHistoryVersion));
        snapshotRef.current = message.snapshot;
        setSnapshot(message.snapshot);
        setHistory([{ name: activeFileRef.current?.name ?? "—", status: "historyLoaded", rows: message.snapshot?.overview?.tripCount ?? 0 }]);
        activeFileRef.current = null;
        const followupArchives = historyFollowupQueueRef.current;
        historyFollowupQueueRef.current = [];
        const restoredSavedHistory = restoringSavedHistoryRef.current;
        const restoredDriveHistory = restoringDriveRef.current;
        restoringSavedHistoryRef.current = false;
        restoringDriveRef.current = false;
        if (followupArchives.length) {
          queueRef.current = followupArchives;
          processNext();
        } else if (persistenceEnabledRef.current && (!restoredSavedHistory || message.metadata?.indicesUpdated)) {
          driveAfterPersistenceRef.current = driveConnectedRef.current && driveAutoSyncRef.current && !restoredDriveHistory;
          queuePersistentSave();
        } else if (driveConnectedRef.current && driveAutoSyncRef.current && !restoredDriveHistory) {
          queueDriveSave(true);
        } else {
          setBusy(false);
          setProgress({ percent: 100, phase: "complete" });
        }
      } else if (message.type === "history_refresh_ready" || message.type === "history_refresh_source_imported") {
        processDriveRefreshNextRef.current?.();
      } else if (message.type === "history_refreshed") {
        driveChoicesReviewed.current = false;
        setRefreshRecovery(driveRefreshQueueRef.current.recovery);
        setRefreshSuggested(false);
        driveRefreshQueueRef.current = null;
        driveReadRef.current = null;
        pendingOriginalArchivesRef.current = [];
        clearDriveConsent();
        setDashboardTutorialEligible(false);
        snapshotRef.current = message.snapshot;
        setSnapshot(message.snapshot);
        setHistory([{ name: activeFileRef.current?.name ?? "Google Drive", status: "historyRefreshed", rows: message.snapshot?.overview?.tripCount ?? 0 }]);
        activeFileRef.current = null;
        setDrive((current) => ({ ...current, historyVersion: Number(message.metadata?.version || CURRENT_HISTORY_VERSION), busy: false, error: null }));
        setBusy(false);
        setProgress({ percent: 100, phase: "complete" });
      } else if (message.type === "additional_imported") {
        const importedFile = activeFileRef.current;
        if (message.kind !== "gps" && importedFile?.name?.toLowerCase().endsWith(".zip")) pendingOriginalArchivesRef.current = rememberSessionArchive(pendingOriginalArchivesRef.current, { kind: "xpeng", file: importedFile, sha256: message.result?.archiveSha256, coverageStartUtc: message.result?.sourceStartUtc, coverageEndUtc: message.result?.sourceEndUtc });
        if (message.kind === "gps" && /\.(gpx|csv|zip)$/i.test(importedFile?.name || "")) pendingOriginalArchivesRef.current = rememberSessionArchive(pendingOriginalArchivesRef.current, { kind: "gps", file: importedFile, sha256: message.result?.sourceSha256 });
        snapshotRef.current = message.snapshot;
        setSnapshot(message.snapshot);
        setHistory((current) => [{
          name: activeFileRef.current?.name ?? "—",
          status: message.kind === "gps" ? "gpsAdded" : message.result.skipped ? "alreadyImported" : "added",
          rows: message.kind === "gps" ? message.result.pointCount ?? 0 : message.result.totalRows ?? 0,
          sourceStartUtc: message.kind === "gps" ? null : message.result?.sourceStartUtc || null,
          sourceEndUtc: message.kind === "gps" ? null : message.result?.sourceEndUtc || null,
        }, ...current]);
        requestAnimationFrame(() => setTimeout(processAdditionalNext, 0));
      } else if (message.type === "custom_charts_updated") {
        const updated = { ...snapshotRef.current, customCharts: message.charts || [] };
        snapshotRef.current = updated;
        setSnapshot(updated);
        if (persistenceEnabledRef.current) {
          driveAfterPersistenceRef.current = driveConnectedRef.current && driveAutoSyncRef.current;
          queuePersistentSave();
        } else if (driveConnectedRef.current && driveAutoSyncRef.current) queueDriveSave(true);
      } else if (message.type === "journey_groups_updated") {
        const updated = message.snapshot || { ...snapshotRef.current, journeyGroups: message.groups || [] };
        snapshotRef.current = updated;
        setSnapshot(updated);
        if (persistenceEnabledRef.current) {
          driveAfterPersistenceRef.current = driveConnectedRef.current && driveAutoSyncRef.current;
          queuePersistentSave();
        } else if (driveConnectedRef.current && driveAutoSyncRef.current) queueDriveSave(true);
      } else if (message.type === "ownership_updated") {
        const updated = { ...snapshotRef.current, ownership: message.ownership };
        snapshotRef.current = updated;
        setSnapshot(updated);
        if (message.deferSave) return;
        if (persistenceEnabledRef.current) {
          driveAfterPersistenceRef.current = driveConnectedRef.current && driveAutoSyncRef.current;
          queuePersistentSave();
        } else if (driveConnectedRef.current && driveAutoSyncRef.current) queueDriveSave(true);
      } else if (message.type === "raw_archives_updated") {
        const updated = { ...snapshotRef.current, rawArchives: message.rawArchives || [] };
        snapshotRef.current = updated;
        setSnapshot(updated);
      } else if (message.type === "details_loaded") {
        detailRequestsRef.current.delete(message.requestId);
        const details = message.details || {}, current = snapshotRef.current;
        if (!current) return;
        if (details.batteryExposure) {
          const { month, rows, failed } = details.batteryExposure;
          if (!current.quality?.pendingExposureMonths?.includes(month)) return;
          const byDate = new Map((rows || []).map((row) => [row.date, row]));
          const updated = { ...current, battery: { ...current.battery, daily: current.battery.daily.map((row) => ({ ...row, ...byDate.get(row.date) })) },
            quality: { ...current.quality, pendingExposureMonths: current.quality.pendingExposureMonths.filter((key) => key !== month),
              failedExposureMonths: [...(current.quality.failedExposureMonths || []), ...(failed ? [month] : [])] } };
          snapshotRef.current = updated;
          setSnapshot(updated);
          return;
        }
        if (details.consumption) {
          const { month, rows, failed } = details.consumption;
          const driving = current.driving;
          if (!driving?.pendingConsumptionMonths?.includes(month)) return;
          const updated = { ...current, driving: { ...driving,
            pendingConsumptionMonths: driving.pendingConsumptionMonths.filter((key) => key !== month),
            recoveredConsumption: { ...driving.recoveredConsumption, [month]: failed ? null : rows },
          } };
          snapshotRef.current = updated;
          setSnapshot(updated);
          return;
        }
        const replace = (existing, incoming, key) => {
          if (!incoming?.length) return existing;
          const updates = new Map(incoming.map((row) => [row[key], row]));
          return (existing || []).map((row) => updates.has(row[key]) ? { ...row, ...updates.get(row[key]) } : row);
        };
        const updated = {
          ...current,
          trips: replace(current.trips, details.trips, "tripId"),
          journeys: replace(current.journeys, details.journeys, "journeyId"),
          charges: replace(replace(current.charges, details.charges, "chargeId"), details.chargeCurves, "chargeId"),
        };
        snapshotRef.current = updated;
        setSnapshot(updated);
      } else if (message.type === "history_exported") {
        const blob = new Blob([message.payload], { type: "application/octet-stream" });
        const purpose = message.purpose || exportPurposeRef.current || "download";
        exportPurposeRef.current = null;
        if (purpose === "refresh_recovery") {
          const queue = driveRefreshQueueRef.current;
          if (!queue) { setBusy(false); return; }
          if (!driveReadRef.current || driveReadRef.current !== driveClientRef.current.context()) {
            driveRefreshQueueRef.current = null;
            driveReadRef.current = null;
            suspendDrive();
            setBusy(false);
            return;
          }
          // Re-open this exact export in the candidate worker before downloading
          // anything. The current worker stays alive until validation and commit.
          queue.recovery = blob;
          stageHistoryWorkerRef.current("native", { type: "refresh_history_begin", history: blob, reduced: queue.reduced });
          return;
        }
        if (purpose === "persist") {
          const currentSnapshot = snapshotRef.current;
          const metadata = {
            lastImportAtUtc: latestImportAt(currentSnapshot),
            importCount: currentSnapshot?.imports?.length || 0,
            historyVersion: message.metadata?.version || 0,
          };
          setPersistence((current) => ({ ...current, saving: true, error: null }));
          savePersistentHistory(blob, metadata, savedHistoryRef.current).then(async (record) => {
            const estimate = await storageEstimate();
            savedHistoryRef.current = record;
            setPersistence((current) => ({
              ...current,
              saving: false,
              enabled: true,
              hasSavedHistory: true,
              savedAtUtc: record.savedAtUtc,
              lastImportAtUtc: record.lastImportAtUtc,
              byteLength: record.byteLength,
              importCount: record.importCount,
              reminderDue: reminderDue(record.lastImportAtUtc, current.reminderEnabled, current.reminderDays),
              usage: estimate.usage,
              quota: estimate.quota,
              error: null,
            }));
            if (driveAfterPersistenceRef.current) {
              driveAfterPersistenceRef.current = false;
              queueDriveSave(true);
            } else {
              setBusy(false);
              setProgress({ percent: 100, phase: "persistent_history_saved" });
            }
          }).catch((saveError) => {
            console.error("Could not save the local history:", saveError);
            if (saveError.message === "persistent_history_conflict") setError("persistent_history_conflict");
            driveAfterPersistenceRef.current = false;
            setPersistence((current) => ({ ...current, saving: false, error: saveError.message === "persistent_history_conflict" ? "historyConflict" : "persistentHistorySaveError" }));
            setBusy(false);
            setProgress({ percent: 100, phase: "complete" });
          });
          return;
        }
        if (purpose === "drive") {
          if (!driveExportRef.current || driveExportRef.current !== driveClientRef.current.context()) {
            suspendDrive();
            setBusy(false);
            return;
          }
          driveExportRef.current = null;
          const backupMetadata = buildDriveBackupMetadata(snapshotRef.current, message.metadata?.version || 0);
          setDrive((current) => ({ ...current, busy: true, error: null }));
          driveClientRef.current.uploadHistory(blob, backupMetadata, (value) => setProgress({ percent: 68 + Math.round(value * 31), phase: "drive_backup_save", detail: "" })).then((result) => {
            driveConnectedRef.current = true;
            setDrive((current) => ({
              ...current,
              connected: true,
              busy: false,
              hasBackup: true,
              modifiedTime: result.modifiedTime || result.file?.modifiedTime || new Date().toISOString(),
              byteLength: Number(result.size || result.file?.size || blob.size),
              coverageStartUtc: result.file?.coverageStartUtc || backupMetadata.coverageStartUtc,
              coverageEndUtc: result.file?.coverageEndUtc || backupMetadata.coverageEndUtc,
              historyVersion: Number(result.file?.historyVersion || backupMetadata.historyVersion || 0),
              backups: result.backups || current.backups,
              error: result.retentionPending ? "driveRetentionPending" : null,
            }));
            setBusy(false);
            setProgress({ percent: 100, phase: "drive_backup_saved" });
          }).catch((driveError) => {
            console.error("Could not save the Google Drive backup:", driveError);
            clearDriveConsent();
            if (["driveReconnect", "driveAuthorisation"].includes(driveError.code)) driveConnectedRef.current = false;
            setDrive((current) => ({ ...current, connected: driveConnectedRef.current, busy: false, privacyDetail: driveError.detail, error: driveError.code || "driveUpload" }));
            setBusy(false);
            setProgress({ percent: 100, phase: "complete" });
          });
          return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = message.filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setBusy(false);
        setProgress({ percent: 100, phase: "history_export_complete" });
      } else if (message.type === "consolidated_csv_exported") {
        const blob = message.payload instanceof Blob ? message.payload : new Blob([message.payload], { type: "application/zip" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = message.filename || "xpeng-consolidated-csv.zip";
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setBusy(false);
        setProgress({ percent: 100, phase: "csv_export_complete" });
      } else if (message.type === "reset_complete") {
        clearDriveConsent();
        additionalQueueRef.current = [];
        pendingOriginalArchivesRef.current = [];
        driveAfterPersistenceRef.current = false;
        setDashboardTutorialEligible(null);
        snapshotRef.current = null;
        setRefreshSuggested(false);
        setRefreshRecovery(null);
        setSnapshot(null);
        setHistory([]);
        setBusy(false);
        setProgress({ percent: 100, phase: "reset" });
      } else if (message.type === "error") {
        if (message.requestId) detailRequestsRef.current.delete(message.requestId);
        else {
          detailRequestsRef.current.clear();
          restoringSavedHistoryRef.current = false;
          restoringDriveRef.current = false;
          driveReadRef.current = null;
        }
        if (!message.requestId) driveRefreshQueueRef.current = null;
        exportPurposeRef.current = null;
        driveAfterPersistenceRef.current = false;
        setDrive((current) => ({ ...current, busy: false, originalArchiveBusy: false }));
        if (message.code === "cancelled") {
          queueRef.current = [];
          historyFollowupQueueRef.current = [];
          additionalQueueRef.current = [];
          activeFileRef.current = null;
          setError(null);
          setBusy(false);
          setProgress({ percent: 0, phase: null });
          return;
        }
        if (message.detail) console.error("XPENG Analytics processor error:", message.detail);
        setError(message.code ?? "unknown_error");
        const failedName = activeFileRef.current?.name;
        if (failedName) {
          setHistory((current) => [{ name: failedName, status: "failed", rows: 0 }, ...current]);
        }
        queueRef.current = [];
        historyFollowupQueueRef.current = [];
        additionalQueueRef.current = [];
        activeFileRef.current = null;
        setBusy(false);
      }
    };
    const onError = () => {
      detailRequestsRef.current.clear();
      setDetailTransportFailed(true);
      driveRefreshQueueRef.current = null;
      exportPurposeRef.current = null;
      driveAfterPersistenceRef.current = false;
      setDrive((current) => ({ ...current, busy: false, originalArchiveBusy: false }));
      setError("engine_error");
      setBusy(false);
    };
    const attach = (worker, mode) => {
      workerRef.current?.terminate();
      workerRef.current = worker;
      workerModeRef.current = mode;
      worker.addEventListener("message", onMessage);
      worker.addEventListener("error", onError);
      detailRequestsRef.current.clear();
      setDetailTransportFailed(false);
    };
    stageHistoryWorkerRef.current = (mode, pending) => {
      const session = driveReadRef.current;
      const worker = mode === "legacy" ? createLegacyWorker() : createWorker();
      const stop = () => {
        worker.removeEventListener("message", onCandidateMessage);
        worker.removeEventListener("error", onCandidateError);
        stagedHistoryRef.current = null;
      };
      const fail = (code, detail) => {
        stop();
        driveReadRef.current = null;
        worker.terminate();
        onMessage({ data: { type: "error", code, detail } });
      };
      const onCandidateError = () => fail("engine_error");
      const onCandidateMessage = async (event) => {
        const { type, code, detail } = event.data || {};
        if (session && driveClientRef.current.context() !== session) return fail("cancelled");
        if (type === "ready") {
          try {
            worker.postMessage(pending, pending.archive ? [pending.archive] : []);
          } catch {
            fail("engine_error");
          }
        } else if (type === "history_refresh_ready" || type === "history_refresh_source_imported") {
          onMessage(event);
        } else if (type === "history_imported" || type === "history_refreshed") {
          if (type === "history_refreshed" && persistenceEnabledRef.current) {
            const queue = driveRefreshQueueRef.current;
            const candidate = event.data.snapshot;
            const valid = () => queue && queue === driveRefreshQueueRef.current &&
              stagedHistoryRef.current?.worker === worker && session === driveClientRef.current.context();
            if (!valid()) return fail("cancelled");
            // End cancellation at the atomic hand-off, never between the
            // IndexedDB commit and activating the verified worker.
            setCommittingRefresh(true);
            queue.committing = true;
            try {
              const record = await savePersistentHistory(event.data.payload, {
                lastImportAtUtc: latestImportAt(candidate), importCount: candidate.imports.length,
                historyVersion: event.data.metadata.version,
              }, savedHistoryRef.current, valid);
              savedHistoryRef.current = record;
              if (stagedHistoryRef.current?.worker !== worker) return;
              setPersistence(current => ({ ...current, hasSavedHistory: true, savedAtUtc: record.savedAtUtc,
                lastImportAtUtc: record.lastImportAtUtc, byteLength: record.byteLength, importCount: record.importCount, error: null }));
            } catch (error) {
              if (stagedHistoryRef.current?.worker !== worker) return;
              return fail(error.message === "persistent_history_conflict" ? error.message : "refresh_save_failed");
            } finally {
              setCommittingRefresh(false);
            }
          }
          stop();
          attach(worker, mode);
          onMessage(event);
        } else if (type === "error") {
          fail(code, detail);
        } else if (type === "progress" || type === "confirm_vehicle") {
          onMessage(event);
        }
      };
      stagedHistoryRef.current = { worker, cancel: () => fail("cancelled") };
      worker.addEventListener("message", onCandidateMessage);
      worker.addEventListener("error", onCandidateError);
      try {
        worker.postMessage({ type: "initialise" });
      } catch {
        fail("engine_error");
      }
    };
    const worker = createWorker();
    attach(worker, "native");
    setEngineReady(false);
    worker.postMessage({ type: "initialise" });
    return () => {
      stagedHistoryRef.current?.worker.terminate();
      stagedHistoryRef.current = null;
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  const queuePersistentSave = () => {
    if (!persistenceEnabledRef.current || !snapshotRef.current || !workerRef.current) {
      setBusy(false);
      setProgress({ percent: 100, phase: "complete" });
      return;
    }
    exportPurposeRef.current = "persist";
    setBusy(true);
    setError(null);
    setPersistence((current) => ({ ...current, saving: true, error: null }));
    setProgress({ percent: 5, phase: "persistent_history_save" });
    workerRef.current.postMessage({ type: "export_history", purpose: "persist" });
  };

  const queueDriveSave = (automatic = false) => {
    if (!snapshotRef.current || !workerRef.current || !driveClientRef.current.isAuthorised()) {
      if (automatic) setDrive((current) => ({ ...current, connected: false, error: "driveReconnect" }));
      setBusy(false);
      setProgress({ percent: 100, phase: "complete" });
      return;
    }
    driveExportRef.current = driveClientRef.current.context();
    exportPurposeRef.current = "drive";
    setBusy(true);
    setError(null);
    setDrive((current) => ({ ...current, busy: true, error: null }));
    setProgress({ percent: 5, phase: "drive_backup_save" });
    workerRef.current.postMessage({ type: "export_history", purpose: "drive" });
  };

  const completeDataChange = async () => {
    const archiveSession = driveClientRef.current.context();
    const originals = sessionArchivesToUpload(pendingOriginalArchivesRef.current, { archiveOriginals: driveArchiveOriginalsRef.current, archiveGps: driveArchiveGpsRef.current });
    const uploadedOriginals = [];
    if (originals.length && driveConnectedRef.current) {
      setBusy(true);
      if (!driveClientRef.current.isAuthorised()) {
        setDrive((current) => ({ ...current, connected: false, originalArchiveBusy: false, error: "driveReconnect" }));
        driveConnectedRef.current = false;
      } else {
        setDrive((current) => ({ ...current, originalArchiveBusy: true, originalArchiveError: null }));
        setProgress({ percent: 5, phase: "drive_original_archive" });
        try {
          let archived = null, archivedGps = null;
          const registryUpdates = [];
          for (let index = 0; index < originals.length; index++) {
            if (!archiveSession || driveClientRef.current.context() !== archiveSession) {
              throw Object.assign(new Error("Session changed"), { code: "driveReconnect" });
            }
            const original = originals[index];
            const onProgress = (value) => setProgress({ percent: 5 + Math.round((index + value) / originals.length * 90), phase: "drive_original_archive", detail: `${index + 1}/${originals.length} · ${original.file?.name || ""}` });
            if (original.kind === "gps") archivedGps = await driveClientRef.current.uploadGpsExport(original.file, { ...original, onProgress });
            else {
              archived = await driveClientRef.current.uploadOriginalExport(original.file, { ...original, onProgress });
              registryUpdates.push(...(archived.registryUpdates || []));
            }
            uploadedOriginals.push(original);
          }
          if (registryUpdates.length) {
            const rawArchives = mergeRawArchiveRegistry(snapshotRef.current?.rawArchives, registryUpdates);
            snapshotRef.current = { ...snapshotRef.current, rawArchives };
            setSnapshot(snapshotRef.current);
            workerRef.current.postMessage({ type: "set_raw_archives", updates: registryUpdates });
          }
          setDrive((current) => ({ ...current, originals: archived?.originals || current.originals, gpsOriginals: archivedGps?.gpsOriginals || current.gpsOriginals, originalArchiveBusy: false, originalArchiveError: null }));
          if (archived?.originals && driveClientRef.current.context() === archiveSession) await optimiseRaw(archived.originals, true);
        } catch (archiveError) {
          console.error("Could not archive the original XPENG export:", archiveError);
          clearDriveConsent();
          if (["driveReconnect", "driveAuthorisation"].includes(archiveError.code)) {
            driveConnectedRef.current = false;
            setDrive((current) => ({ ...current, connected: false, originalArchiveBusy: false, error: archiveError.code }));
          } else setDrive((current) => ({ ...current, originalArchiveBusy: false, archiveDetail: archiveError.detail, originalArchiveError: archiveError.code || "driveOriginalUpload" }));
        }
      }
    }
    if (uploadedOriginals.length) pendingOriginalArchivesRef.current = forgetUploadedSessionArchives(pendingOriginalArchivesRef.current, uploadedOriginals);
    const autoDrive = driveConnectedRef.current && driveAutoSyncRef.current;
    if (persistenceEnabledRef.current && snapshotRef.current) {
      driveAfterPersistenceRef.current = autoDrive;
      queuePersistentSave();
    } else if (autoDrive) queueDriveSave(true);
    else {
      setBusy(false);
      setProgress({ percent: 100, phase: "complete" });
    }
  };

  const processNext = () => {
    const next = queueRef.current.shift();
    if (!next) {
      activeFileRef.current = null;
      completeDataChange();
      return;
    }
    activeFileRef.current = next;
    cancelRequestedRef.current = false;
    setBusy(true);
    setError(null);
    setProgress({ percent: 8, phase: "archive_write" });
    if (workerModeRef.current === "native") {
      if (cancelRequestedRef.current) {
        activeFileRef.current = null;
        setBusy(false);
        setProgress({ percent: 0, phase: null });
        return;
      }
      workerRef.current.postMessage({ type: "import", filename: next.name, file: next, processingProfile: processingProfile() });
      return;
    }
    next.arrayBuffer().then((archive) => {
      if (cancelRequestedRef.current) {
        activeFileRef.current = null;
        setBusy(false);
        setProgress({ percent: 0, phase: null });
        return;
      }
      workerRef.current.postMessage({ type: "import", filename: next.name, archive, memoryBudgetBytes: processingProfile().memoryBudgetBytes }, [archive]);
    }).catch(() => {
      setError("invalid_archive");
      setBusy(false);
    });
  };

  const processAdditionalNext = () => {
    const next = additionalQueueRef.current.shift();
    if (!next) {
      activeFileRef.current = null;
      completeDataChange();
      return;
    }
    activeFileRef.current = next.file;
    cancelRequestedRef.current = false;
    setBusy(true);
    setError(null);
    setProgress({ percent: 4, phase: "native_scan", detail: next.file.name });
    workerRef.current.postMessage({ type: "import_additional", filename: next.file.name, file: next.file, options: next.options || {}, processingProfile: processingProfile() });
  };

  const chooseFiles = (files) => {
    const selected = [...files].filter((file) => file.name.toLowerCase().endsWith(".zip"));
    if (!selected.length || busy || !engineReady) return;
    queueRef.current = selected;
    processNext();
    if (inputRef.current) inputRef.current.value = "";
  };

  const chooseAdditionalFiles = (files, options = {}) => {
    const selected = [...(files || [])].filter((file) => /\.(gpx|csv|zip)$/i.test(file.name));
    if (!selected.length || busy || !engineReady || workerModeRef.current !== "native") return;
    additionalQueueRef.current = selected.map((file) => ({ file, options }));
    processAdditionalNext();
  };

  const importHistoryFile = (selected, followupArchives = [], options = {}) => {
    if (!selected || busy || !engineReady) return;
    if (snapshotRef.current && !options.skipConfirm && !window.confirm(t("replaceWithHistoryConfirm"))) return;
    if (!restoringDriveRef.current) driveReadRef.current = null;
    historyFollowupQueueRef.current = followupArchives;
    activeFileRef.current = selected;
    cancelRequestedRef.current = false;
    setBusy(true);
    setError(null);
    setProgress({ percent: 5, phase: "history_read" });
    const fail = (code) => {
      activeFileRef.current = null;
      historyFollowupQueueRef.current = [];
      restoringSavedHistoryRef.current = false;
      restoringDriveRef.current = false;
      setError(code);
      setBusy(false);
    };
    selected.slice(0, HISTORY_SIGNATURE_BYTES).arrayBuffer().then(async (header) => {
      if (cancelRequestedRef.current) {
        fail(null);
        setProgress({ percent: 0, phase: null });
        return;
      }
      const { mode, error } = identifyHistory(new Uint8Array(header));
      if (error) {
        fail(error);
        return;
      }
      if (mode === "native") {
        const message = { type: "import_history", filename: selected.name, file: selected };
        if (workerModeRef.current === mode && !restoringDriveRef.current) workerRef.current.postMessage(message);
        else stageHistoryWorkerRef.current(mode, message);
        return;
      }
      if (selected.size > MAX_LEGACY_HISTORY_BYTES) {
        fail("invalid_history");
        return;
      }
      const archive = await selected.arrayBuffer();
      if (cancelRequestedRef.current) {
        fail(null);
        setProgress({ percent: 0, phase: null });
        return;
      }
      stageHistoryWorkerRef.current(mode, { type: "import_history", filename: selected.name, archive });
    }).catch(() => fail("invalid_history"));
  };

  const restoreSavedHistory = () => {
    const record = savedHistoryRef.current;
    if (!record?.blob || busy || !engineReady) return;
    restoringSavedHistoryRef.current = true;
    const file = new File([record.blob], "xpeng-analytics-saved-history.xpeng", { type: "application/octet-stream" });
    importHistoryFile(file, [], { skipConfirm: true });
  };

  useEffect(() => {
    if (persistence.loading || !persistence.enabled || !persistence.hasSavedHistory || !engineReady || busy || snapshotRef.current || startupRestoreAttemptedRef.current) return;
    startupRestoreAttemptedRef.current = true;
    restoreSavedHistory();
  }, [persistence.loading, persistence.enabled, persistence.hasSavedHistory, engineReady, busy]);

  const chooseHistory = (files) => {
    const { histories } = classifyLocalFiles(files);
    const selected = histories[0];
    if (!selected) return;
    importHistoryFile(selected);
  };

  const chooseLocalFiles = (files) => {
    if (busy || !engineReady) return;
    const plan = createImportPlan(files);
    if (plan.kind === "history") {
      importHistoryFile(plan.history, plan.archives);
    } else if (plan.kind === "archives") {
      chooseFiles(plan.archives);
    } else {
      setError(plan.kind);
    }
    if (inputRef.current) inputRef.current.value = "";
  };

  const forgetSavedHistory = async () => {
    if (busy || !persistence.supported || !window.confirm(t("forgetSavedHistoryConfirm"))) return;
    try {
      await deletePersistentHistory(savedHistoryRef.current);
      setRememberHistoryEnabled(false);
      persistenceEnabledRef.current = false;
      savedHistoryRef.current = null;
      setPersistence((current) => ({
        ...current,
        enabled: false,
        hasSavedHistory: false,
        saving: false,
        savedAtUtc: null,
        lastImportAtUtc: null,
        byteLength: 0,
        importCount: 0,
        reminderDue: false,
        error: null,
      }));
    } catch (forgetError) {
      console.error("Could not remove the saved local history:", forgetError);
      setPersistence((current) => ({ ...current, error: "persistentHistoryDeleteError" }));
    }
  };

  const toggleRememberHistory = async (enabled) => {
    if (busy || !persistence.supported) return;
    if (!enabled) {
      await forgetSavedHistory();
      return;
    }
    setRememberHistoryEnabled(true);
    persistenceEnabledRef.current = true;
    setPersistence((current) => ({ ...current, enabled: true, error: null }));
    const durable = await requestDurableStorage();
    setPersistence((current) => ({ ...current, durable }));
    if (snapshotRef.current) queuePersistentSave();
  };

  const toggleImportReminder = (enabled) => {
    setImportReminderEnabled(enabled);
    setPersistence((current) => ({
      ...current,
      reminderEnabled: enabled,
      reminderDue: reminderDue(current.lastImportAtUtc, enabled, current.reminderDays),
    }));
  };

  const changeImportReminderDays = (days) => {
    const reminderDays = setImportReminderDays(days);
    setPersistence((current) => ({
      ...current,
      reminderDays,
      reminderDue: reminderDue(current.lastImportAtUtc, current.reminderEnabled, reminderDays),
    }));
  };

  const handleDragEnter = (event) => {
    event.preventDefault();
    if (busy || !engineReady) return;
    dragDepthRef.current += 1;
    setDragActive(true);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = busy || !engineReady ? "none" : "copy";
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (!dragDepthRef.current) setDragActive(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    dragDepthRef.current = 0;
    setDragActive(false);
    chooseLocalFiles(event.dataTransfer?.files);
  };

  const authoriseGoogleDrive = async ({ prompt = "select_account" } = {}) => {
    if (!drive.configured || drive.busy || busy || drive.originalArchiveBusy) return false;
    suspendDrive();
    setDrive((current) => ({ ...current, busy: true, error: null }));
    try {
      await driveClientRef.current.authorise({ prompt });
      const backup = await driveClientRef.current.refreshBackup();
      driveConnectedRef.current = true;
      setDrive((current) => ({
        ...current,
        connected: true,
        busy: false,
        hasBackup: backup.exists,
        modifiedTime: backup.modifiedTime || backup.file?.modifiedTime || null,
        byteLength: Number(backup.size || backup.file?.size || 0),
        coverageStartUtc: backup.file?.coverageStartUtc || backup.coverageStartUtc || null,
        coverageEndUtc: backup.file?.coverageEndUtc || backup.coverageEndUtc || null,
        historyVersion: Number(backup.file?.historyVersion || backup.historyVersion || 0),
        account: backup.user || null,
        backups: backup.backups || [],
        originals: backup.originals || [],
        gpsOriginals: backup.gpsOriginals || [],
        error: null,
      }));
      return true;
    } catch (driveError) {
      console.error("Could not connect to Google Drive:", driveError);
      driveConnectedRef.current = false;
      setDrive((current) => ({ ...current, connected: false, busy: false, error: driveError.code || "driveAuthorisation" }));
      return false;
    }
  };

  const connectGoogleDrive = () => authoriseGoogleDrive({ prompt: "select_account" });

  const confirmDestination = (kind) => {
    const client = driveClientRef.current;
    const session = client.context();
    if (!session) { suspendDrive(); return false; }
    const account = client.identity();
    const label = account.emailAddress || account.permissionId;
    const policy = kind === "driveOriginalArchive" ? t("driveOriginalArchiveHelp")
      : kind === "driveGpsArchive" ? t("driveGpsArchiveHelp") : t("driveRecoveryHelp");
    const accepted = window.confirm(t("driveConfirmDestination").replace("{kind}", t(kind)).replace("{account}", label) + "\n\n" + policy);
    if (client.context() !== session) { suspendDrive(); return false; }
    return accepted;
  };

  const saveGoogleDrive = async () => {
    if (!snapshotRef.current || busy || drive.busy || drive.originalArchiveBusy) return;
    const authorised = driveClientRef.current.isAuthorised() || await authoriseGoogleDrive({ prompt: "select_account" });
    if (authorised && confirmDestination("driveSave")) {
      driveClientRef.current.allowNextBackup();
      queueDriveSave(false);
    }
  };

  const checkRefresh = useCallback(async (manual = false) => {
    const client = driveClientRef.current, session = client.context(), current = snapshotRef.current;
    if (!session) return suspendDrive();
    if (!current || workerModeRef.current !== "native") return;
    try {
      const [originals, gpsOriginals] = await Promise.all([client.listOriginalExports(), client.listGpsExports()]);
      if (client.context() !== session || snapshotRef.current?.imports !== current.imports) return;
      const plan = planHistoryRefresh(current, originals, gpsOriginals);
      setDrive(value => ({ ...value, originals, gpsOriginals }));
      if (manual || plan.rawFiles.length) setDriveRefreshPrompt({ ...plan, session, current });
    } catch (error) {
      if (session === client.context()) setDrive(value => ({ ...value, error: error.code || "driveDownload" }));
    }
  }, []);

  useEffect(() => {
    if (!refreshSuggested || !drive.connected || drive.busy || drive.originalArchiveBusy || busy || !snapshot) return;
    setRefreshSuggested(false);
    void checkRefresh();
  }, [refreshSuggested, drive.connected, drive.busy, drive.originalArchiveBusy, busy, snapshot, checkRefresh]);

  const failDriveHistoryRefresh = (driveError) => {
    stagedHistoryRef.current?.cancel();
    console.error("Could not refresh the Google Drive history:", driveError);
    driveRefreshQueueRef.current = null;
    if (["driveReconnect", "driveAuthorisation"].includes(driveError.code)) driveConnectedRef.current = false;
    setDrive((current) => ({ ...current, connected: driveConnectedRef.current, busy: false, error: driveError.code || "driveDownload" }));
    setBusy(false);
    setProgress({ percent: 100, phase: "complete" });
  };

  processDriveRefreshNextRef.current = async () => {
    const queue = driveRefreshQueueRef.current;
    if (!queue || queue.downloading) return;
    if (queue.index >= queue.sources.length) {
      stagedHistoryRef.current.worker.postMessage({ type: "refresh_history_finish" });
      return;
    }
    const index = queue.index, source = queue.sources[index];
    queue.downloading = true;
    setProgress({ percent: 8 + Math.round((index / Math.max(1, queue.sources.length)) * 82), phase: "drive_history_refresh", detail: `${index + 1}/${queue.sources.length} · ${source.name}` });
    try {
      if (!driveReadRef.current || driveReadRef.current !== driveClientRef.current.context()) {
        throw Object.assign(new Error("Session changed"), { code: "driveReconnect" });
      }
      const result = await driveClientRef.current.downloadOriginalExport(source.id);
      if (driveRefreshQueueRef.current !== queue) return;
      if (driveReadRef.current !== driveClientRef.current.context()) throw Object.assign(new Error("Session changed"), { code: "driveReconnect" });
      if (result.file.digest !== source.digest) throw Object.assign(new Error("Source changed"), { code: "driveFileMissing" });
      queue.index += 1;
      queue.downloading = false;
      const file = new File([result.blob], result.file.name || source.name, { type: result.file.mimeType || result.blob.type || "application/octet-stream" });
      stagedHistoryRef.current.worker.postMessage({ type: "refresh_history_source", digest: source.digest, kind: source.kind, file, filename: file.name, index, total: queue.sources.length, processingProfile: processingProfile() });
    } catch (driveError) {
      if (driveRefreshQueueRef.current === queue) failDriveHistoryRefresh(driveError);
    }
  };

  const refreshDriveHistory = async () => {
    const pending = driveRefreshPrompt;
    if (!pending?.canRefresh || busy) return;
    if (pending.session !== driveClientRef.current.context()) return suspendDrive();
    setDriveRefreshPrompt(null);
    if (pending.current.imports !== snapshotRef.current?.imports || pending.current.gpsImports !== snapshotRef.current?.gpsImports) return checkRefresh(true);
    driveReadRef.current = pending.session;
    setDrive((current) => ({ ...current, busy: true, error: null }));
    setBusy(true);
    setError(null);
    setProgress({ percent: 3, phase: "drive_history_refresh", detail: "" });
    try {
      const sources = [
        ...pending.rawFiles.map((source) => ({ ...source, kind: "xpeng" })),
        ...pending.gpsFiles.map((source) => ({ ...source, kind: "gps" })),
      ];
      driveRefreshQueueRef.current = { sources, reduced: pending.reduced, index: 0, downloading: false };
      workerRef.current.postMessage({ type: "export_history", purpose: "refresh_recovery" });
    } catch (driveError) {
      failDriveHistoryRefresh(driveError);
    }
  };

  const openGoogleDrive = async (backupId = null) => {
    if (busy || drive.busy || drive.originalArchiveBusy || !engineReady) return;
    if (snapshotRef.current && !window.confirm(t("replaceWithHistoryConfirm"))) return;
    if (!driveClientRef.current.isAuthorised()) {
      if (!await authoriseGoogleDrive({ prompt: "select_account" }) || backupId) return;
    }
    setDrive((current) => ({ ...current, busy: true, error: null }));
    setBusy(true);
    setProgress({ percent: 5, phase: "drive_backup_open" });
    try {
      driveReadRef.current = driveClientRef.current.context();
      const { file: metadata, blob } = await driveClientRef.current.downloadHistory(backupId);
      setDrive((current) => ({
        ...current,
        connected: true,
        busy: false,
        hasBackup: true,
        modifiedTime: metadata.modifiedTime || current.modifiedTime,
        byteLength: Number(metadata.size || blob.size),
        coverageStartUtc: metadata.coverageStartUtc || current.coverageStartUtc,
        coverageEndUtc: metadata.coverageEndUtc || current.coverageEndUtc,
        historyVersion: Number(metadata.historyVersion || current.historyVersion || 0),
        error: null,
      }));
      if (!driveReadRef.current || driveReadRef.current !== driveClientRef.current.context()) {
        suspendDrive();
        setBusy(false);
        return;
      }
      restoringDriveRef.current = true;
      const file = new File([blob], metadata.name || "xpeng-analytics-history.xpeng", { type: "application/octet-stream" });
      importHistoryFile(file, [], { skipConfirm: true });
    } catch (driveError) {
      console.error("Could not open the Google Drive backup:", driveError);
      if (["driveReconnect", "driveAuthorisation"].includes(driveError.code)) driveConnectedRef.current = false;
      setDrive((current) => ({ ...current, connected: driveConnectedRef.current, busy: false, error: driveError.code || "driveDownload" }));
      setBusy(false);
      setProgress({ percent: 100, phase: "complete" });
    }
  };

  const disconnectGoogleDrive = () => {
    if (busy || drive.busy || drive.originalArchiveBusy) return;
    driveClientRef.current.disconnect();
    suspendDrive();
  };

  const applyDriveChoices = ({ autoSync, archiveOriginals, archiveGps }) => {
    const client = driveClientRef.current;
    client.setAutoSync(autoSync);
    client.setArchiveOriginals(archiveOriginals);
    client.setArchiveGps(archiveGps);
    driveAutoSyncRef.current = autoSync;
    driveArchiveOriginalsRef.current = archiveOriginals;
    driveArchiveGpsRef.current = archiveGps;
    setDrive(current => ({ ...current, autoSync, archiveOriginals, archiveGps, originalArchiveError: null, error: null }));
  };

  // A file can suggest settings but cannot authorise an upload or ZIP cleanup.
  useEffect(() => {
    if (!drive.connected || drive.busy || drive.originalArchiveBusy || busy || !snapshot || driveChoicesReviewed.current) return;
    const saved = snapshot.ownership?.drivePreferences;
    if (!saved) return;
    driveChoicesReviewed.current = true;
    const policies = [
      saved.autoSync && ["driveAutoSync", "driveRecoveryHelp"],
      saved.archiveOriginals && ["driveOriginalArchive", "driveOriginalArchiveHelp"],
      saved.archiveGps && ["driveGpsArchive", "driveGpsArchiveHelp"],
    ].filter(Boolean);
    if (!policies.length) return;
    const client = driveClientRef.current;
    const session = client.context();
    if (!session) return suspendDrive();
    const account = client.identity();
    const prompt = t("driveConfirmDestination").replace("{kind}", t("driveResumeChoices"))
      .replace("{account}", account.emailAddress || account.permissionId);
    const details = policies.map(([title, help]) => t(title) + "\n" + t(help)).join("\n\n");
    if (!window.confirm(prompt + "\n\n" + details)) return;
    if (client.context() !== session) return suspendDrive();
    applyDriveChoices(saved);
  }, [drive.connected, drive.busy, drive.originalArchiveBusy, busy, snapshot, t]);

  const changeDriveChoice = (key, kind, enabled) => {
    if (!driveClientRef.current.isAuthorised() || !driveConnectedRef.current) return suspendDrive();
    if (enabled && !confirmDestination(kind)) return;
    const choices = {
      autoSync: driveAutoSyncRef.current,
      archiveOriginals: driveArchiveOriginalsRef.current,
      archiveGps: driveArchiveGpsRef.current,
      [key]: enabled,
    };
    driveChoicesReviewed.current = true;
    applyDriveChoices(choices);
    const archivePending = enabled && key !== "autoSync" && pendingOriginalArchivesRef.current.length > 0;
    if (snapshotRef.current && workerModeRef.current === "native") {
      // Queue metadata before any export. Pending originals already schedule a save.
      workerRef.current.postMessage({ type: "set_ownership", ownership: {
        ...snapshotRef.current.ownership, drivePreferences: choices,
      }, deferSave: archivePending });
    }
    if (archivePending) void completeDataChange();
  };
  const toggleGoogleDriveAutoSync = enabled => changeDriveChoice("autoSync", "driveAutoSync", enabled);
  const toggleGoogleDriveOriginalArchive = enabled => changeDriveChoice("archiveOriginals", "driveOriginalArchive", enabled);
  const toggleGoogleDriveGpsArchive = enabled => changeDriveChoice("archiveGps", "driveGpsArchive", enabled);

  const downloadGoogleDriveOriginal = async (fileId) => {
    if (busy || drive.busy || drive.originalArchiveBusy || !fileId) return;
    try {
      const { file, blob } = await driveClientRef.current.downloadOriginalExport(fileId);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name || "xpeng-original-export.zip";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (driveError) {
      setDrive((current) => ({ ...current, error: driveError.code || "driveDownload" }));
    }
  };

  const optimiseRaw = async (originals, automatic = false) => {
    const client = driveClientRef.current, session = client.context();
    const imports = snapshotRef.current?.imports;
    if (!session || !imports || (automatic && !driveArchiveOriginalsRef.current) || (!automatic && (busy || drive.busy || drive.originalArchiveBusy))) return;
    const candidates = rawCandidates(imports, originals);
    if (!candidates.length) {
      if (!automatic) window.alert(t("optimiseNone"));
      return;
    }
    const label = client.identity().emailAddress || client.identity().permissionId;
    const check = () => {
      if (client.context() !== session || snapshotRef.current?.imports !== imports || (automatic && !driveArchiveOriginalsRef.current))
        throw Object.assign(new Error("Session changed"), { code: "driveReconnect" });
    };
    if (!automatic && !window.confirm(label + "\n\n" + t("optimiseCheck"))) return;
    setProgress({ percent: 5, phase: "drive_original_archive", detail: t("optimiseRaw") });
    setBusy(true);
    setDrive(current => ({ ...current, originalArchiveBusy: true, originalArchiveError: null }));
    try {
      // Session consent covers the 2.8 date policy for the whole archive.
      // Manual optimization still requires a separate row-by-row comparison.
      const selected = automatic ? candidates : await verifyCandidates(client, candidates, check);
      if (!selected.length) { window.alert(t("optimiseNone")); return; }
      const names = selected.map(({ file }) => file.name + " · " + file.digest.slice(0, 12)).join("\n");
      if (!automatic && !window.confirm(label + "\n\n" + t("optimiseTrash") + "\n" + names)) return;
      for (const candidate of selected) {
        check();
        await client.retireRaw({ ...candidate, automatic });
        check();
        const { file } = candidate;
        const updates = [{ sha256: file.digest, driveStatus: "retired", driveFileId: null,
          driveUpdatedAtUtc: new Date().toISOString() }];
        workerRef.current.postMessage({ type: "set_raw_archives", updates });
        setDrive(current => ({ ...current, originals: current.originals.filter(f => f.id !== file.id) }));
      }
    } catch (error) {
      if (!automatic && error.message === "invalid_data") {
        setDrive(current => ({ ...current, originalArchiveError: "optimiseUnreadable" }));
        return;
      }
      clearDriveConsent();
      setDrive(current => ({ ...current, archiveDetail: error.detail, originalArchiveError: error.code || "driveOriginalDeleteError" }));
    } finally {
      setDrive(current => ({ ...current, originalArchiveBusy: false }));
      if (!automatic) {
        setProgress({ percent: 100, phase: "complete" });
        setBusy(false);
      }
    }
  };

  const deleteGoogleDriveOriginal = async (fileId) => {
    if (busy || drive.busy || drive.originalArchiveBusy || !fileId || !window.confirm(t("driveOriginalDeleteConfirm"))) return;
    setDrive((current) => ({ ...current, originalArchiveBusy: true, originalArchiveError: null }));
    try {
      const deletedRaw = drive.originals?.find((file) => file.id === fileId);
      const sources = await driveClientRef.current.deleteOriginalExport(fileId);
      if (deletedRaw?.digest) {
        const updates = [{ sha256: deletedRaw.digest, driveStatus: "retired", driveFileId: null, driveUpdatedAtUtc: new Date().toISOString() }];
        const rawArchives = mergeRawArchiveRegistry(snapshotRef.current?.rawArchives, updates);
        snapshotRef.current = { ...snapshotRef.current, rawArchives };
        setSnapshot(snapshotRef.current);
        workerRef.current.postMessage({ type: "set_raw_archives", updates });
      }
      setDrive((current) => ({ ...current, originals: sources.originals, gpsOriginals: sources.gpsOriginals, originalArchiveBusy: false, originalArchiveError: null }));
    } catch (driveError) {
      clearDriveConsent();
      setDrive((current) => ({ ...current, originalArchiveBusy: false, archiveDetail: driveError.detail, originalArchiveError: driveError.code || "driveOriginalDeleteError" }));
    }
  };

  const exportHistory = () => {
    if (!snapshot || busy || !engineReady) return;
    exportPurposeRef.current = "download";
    cancelRequestedRef.current = false;
    setBusy(true);
    setError(null);
    setProgress({ percent: 5, phase: "history_export" });
    workerRef.current.postMessage({ type: "export_history" });
  };

  const exportConsolidatedCsv = () => {
    if (!snapshot || busy || !engineReady || workerModeRef.current !== "native") return;
    cancelRequestedRef.current = false;
    setBusy(true);
    setError(null);
    setProgress({ percent: 2, phase: "csv_export" });
    workerRef.current.postMessage({ type: "export_consolidated_csv", applicationVersion: APP_VERSION });
  };

  const saveCustomCharts = (charts) => {
    if (!snapshotRef.current || !engineReady || workerModeRef.current !== "native") return;
    workerRef.current.postMessage({ type: "set_custom_charts", charts });
  };

  const requestRecordDetails = useCallback((request) => {
    if (!workerRef.current || detailTransportFailed || !snapshotRef.current?.storage?.segmented) return;
    const normalized = {
      journeyIds: [...new Set(request?.journeyIds || [])],
      tripIds: [...new Set(request?.tripIds || [])],
      chargeIds: [...new Set(request?.chargeIds || [])],
      chargeCurveIds: [...new Set(request?.chargeCurveIds || [])],
      consumptionMonth: request?.consumptionMonth || undefined,
      exposureMonth: request?.exposureMonth || undefined,
    };
    const requestId = JSON.stringify(normalized);
    if (detailRequestsRef.current.has(requestId)) return;
    detailRequestsRef.current.add(requestId);
    try {
      workerRef.current.postMessage({ type: "load_details", requestId, request: normalized });
    } catch {
      detailRequestsRef.current.clear();
      setDetailTransportFailed(true);
    }
  }, [detailTransportFailed]);

  const saveJourneyGroups = (groups) => {
    if (!snapshotRef.current || !engineReady || workerModeRef.current !== "native") return;
    workerRef.current.postMessage({ type: "set_journey_groups", groups });
  };

  const saveOwnership = (ownership) => {
    if (!snapshotRef.current || !engineReady || workerModeRef.current !== "native") return;
    workerRef.current.postMessage({ type: "set_ownership", ownership });
  };

  const reset = () => {
    if (!window.confirm(t("resetConfirm"))) return;
    startupRestoreAttemptedRef.current = true;
    setBusy(true);
    setError(null);
    workerRef.current.postMessage({ type: "reset" });
  };

  const cancelProcessing = () => {
    if (!busy || workerModeRef.current !== "native" || driveRefreshQueueRef.current?.committing) return;
    if (driveRefreshQueueRef.current && !stagedHistoryRef.current) {
      driveRefreshQueueRef.current = null;
      driveReadRef.current = null;
      setDrive(value => ({ ...value, busy: false }));
    }
    if (stagedHistoryRef.current) {
      stagedHistoryRef.current.cancel();
      return;
    }
    cancelRequestedRef.current = true;
    queueRef.current = [];
    historyFollowupQueueRef.current = [];
    additionalQueueRef.current = [];
    workerRef.current.postMessage({ type: "cancel" });
  };

  const statusText = busy
    ? t(phaseKeys[progress.phase] ?? "loadingEngine")
    : error
      ? t(errorKeys[error] ?? "errorUnknown")
      : t(phaseKeys[progress.phase] ?? "ready");
  const longDriveOperation = ["drive_backup_save", "drive_original_archive", "drive_history_refresh"].includes(progress.phase);
  const closeRefresh = () => { setDriveRefreshPrompt(null); setRefreshRecovery(null); };
  const refreshing = busy && Boolean(driveRefreshQueueRef.current);
  const driveRefreshDialog = refreshing || refreshRecovery || driveRefreshPrompt ? <dialog className="drive-refresh-backdrop"
    ref={element => { if (element && !element.open) element.showModal(); }}
    onCancel={event => {
      event.preventDefault();
      if (refreshing) cancelProcessing();
      else closeRefresh();
    }} aria-labelledby={refreshRecovery ? "refresh-success" : "drive-refresh-title"}>
    {refreshing ? <section className="drive-refresh-dialog">
      <h2 id="drive-refresh-title">{t("phaseDriveHistoryRefresh")}</h2>
      <progress aria-label={t("phaseDriveHistoryRefresh")} max="100" value={progress.percent}/>
      <p role="status">{Math.round(progress.percent)}%</p>
      <div className="drive-refresh-actions">
        <button className="secondary-button cancel-processing" disabled={committingRefresh} onClick={cancelProcessing}>{t("cancelProcessing")}</button>
      </div>
    </section> : refreshRecovery ?
    <section className="drive-refresh-dialog">
      <h2 id="refresh-success">{t("historyRefreshed")}</h2>
      <p>{t("refreshComplete")}</p>
      <div className="drive-refresh-actions">
        <button className="secondary-button" onClick={() => {
          const link = document.createElement("a");
          link.href = URL.createObjectURL(refreshRecovery);
          link.download = "xpeng-before-update.xpeng";
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 30000);
        }}>{t("refreshRecovery")}</button>
        <button autoFocus className="primary-action" onClick={() => setRefreshRecovery(null)}>{t("refreshDone")}</button>
      </div>
    </section> :
    <section className="drive-refresh-dialog">
      <span>{t("driveRefreshKicker")}</span>
      <h2 id="drive-refresh-title">{t("driveRefreshTitle")}</h2>
      <p>{t("driveRefreshBody")}</p>
      <div className="drive-refresh-summary"><span><strong>{driveRefreshPrompt.rawFiles.length}/{driveRefreshPrompt.required}</strong>{t("driveRefreshRawFiles")}</span><span><strong>{driveRefreshPrompt.gpsFiles.length}</strong>{t("driveRefreshGpsFiles")}</span></div>
      {driveRefreshPrompt.coversDates && <p>{t(driveRefreshPrompt.reduced ? "refreshReduced" : "refreshDates")}</p>}
      {driveRefreshPrompt.canRefresh ? <p className="drive-refresh-warning">{t("driveRefreshWarning")}</p> : <p className="drive-refresh-warning is-error">{t(driveRefreshPrompt.rawFiles.length?"driveRefreshDatesUnavailable":"driveRefreshUnavailable")}</p>}
      <div className="drive-refresh-actions">
        <button type="button" autoFocus className="secondary-button" onClick={()=>setDriveRefreshPrompt(null)}>{t("driveOpenWithoutRefresh")}</button>
        <button type="button" className="primary-action" disabled={!driveRefreshPrompt.canRefresh} onClick={refreshDriveHistory}>{t("driveRefreshNow")}</button>
      </div>
    </section>}
  </dialog> : null;

  if (snapshot) {
    return <><BetaBanner t={t}/><React.Suspense fallback={<main className="app-shell product-theme"><div className="section-empty" role="status"><strong>{t("loadingEngine")}</strong></div></main>}><Dashboard
      data={snapshot} tutorialActive={!!tutorialMode}
      startingDashboardMode={startingDashboardMode}
      onViewModeChanged={setDashboardMode}
      locale={locale}
      setLocale={setLocale}
      t={t}
      busy={busy}
      progress={progress}
      error={error}
      onChooseAdditional={chooseAdditionalFiles}
      onChooseHistory={chooseHistory}
      onExport={exportHistory}
      onExportConsolidatedCsv={exportConsolidatedCsv}
      onSaveCustomCharts={saveCustomCharts}
      onSaveJourneyGroups={saveJourneyGroups}
      onSaveOwnership={saveOwnership}
      onRequestRecordDetails={requestRecordDetails}
      detailTransportFailed={detailTransportFailed}
      onReset={reset}
      onCancel={cancelProcessing}
      canCancel={workerModeRef.current === "native" && !longDriveOperation && !refreshing}
      history={history}
      persistence={persistence}
      onToggleRememberHistory={toggleRememberHistory}
      onToggleImportReminder={toggleImportReminder}
      onSetImportReminderDays={changeImportReminderDays}
      onForgetSavedHistory={forgetSavedHistory}
      drive={{ ...drive, onOptimise: () => optimiseRaw(drive.originals), onRefresh: workerModeRef.current === "native" ? () => checkRefresh(true) : null }}
      onConnectDrive={connectGoogleDrive}
      onSaveDrive={saveGoogleDrive}
      onOpenDrive={openGoogleDrive}
      onDisconnectDrive={disconnectGoogleDrive}
      onToggleDriveAutoSync={toggleGoogleDriveAutoSync}
      onToggleDriveOriginalArchive={toggleGoogleDriveOriginalArchive}
      onToggleDriveGpsArchive={toggleGoogleDriveGpsArchive}
      onDownloadDriveOriginal={downloadGoogleDriveOriginal}
      onDeleteDriveOriginal={deleteGoogleDriveOriginal}
      theme={theme}
      onToggleTheme={() => setTheme((current) => current === "light" ? "dark" : "light")}
      onStartTutorial={startTutorial}
    /></React.Suspense>{tutorialMode ? <TutorialOverlay steps={tutorialSteps} onComplete={finishTutorial} onSkip={skipTutorial} t={t} /> : null}{driveRefreshDialog}</>;
  }

  return (
    <main className="app-shell product-theme product-entry">
      <BetaBanner t={t}/>
      <header className="topbar">
        <a className="brand" href="./">
          <span className="brand-mark" aria-hidden="true"><img src={`${import.meta.env.BASE_URL}assets/xpeng-analytics-mark-96.png`} alt="" /></span>
          <span><strong>XPENG</strong><small>Analytics</small></span>
        </a>
        <div className="topbar-actions">
          <button className="tutorial-launch" type="button" onClick={startTutorial}>{t("tutorialOpen")}</button>
          <button className="theme-toggle" type="button" onClick={() => setTheme((current) => current === "light" ? "dark" : "light")} aria-label={theme === "light" ? t("darkTheme") : t("lightTheme")}><span aria-hidden="true" />{theme === "light" ? t("dark") : t("light")}</button>
          <label className="language-picker" htmlFor="landing-language">
            <span>{t("language")}</span>
            <select id="landing-language" name="language" aria-label={t("language")} value={locale} onChange={(event) => setLocale(event.target.value)}>
              <option value="pt-PT">Português</option>
              <option value="en">English</option>
            </select>
          </label>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <h1>{t("title")}</h1>
          <p>{t("intro")}</p>
        </div>
        <div className="hero-aside">
          <article className="data-source-card">
            <span>{t("getDataKicker")}</span>
            <strong>{t("getDataTitle")}</strong>
            <p>{t("getDataBody")}</p>
            <a href="https://www.xpeng.com/data-act/my-data" target="_blank" rel="noreferrer">{t("getDataCta")} <span aria-hidden="true">↗</span></a>
          </article>
          <div className="privacy-card">
            <div className="privacy-icon" aria-hidden="true">⌁</div>
            <div><strong>{t("privacyTitle")}</strong><p>{persistence.enabled && persistence.hasSavedHistory ? t("privacyBodyPersistent") : t("privacyBody")}</p></div>
          </div>
        </div>
      </section>

      <section className={`workspace workspace-start ${dragActive ? "is-dragging" : ""}`} aria-busy={busy}>
        <div className="upload-card">
          <div className="upload-heading">
            {busy ? <strong className="progress-percent">{Math.round(progress.percent ?? 0)}%</strong> : <><span className={`status-dot ${error ? "is-error" : engineReady ? "is-ready" : ""}`} /><strong>{error ? (locale === "pt-PT" ? "Seleciona outro ficheiro" : "Choose another file") : statusText}</strong></>}
            <span className="local-badge">{t("localOnly")}</span>
          </div>
          {busy ? <><div className="progress"><span style={{ width: `${Math.max(3, progress.percent)}%` }} /></div><p className="progress-phase" aria-live="polite">{statusText}{progress.detail ? ` · ${progress.detail}` : ""}</p>{longDriveOperation?<p className="drive-progress-warning">{t("driveLongOperationWarning")}</p>:null}{engineReady&&workerModeRef.current==="native"&&!longDriveOperation?<button className="cancel-processing" type="button" onClick={cancelProcessing}>{t("cancelProcessing")}</button>:null}</> : null}
          {error ? <div className="error-message" role="alert">{t(errorKeys[error] ?? "errorUnknown")}</div> : null}
          <input
            ref={inputRef}
            className="visually-hidden"
            id="xpeng-files"
            type="file"
            accept=".zip,.xpeng,.json.gz,.gz,application/zip,application/octet-stream,application/gzip"
            multiple
            disabled={!engineReady || busy}
            onChange={(event) => chooseLocalFiles(event.target.files)}
          />
          <label
            className={`landing-drop-zone ${dragActive ? "is-active" : ""} ${busy || !engineReady ? "is-disabled" : ""}`}
            htmlFor="xpeng-files"
            aria-disabled={busy || !engineReady}
            tabIndex={busy || !engineReady ? -1 : 0}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <span className="drop-upload-icon" aria-hidden="true">↥</span>
            <strong aria-live="polite">{dragActive ? t("dropActive") : t("dropTitle")}</strong>
            <small>{t("dropHint")}</small>
            <span className="drop-browse">{busy ? t("importing") : t("chooseFiles")}</span>
          </label>
        </div>

        <div className="start-options">
          <div className="start-options-heading">
            <span>{t("continueKicker")}</span>
            <strong>{t("continueTitle")}</strong>
            <p>{t("continueBody")}</p>
          </div>
          <div className="drive-landing-card">
            <div><strong>{t("driveOpenTitle")}</strong><p>{drive.configured ? t("driveOpenHelp") : t("driveNotConfigured")}</p></div>
            <button type="button" disabled={busy || drive.busy || !engineReady || !drive.configured} onClick={()=>openGoogleDrive()}>{drive.busy ? t("driveWorking") : t("driveOpen")}</button>
            {drive.error ? <span className="drive-error" role="alert">{t(drive.error)}</span> : null}
          </div>
          {persistence.enabled && persistence.hasSavedHistory ? <div className="saved-history-landing">
            <div><strong>{t("savedHistoryAvailable")}</strong><p>{t("savedHistoryAvailableHelp")}</p></div>
            <button type="button" disabled={busy || !engineReady} onClick={restoreSavedHistory}>{t("restoreSavedHistory")}</button>
            <button className="danger-link" type="button" disabled={busy} onClick={forgetSavedHistory}>{t("forgetSavedHistory")}</button>
          </div> : null}
          <div className="start-options-notes">
            <div className="processing-time-alert"><strong>{t("processingTimeTitle")}</strong><p>{t("processingTimeBody")}</p></div>
            <div className="gpx-next-step"><strong>{t("gpxAfterFirstImportTitle")}</strong><p>{t("gpxAfterFirstImportHelp")}</p></div>
          </div>
        </div>
      </section>

      <section className="support-card">
        <div><span>{t("supportKicker")}</span><h2>{t("supportTitle")}</h2><p>{t("supportBody")}</p></div>
        <SupportLink t={t}/>
      </section>

      {history.length ? <section className="history-card">
        <h2>{t("historyTitle")}</h2>
        <div className="history-table">
          <div className="history-row history-header"><span>{t("file")}</span><span>{t("rows")}</span><span>{t("result")}</span></div>
          {history.map((item, index) => <div className="history-row" key={`${item.name}-${index}`}>
            <span className="history-file"><strong>{item.name}</strong>{item.sourceStartUtc&&item.sourceEndUtc?<small>{formatDateRange(item.sourceStartUtc,item.sourceEndUtc,locale)}</small>:null}</span>
            <span>{formatNumber(item.rows, locale)}</span>
            <span className={`result-tag result-${item.status}`}>{t(item.status)}</span>
          </div>)}
        </div>
      </section> : null}

      <footer className="site-footer"><span>{t("unofficial")}</span><span>{t("ownerLabel")}: Miguel Pinto</span><span>v{APP_VERSION}</span><a href={`${import.meta.env.BASE_URL}about.html`} target="_blank" rel="noreferrer">{t("aboutProject")}</a><a href={`${import.meta.env.BASE_URL}privacy.html`} target="_blank" rel="noreferrer">{t("privacyPolicy")}</a><a href={ISSUE_URL} target="_blank" rel="noreferrer">{t("reportIssue")}</a><SupportLink t={t} className="footer-support"/></footer>
      {tutorialMode ? <TutorialOverlay steps={tutorialSteps} onComplete={finishTutorial} onSkip={skipTutorial} t={t} /> : null}
      {driveRefreshDialog}
    </main>
  );
}
