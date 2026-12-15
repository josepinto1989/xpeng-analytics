import { defaultLocale, translations } from "../src/i18n.js";

if (defaultLocale() !== "en") throw new Error("English must be the default locale");

const requiredLocales = ["pt-PT", "en"];
const referenceKeys = Object.keys(translations[requiredLocales[0]]).sort();
for (const locale of requiredLocales) {
  if (!translations[locale]) throw new Error(`Missing required locale: ${locale}`);
  for (const [code, key] of [["vehicle_mismatch", "vehicleMismatch"], ["persistent_history_conflict", "historyConflict"]]) {
    const message = translations[locale]["error_" + code];
    if (!message || message !== translations[locale][key]) throw new Error("Untranslated dashboard alert " + locale + "." + code);
  }
  const keys = Object.keys(translations[locale]).sort();
  if (JSON.stringify(keys) !== JSON.stringify(referenceKeys)) {
    const missing = referenceKeys.filter((key) => !keys.includes(key));
    const extra = keys.filter((key) => !referenceKeys.includes(key));
    throw new Error(`${locale} translation mismatch; missing=${missing.join(",")} extra=${extra.join(",")}`);
  }
  for (const key of keys) {
    if (!String(translations[locale][key]).trim()) throw new Error(`Empty translation: ${locale}.${key}`);
  }
  if (translations[locale].driveBackupMissing === translations[locale].driveNoBackup) {
    throw new Error(`${locale} must distinguish an empty backup state from a missing-backup error`);
  }
}

console.log(`Translation parity passed (${requiredLocales.join(", ")}; ${referenceKeys.length} keys).`);
