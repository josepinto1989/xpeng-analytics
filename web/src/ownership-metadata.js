function hourOr(value, fallback) {
  const hour = Number(value);
  return ["string", "number"].includes(typeof value) && String(value).trim() &&
    Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : fallback;
}

const text = (value, max = 80) => String(value ?? "").trim().slice(0, max);
const rows = (value) => Array.isArray(value) ? value : [];
const allowedJourneyKinds = new Set(["personal", "business", "commute", "custom"]);
const allowedChargeCategories = new Set(["home", "work", "public", "custom"]);
const allowedCurrencies = new Set(["EUR", "GBP", "USD", "NOK", "SEK", "DKK", "CHF", "PLN", "CZK", "THB", "AUD"]);
const allowedTariffCategories = new Set(["all", ...allowedChargeCategories]);
const allowedReminderTypes = new Set(["maintenance", "tyres", "inspection", "insurance", "odometer"]);
const allowedVehicleVariant = (value) => /^[a-z0-9-]{1,80}$/.test(String(value || "")) ? String(value) : "";

export const JOURNEY_LABELS = ["personal", "business", "commute", "custom"];
export const CHARGE_CATEGORIES = ["home", "work", "public", "custom"];
export const TARIFF_CURRENCIES = [...allowedCurrencies];
export const REMINDER_TYPES = [...allowedReminderTypes];
export const MAX_SOFTWARE_UPDATES = 250;
export const OWNERSHIP_COST_TYPES = ["purchase", "depreciation", "insurance", "maintenance", "tyres", "energy", "finance"];
export const VEHICLE_CONFIG_TYPES = ["tyres", "roofBox", "bikeRack", "trailer", "payload", "other"];
export const validDate = (value) => {
  const date = String(value ?? "");
  const timestamp = /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(`${date}T00:00:00Z`) : NaN;
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === date ? date : "";
};

// Empty input clears an override. Invalid input must not overwrite an existing price.
export function parseChargeAmount(value, maximum = 100) {
  if (typeof value === "number") return value >= 0 && value <= maximum ? value : NaN;
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  if (!/^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(raw)) return NaN;
  const amount = Number(raw.replace(",", "."));
  return amount <= maximum ? amount : NaN;
}

export function emptyOwnershipMetadata() {
  return { journeyLabels: [], chargeCategories: [], tariffs: [], activeTariffId: "", reminders: [], vehicleProfile: { variantId: "", customModel: "", usableCapacityKwh: null } };
}

export function validateOwnershipMetadata(value) {
  const input = value && typeof value === "object" ? value : {};
  const unique = (items, mapper, limit) => {
    const output = [], seen = new Set();
    for (const item of rows(items).slice(0, limit)) {
      const mapped = mapper(item);
      if (!mapped?.id || seen.has(mapped.id)) continue;
      seen.add(mapped.id); output.push(mapped);
    }
    return output;
  };
  const journeyLabels = unique(input.journeyLabels, (item) => {
    const id = text(item?.id, 160), kind = allowedJourneyKinds.has(item?.kind) ? item.kind : "personal";
    return id ? { id, kind, label: text(item?.label), origin: text(item?.origin, 120), destination: text(item?.destination, 120), purpose: text(item?.purpose, 160), comment: text(item?.comment, 500) } : null;
  }, 20_000);
  const chargeCategories = unique(input.chargeCategories, (item) => {
    const id = text(item?.id, 160), category = allowedChargeCategories.has(item?.category) ? item.category : "home";
    const manualCost = parseChargeAmount(item?.manualCost, 100_000);
    return id ? { id, category, label: text(item?.label), free: Boolean(item?.free), manualCost: Number.isFinite(manualCost) && manualCost >= 0 && manualCost <= 100_000 ? manualCost : null, tariffId: text(item?.tariffId, 80) } : null;
  }, 20_000);
  const tariffs = unique(input.tariffs, (item) => {
    const id = text(item?.id, 80), pricePerKwh = text(item?.pricePerKwh) ? Number(item.pricePerKwh) : NaN;
    if (!id || !Number.isFinite(pricePerKwh) || pricePerKwh < 0 || pricePerKwh > 100) return null;
    const model = item?.model === "time" ? "time" : "flat", offPeakPricePerKwh = text(item?.offPeakPricePerKwh) ? Number(item.offPeakPricePerKwh) : NaN;
    const peakStartHour = hourOr(item.peakStartHour, 17), peakEndHour = hourOr(item.peakEndHour, 22);
    return { id, name: text(item?.name) || "Tariff", pricePerKwh, currency: allowedCurrencies.has(item?.currency) ? item.currency : "EUR", model, offPeakPricePerKwh: model === "time" && Number.isFinite(offPeakPricePerKwh) && offPeakPricePerKwh >= 0 && offPeakPricePerKwh <= 100 ? offPeakPricePerKwh : pricePerKwh, peakStartHour, peakEndHour, category: allowedTariffCategories.has(item?.category) ? item.category : "all" };
  }, 12);
  const activeTariffId = tariffs.some((item) => item.id === input.activeTariffId) ? input.activeTariffId : tariffs[0]?.id || "";
  const reminders = unique(input.reminders, (item) => {
    const id = text(item?.id, 80), type = allowedReminderTypes.has(item?.type) ? item.type : "maintenance", dueDate = /^\d{4}-\d{2}-\d{2}$/.test(String(item?.dueDate || "")) ? String(item.dueDate) : "", dueOdometerKm = Number(item?.dueOdometerKm);
    return id ? { id, type, title: text(item?.title, 120) || "Reminder", dueDate, dueOdometerKm: Number.isFinite(dueOdometerKm) && dueOdometerKm >= 0 && dueOdometerKm <= 2_000_000 ? dueOdometerKm : null, note: text(item?.note, 300), completed: Boolean(item?.completed) } : null;
  }, 100);
  const profileCapacity = Number(input.vehicleProfile?.usableCapacityKwh);
  const vehicleProfile = {
    variantId: allowedVehicleVariant(input.vehicleProfile?.variantId),
    customModel: text(input.vehicleProfile?.customModel, 60),
    usableCapacityKwh: Number.isFinite(profileCapacity) && profileCapacity >= 20 && profileCapacity <= 200 ? profileCapacity : null,
  };
  const softwareUpdates = unique(input.softwareUpdates, (item) => {
    const date = validDate(item?.date), version = text(item?.version, 40);
    return date && version ? { id: text(item.id, 80), date, version } : null;
  }, MAX_SOFTWARE_UPDATES);
  const configurations = unique(input.configurations, (item) => {
    const start = validDate(item?.start), end = validDate(item?.end), name = text(item?.name);
    return start && name && (!item.end || end >= start) && VEHICLE_CONFIG_TYPES.includes(item.kind) ? { id: text(item.id, 80), start, end, name, kind: item.kind } : null;
  }, 500);
  const ownershipCosts = unique(input.ownershipCosts, (item) => {
    const date = validDate(item?.date), amount = Number(item?.amount);
    return date && amount > 0 && amount <= 1_000_000 && OWNERSHIP_COST_TYPES.includes(item.kind) && allowedCurrencies.has(item.currency)
      ? { id: text(item.id, 80), date, amount, kind: item.kind, currency: item.currency, note: text(item.note, 120) } : null;
  }, 5000);
  const result = { journeyLabels, chargeCategories, tariffs, activeTariffId, reminders, vehicleProfile, softwareUpdates, configurations, ownershipCosts };
  // Portable choices only. Never copy account details or a grant from an imported file.
  const prefs = input.drivePreferences;
  if (prefs && typeof prefs === "object") result.drivePreferences = {
    autoSync: prefs.autoSync === true,
    archiveOriginals: prefs.archiveOriginals === true,
    archiveGps: prefs.archiveGps === true,
  };
  return result;
}

export function ownershipMaps(value) {
  const ownership = validateOwnershipMetadata(value);
  return {
    ownership,
    journeys: new Map(ownership.journeyLabels.map((item) => [item.id, item])),
    charges: new Map(ownership.chargeCategories.map((item) => [item.id, item])),
    activeTariff: ownership.tariffs.find((item) => item.id === ownership.activeTariffId) || null,
  };
}

export function chargeEstimatedCost(charge, tariff, metadata = {}) {
  if (metadata.free) return 0;
  if (metadata.manualCost != null && Number.isFinite(Number(metadata.manualCost))) return Math.max(0, Number(metadata.manualCost));
  const energy = Number(charge?.wallEnergyKwh);
  if (charge?.wallEnergyKwh == null || charge.wallEnergyKwh === "" || !Number.isFinite(energy) || energy < 0 || (energy === 0 && charge.batteryEnergyKwh > 0) || !tariff) return null;
  let price = Number(tariff.pricePerKwh);
  if (tariff.model === "time") {
    const startedAt = new Date(charge?.startedAtUtc || ""), hour = Number.isFinite(startedAt.getTime()) ? startedAt.getHours() : NaN, start = Number(tariff.peakStartHour), end = Number(tariff.peakEndHour);
    if (!Number.isFinite(hour)) return null;
    const peak = (start === end || (start < end ? hour >= start && hour < end : hour >= start || hour < end));
    price = peak ? Number(tariff.pricePerKwh) : Number(tariff.offPeakPricePerKwh);
  }
  return Number.isFinite(price) ? Math.max(0, energy) * Math.max(0, price) : null;
}

export function chargeCostBreakdown(charge, value) {
  return chargeCostFromMaps(charge, ownershipMaps(value));
}

export function chargeCostFromMaps(charge, maps) {
  const metadata = maps.charges.get(charge?.chargeId) || {};
  const tariff = maps.ownership.tariffs.find((item) => item.id === metadata.tariffId)
    || (maps.activeTariff?.category === metadata.category && maps.activeTariff)
    || maps.ownership.tariffs.reduce((match,item) => item.category === metadata.category ? item : match, null)
    || maps.activeTariff;
  return { cost: chargeEstimatedCost(charge, tariff, metadata), tariff, metadata, source: metadata.free ? "free" : metadata.manualCost != null ? "manual" : tariff ? tariff.model : "none" };
}

export function upsertJourneyLabel(value, id, kind, label = "") {
  const current = validateOwnershipMetadata(value), cleanId = text(id, 160);
  const previous = current.journeyLabels.find((item) => item.id === cleanId) || {};
  const next = current.journeyLabels.filter((item) => item.id !== cleanId);
  if (cleanId && allowedJourneyKinds.has(kind)) next.push({ ...previous, id: cleanId, kind, label: text(label) });
  return validateOwnershipMetadata({ ...current, journeyLabels: next });
}

export function upsertJourneyDetails(value, id, details = {}) {
  const current = validateOwnershipMetadata(value), cleanId = text(id, 160), previous = current.journeyLabels.find((item) => item.id === cleanId) || { id: cleanId, kind: "personal", label: "" };
  const next = current.journeyLabels.filter((item) => item.id !== cleanId);
  if (cleanId) next.push({ ...previous, origin: text(details.origin, 120), destination: text(details.destination, 120), purpose: text(details.purpose, 160), comment: text(details.comment, 500) });
  return validateOwnershipMetadata({ ...current, journeyLabels: next });
}

export function upsertChargeCategory(value, id, category, label = "") {
  const current = validateOwnershipMetadata(value), cleanId = text(id, 160);
  const previous = current.chargeCategories.find((item) => item.id === cleanId) || {};
  const next = current.chargeCategories.filter((item) => item.id !== cleanId);
  if (cleanId && allowedChargeCategories.has(category)) next.push({ ...previous, id: cleanId, category, label: text(label) });
  return validateOwnershipMetadata({ ...current, chargeCategories: next });
}

export function upsertChargeCost(value, id, details = {}) {
  const current = validateOwnershipMetadata(value), cleanId = text(id, 160), previous = current.chargeCategories.find((item) => item.id === cleanId) || { id: cleanId, category: "public", label: "" };
  const next = current.chargeCategories.filter((item) => item.id !== cleanId), manualCost = parseChargeAmount(details.manualCost, 100_000);
  if (Number.isNaN(manualCost)) return current;
  if (cleanId) next.push({ ...previous, free: Boolean(details.free), manualCost: Number.isFinite(manualCost) ? manualCost : null, tariffId: text(details.tariffId, 80) });
  return validateOwnershipMetadata({ ...current, chargeCategories: next });
}

export function upsertReminder(value, reminder) {
  const current = validateOwnershipMetadata(value), id = text(reminder?.id, 80) || `reminder-${Date.now().toString(36)}`;
  return validateOwnershipMetadata({ ...current, reminders: [...current.reminders.filter((item) => item.id !== id), { ...reminder, id }] });
}

export function removeReminder(value, id) {
  const current = validateOwnershipMetadata(value);
  return validateOwnershipMetadata({ ...current, reminders: current.reminders.filter((item) => item.id !== id) });
}
