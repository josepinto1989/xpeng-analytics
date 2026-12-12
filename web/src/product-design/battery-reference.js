export function compareUsableCapacity(profile, assessment) {
  const estimate = assessment?.capacityMedianKwh;
  const estimatedKwh = Number.isFinite(estimate) && estimate > 0 ? estimate : null;
  const usable = profile?.usableCapacityKwh;
  const referenceKwh = profile?.sourceKind === "official" && profile.referenceCapacityKind === "usable"
    && profile.sourceUrl && Number.isFinite(usable) && usable > 0 ? usable : null;
  const differenceKwh = referenceKwh !== null && estimatedKwh !== null ? estimatedKwh - referenceKwh : null;
  return {
    referenceKwh,
    estimatedKwh,
    differenceKwh,
    differencePct: differenceKwh === null ? null : differenceKwh / referenceKwh * 100,
    referenceSharePct: differenceKwh === null ? null : estimatedKwh / referenceKwh * 100,
  };
}
