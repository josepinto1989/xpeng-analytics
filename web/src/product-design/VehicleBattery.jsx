import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { validateOwnershipMetadata } from "../ownership-metadata.js";
import { VEHICLE_VARIANTS, resolvedVehicleProfile, vehicleVariant } from "../vehicle-catalog.js";
import { Button, Metric, Surface } from "./Primitives.jsx";
import { compareUsableCapacity } from "./battery-reference.js";
import "./vehicle-battery.css";

const vehicleModels = [...new Set(VEHICLE_VARIANTS.map((item) => item.model))];

function SpecificationLink({ url, market, locale, t, label }) {
  if (!url) return null;
  const region = market && new Intl.DisplayNames(locale, { type: "region" }).of(market);
  return <a className="pd-specification-link" href={url} target="_blank" rel="noreferrer">
    {label || t("officialSpecification")}{region && ` · ${region}`} <span aria-hidden="true">↗</span>
  </a>;
}

export function VehicleProfileEditor({ ownership, onSave, locale, t, focusRequested }) {
  const value = useMemo(() => validateOwnershipMetadata(ownership), [ownership]);
  const { variantId, customModel, usableCapacityKwh } = value.vehicleProfile;
  const initialChoice = variantId === "custom" || vehicleVariant(variantId) ? variantId : "";
  const [choice, setChoice] = useState(initialChoice);
  const [name, setName] = useState(customModel);
  const [capacity, setCapacity] = useState(() => usableCapacityKwh == null ? "" : String(usableCapacityKwh));
  const selectRef = useRef(null);
  const heading = useId();
  const help = useId();
  useEffect(() => {
    setChoice(initialChoice);
    setName(customModel);
    setCapacity(usableCapacityKwh == null ? "" : String(usableCapacityKwh));
  }, [initialChoice, customModel, usableCapacityKwh]);
  useEffect(() => {
    if (!focusRequested) return;
    const frame = requestAnimationFrame(() => selectRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [focusRequested]);

  const selected = vehicleVariant(choice);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const withUnit = (amount, unit) => `${number.format(amount)} ${unit}`;
  const parsedCapacity = Number(capacity.trim().replace(",", "."));
  const validCapacity = Number.isFinite(parsedCapacity) && parsedCapacity >= 20 && parsedCapacity <= 200;
  const commit = (profile) => onSave?.(validateOwnershipMetadata({ ...value, vehicleProfile: profile }));
  const select = (next) => {
    setChoice(next);
    if (next !== "custom") commit({ variantId: next });
  };
  const saveCustom = (event) => {
    event.preventDefault();
    if (validCapacity) commit({ variantId: "custom", customModel: name, usableCapacityKwh: parsedCapacity });
  };

  return <section className="pd-vehicle-settings" aria-labelledby={heading}>
    <h3 id={heading}>{t("productVehicleSettings")}</h3>
    <p id={help} className="pd-context">{t("productVehicleSettingsHelp")}</p>
    <label>{t("vehicleProfile")}
      <select className="pd-input" ref={selectRef} value={choice} aria-describedby={help} onChange={(event) => select(event.target.value)}>
        <option value="">{t("selectVehicleVersion")}</option>
        {vehicleModels.map((model) => <optgroup key={model} label={`XPENG ${model}`}>
          {VEHICLE_VARIANTS.filter((item) => item.model === model).map((item) => <option key={item.id} value={item.id}>
            {item.generation} · {item.variant} · {withUnit(item.usableCapacityKwh, "kWh")}
          </option>)}
        </optgroup>)}
        <option value="custom">{t("customVehicleVersion")}</option>
      </select>
    </label>
    {selected && <>
      <dl className="pd-vehicle-specs">
        <div><dt>{t("productUsableCapacity")}</dt><dd>{withUnit(selected.usableCapacityKwh, "kWh")}</dd></div>
        {selected.grossCapacityKwh != null && <div><dt>{t("productGrossCapacity")}</dt><dd>{withUnit(selected.grossCapacityKwh, "kWh")}</dd></div>}
        {selected.chemistry && <div><dt>{t("productBatteryChemistry")}</dt><dd>{selected.chemistry}</dd></div>}
        {selected.acPowerKw != null && <div><dt>{t("productAcReference")}</dt><dd>{withUnit(selected.acPowerKw, "kW")}</dd></div>}
        {selected.dcPowerKw != null && <div><dt>{t("productDcReference")}</dt><dd>{withUnit(selected.dcPowerKw, "kW")}</dd></div>}
      </dl>
      <div className="pd-vehicle-sources">
        <SpecificationLink url={selected.sourceUrl} market={selected.referenceMarket} {...{ locale, t }}/>
        <SpecificationLink url={selected.grossSourceUrl} market={selected.grossMarket} label={t("productGrossCapacity")} {...{ locale, t }}/>
      </div>
    </>}
    {choice === "custom" && <form className="pd-vehicle-custom" onSubmit={saveCustom}>
      <label>{t("vehicleModelPlaceholder")}<input className="pd-input" value={name} maxLength={60} onChange={(event) => setName(event.target.value)}/></label>
      <label>{t("productUsableCapacity")} (kWh)<input className="pd-input" value={capacity} inputMode="decimal" onChange={(event) => setCapacity(event.target.value)}/></label>
      <p className="pd-context">{t("productVehicleCustomHelp")}</p>
      <Button type="submit" disabled={!validCapacity}>{t("save")}</Button>
    </form>}
  </section>;
}

export function BatteryCapacityComparison({ vehicleProfile, assessment, locale, t, onConfigure }) {
  const heading = useId();
  const profile = resolvedVehicleProfile(vehicleProfile);
  const { referenceKwh, estimatedKwh, differenceKwh, differencePct, referenceSharePct } = compareUsableCapacity(profile, assessment);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const signed = new Intl.NumberFormat(locale, { maximumFractionDigits: 1, signDisplay: "exceptZero" });
  const formatPct = (value, formatter = number) => value === null ? null : `${formatter.format(value)}%`;
  const scaleMax = Math.max(referenceKwh ?? 0, estimatedKwh ?? 0, 1);
  const rows = [
    { key: "reference", label: t("productCapacityReference"), value: referenceKwh },
    { key: "estimate", label: t("productCapacityEstimate"), value: estimatedKwh },
  ];

  return <Surface className="pd-capacity-comparison" aria-labelledby={heading}>
    <header className="pd-capacity-heading">
      <div>
        <h2 id={heading}>{t("productCapacityComparison")}</h2>
        {profile && <p className="pd-context">{[profile.model, profile.generation, profile.variant].filter(Boolean).join(" · ")}</p>}
      </div>
      <Button variant="quiet" onClick={onConfigure}>{t(referenceKwh === null ? "selectVehicleVersion" : "productChangeVehicle")} <span aria-hidden="true">→</span></Button>
    </header>
    <dl className="pd-capacity-bars">
      {rows.map(({ key, label, value }) => <div key={key}>
        <dt>{label}</dt><dd>{value !== null ? `${number.format(value)} kWh` : "—"}</dd>
        {value !== null && <dd className="pd-capacity-track" aria-hidden="true">
          <span data-kind={key} style={{ "--capacity-width": `${value / scaleMax * 100}%` }}/>
        </dd>}
      </div>)}
    </dl>
    <dl className="pd-capacity-facts">
      {differenceKwh !== null && <>
        <Metric label={t("productCapacityDifference")} value={signed.format(differenceKwh)} unit=" kWh" note={formatPct(differencePct, signed)}/>
        <Metric label={t("productCapacityShare")} value={formatPct(referenceSharePct)}/>
      </>}
      <Metric label={t("confidence")} value={t(`batteryConfidence_${assessment?.level ?? "insufficient"}`)}/>
      <Metric label={t("qualifiedCharges")} value={number.format(assessment?.sampleCount ?? 0)}/>
    </dl>
    <p className="pd-context">
      {referenceKwh === null && `${t(profile ? "productCapacityNoReference" : "productCapacityPickVehicle")} `}
      {estimatedKwh === null && `${t("productCapacityNoEstimate")} `}
      {t("productCapacityMethod")}
      {differenceKwh > 0 && ` ${t("productCapacityAboveReference")}`}
    </p>
    {referenceKwh !== null && <SpecificationLink url={profile.sourceUrl} market={profile.referenceMarket} {...{ locale, t }}/>}
  </Surface>;
}
