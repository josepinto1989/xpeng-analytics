const XPENG_G6_2024_SOURCE = "https://s-cdn.xpeng.com/commoncms/prod/2025-05-21/206396d2a8934ed588fbd6218d333533.pdf#page=3";
const XPENG_G6_2025_SOURCE = "https://s-cdn.xpeng.com/commoncms/prod/2026-02-17/1e59f0f585b946bab92a490f63db1d8c.pdf#page=3";
const XPENG_G9_2024_SOURCE = "https://s-cdn.xpeng.com/commoncms/prod/2025-05-21/c4e7464cd68c4ca892e2b8b6feab7c87.pdf#page=3";
const XPENG_G9_2025_SOURCE = "https://s-cdn.xpeng.com/commoncms/prod/2026-02-17/29c223a7813c40d5976fd1717282436a.pdf#page=3";
const XPENG_P7_SOURCE = "https://store.xpeng.com/de/configurator/p7";
const XPENG_DK_CAPACITIES = "https://www.xpeng.com/dk/news/01939dfe1a04930995738a0282fe0164";

const originalGrossReference = { grossSourceUrl: XPENG_DK_CAPACITIES, grossMarket: "DK" };
const firstG6 = { model: "G6", generation: "2024", sourceUrl: XPENG_G6_2024_SOURCE, ...originalGrossReference };
const secondG6 = { model: "G6", generation: "2025 facelift", sourceUrl: XPENG_G6_2025_SOURCE };
const firstG9 = { model: "G9", generation: "2024", sourceUrl: XPENG_G9_2024_SOURCE, ...originalGrossReference };
const secondG9 = { model: "G9", generation: "2025 facelift", sourceUrl: XPENG_G9_2025_SOURCE };
const p7 = { model: "P7", generation: "2024", sourceUrl: XPENG_P7_SOURCE, ...originalGrossReference };

export const VEHICLE_VARIANTS = [
  { ...firstG6, id: "g6-2024-standard", sprintSeconds: 6.9, variant: "RWD Standard Range", chemistry: "LFP", usableCapacityKwh: 66, grossCapacityKwh: 68, dcPowerKw: 215 },
  { ...firstG6, id: "g6-2024-long", sprintSeconds: 6.7, variant: "RWD Long Range", chemistry: "NCM", usableCapacityKwh: 87.5, grossCapacityKwh: 91, dcPowerKw: 280 },
  { ...firstG6, id: "g6-2024-performance", sprintSeconds: 4.1, variant: "AWD Performance", chemistry: "NCM", usableCapacityKwh: 87.5, grossCapacityKwh: 91, dcPowerKw: 280 },
  { ...secondG6, id: "g6-2025-standard", sprintSeconds: 6.9, variant: "RWD Standard Range", chemistry: "LFP", usableCapacityKwh: 67.8, grossCapacityKwh: 68.5, dcPowerKw: 382 },
  { ...secondG6, id: "g6-2025-long", sprintSeconds: 6.7, variant: "RWD Long Range", chemistry: "LFP", usableCapacityKwh: 80, grossCapacityKwh: 80.8, dcPowerKw: 451 },
  { ...secondG6, id: "g6-2025-performance", sprintSeconds: 4.1, variant: "AWD Performance", chemistry: "LFP", usableCapacityKwh: 80, grossCapacityKwh: 80.8, dcPowerKw: 451 },
  { ...firstG9, id: "g9-2024-standard", sprintSeconds: 6.4, variant: "RWD Standard Range", chemistry: "LFP", usableCapacityKwh: 75.8, grossCapacityKwh: 78.2, dcPowerKw: 260 },
  { ...firstG9, id: "g9-2024-long", sprintSeconds: 6.4, variant: "RWD Long Range", chemistry: "NCM", usableCapacityKwh: 93.1, grossCapacityKwh: 98, dcPowerKw: 300 },
  { ...firstG9, id: "g9-2024-performance", sprintSeconds: 3.9, variant: "AWD Performance", chemistry: "NCM", usableCapacityKwh: 93.1, grossCapacityKwh: 98, dcPowerKw: 300 },
  { ...secondG9, id: "g9-2025-standard", sprintSeconds: 6.6, variant: "RWD Standard Range", chemistry: "LFP", usableCapacityKwh: 78.2, grossCapacityKwh: 79, dcPowerKw: 445 },
  { ...secondG9, id: "g9-2025-long", sprintSeconds: 6.4, variant: "RWD Long Range", chemistry: "LFP", usableCapacityKwh: 92.2, grossCapacityKwh: 93.1 },
  { ...secondG9, id: "g9-2025-performance", sprintSeconds: 4.2, variant: "AWD Performance", chemistry: "LFP", usableCapacityKwh: 92.2, grossCapacityKwh: 93.1, dcPowerKw: 525 },
  { ...p7, id: "p7-2024-long", sprintSeconds: 6.7, variant: "RWD Long Range", chemistry: "NCM", usableCapacityKwh: 82.7, grossCapacityKwh: 86.2, dcPowerKw: 175 },
  { ...p7, id: "p7-2024-performance", sprintSeconds: 4.1, variant: "AWD Performance", chemistry: "NCM", usableCapacityKwh: 82.7, grossCapacityKwh: 86.2, dcPowerKw: 175 },
].map((item) => ({ ...item, acPowerKw: 11, referenceMarket: "DE", referenceCapacityKind: "usable" }));

export const vehicleVariant = (id) => VEHICLE_VARIANTS.find((item) => item.id === id) || null;

export function resolvedVehicleProfile(profile) {
  const selected = vehicleVariant(profile?.variantId);
  if (selected) return { ...selected, sourceKind: "official" };
  const usableCapacityKwh = Number(profile?.usableCapacityKwh);
  if (profile?.variantId === "custom" && Number.isFinite(usableCapacityKwh) && usableCapacityKwh >= 20 && usableCapacityKwh <= 200) {
    return { id: "custom", model: String(profile?.customModel || "XPENG").trim().slice(0, 60) || "XPENG", generation: "", variant: "", chemistry: "", usableCapacityKwh, sourceUrl: "", sourceKind: "owner" };
  }
  return null;
}

export function vehicleProfileLabel(profile) {
  const resolved = resolvedVehicleProfile(profile);
  if (!resolved) return "";
  return [resolved.model, resolved.generation, resolved.variant].filter(Boolean).join(" · ");
}
