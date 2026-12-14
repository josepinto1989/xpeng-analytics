import { storageKey } from "./environment.js";
import { TUTORIAL_STORAGE_KEY } from "./onboarding.js";

export const simplePages = ["overview", "journeys", "charging", "battery", "myCar"];

export function readPreference(key, allowed, fallback, storage) {
  try {
    const value = (storage ?? globalThis.localStorage)?.getItem(storageKey(`xpeng-analytics-${key}`));
    return allowed.includes(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

export function savePreference(key, value) {
  try {
    globalThis.localStorage?.setItem(storageKey(`xpeng-analytics-${key}`), value);
  } catch {
    // The preference still applies for this session.
  }
}

export function initialDashboardMode(storage) {
  const saved = readPreference("view-mode", ["simple", "advanced"], null, storage);
  if (saved) return saved;
  // Existing browsers that completed onboarding used the original dashboard.
  // An imported history alone does not make a visitor a returning user.
  try {
    const guide = (storage ?? globalThis.localStorage)?.getItem(TUTORIAL_STORAGE_KEY);
    return ["complete", "landing-complete", "dismissed"].includes(guide) ? "advanced" : "simple";
  } catch {
    return "simple";
  }
}

export function pageForMode(section, mode, lastPage = "overview") {
  if (mode === "simple") {
    if (section === "data" || section === "ownership") return "myCar";
    return simplePages.includes(section) ? section : lastPage;
  }
  return section === "myCar" ? (lastPage === "ownership" ? "ownership" : "data") : section;
}
