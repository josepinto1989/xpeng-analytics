// Run from web/ after a beta-channel build, with the same optional XPENG_PLAYWRIGHT as test:browser.
// XPENG_RC1_DIST compares a first build. XPENG_CONTRAST_SYNTHETIC_ZIP replays the
// audit's synthetic 45 journeys instead of the generated five-day fixture.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { isolatedPage, launchBrowser, url } from "./rc2-browser.mjs";
import { fixture } from "./synthetic-vehicle-fixture.mjs";

const output = resolve(process.env.XPENG_CONTRAST_OUTPUT || "../tmp/rc2-contrast");
const days = [[59, 80], [42, 80], [12, 30], [3, 50], [0, 45]];
const files = process.env.XPENG_CONTRAST_SYNTHETIC_ZIP || days.map(([ago, speed]) => ({
  name: `synthetic-${ago}.zip`, mimeType: "application/zip",
  buffer: fixture(speed, 42, Date.UTC(2026, 11, 12 - ago, 8) / 1000, { chargeSeconds: 650 }),
}));
const samples = [];
const primary = {
  period: ".period-bar > span",
  subtitle: ".dashboard-topbar p",
  adverse: ".cockpit-kpis article:nth-child(2) em.is-negative",
  noComparison: ".cockpit-kpis article:nth-child(3) em",
  pressure: ".vehicle-pulse > button:first-of-type > small",
};
const previous = process.env.XPENG_RC1_DIST;

function luminance(rgb) {
  const [r, g, b] = rgb.map((byte) => byte / 255)
    .map((c) => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
}
const hex = (rgb) => "#" + rgb.map((c) => c.toString(16).padStart(2, "0")).join("");

// Use the dominant background inside each text box so the cockpit gradient,
// translucent surfaces and hover states are included. Never sample antialiased glyphs
// as foreground. Normal text is opaque, and disabled controls are recorded separately.
async function measure(page, build, theme, state, selectors) {
  await page.evaluate(() => document.fonts.ready);
  const image = await page.screenshot({
    fullPage: true, animations: "disabled", path: resolve(output, `${build}-${theme}-${state}.png`),
  });
  const readings = await page.evaluate(async ({ png, selectors }) => {
    const bytes = Uint8Array.from(atob(png), (c) => c.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d", { willReadFrequently: true });
    ctx.drawImage(bitmap, 0, 0);
    return Object.entries(selectors).map(([name, selector]) => {
      const element = document.querySelector(selector);
      if (!element || !element.checkVisibility() || !element.textContent.trim()) throw Error("Missing " + name);
      const style = getComputedStyle(element);
      const outline = name === "focusOutline";
      if (outline && (style.outlineStyle === "none" || !element.matches(":focus-visible"))) throw Error("No keyboard focus");
      const color = outline ? style.outlineColor : style.color;
      if (!color.startsWith("rgb(")) throw Error("Expected opaque sRGB for " + name + " " + color);
      const rect = element.getBoundingClientRect();
      const left = Math.round(rect.left + scrollX);
      const top = Math.round(rect.top + scrollY);
      const pixels = ctx.getImageData(left, top, Math.round(rect.width), Math.round(rect.height)).data;
      const counts = new Map();
      for (let i = 0; i < pixels.length; i += 4) {
        const key = pixels[i] << 16 | pixels[i + 1] << 8 | pixels[i + 2];
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      const [dominant] = [...counts].sort((a, b) => b[1] - a[1])[0];
      const bg = [dominant >> 16, dominant >> 8 & 255, dominant & 255];
      return { name, fg: color.match(/\d+/g).map(Number), bg, font: style.fontSize, opacity: +style.opacity };
    });
  }, { png: image.toString("base64"), selectors });
  for (const { name, fg, bg, font, opacity } of readings) {
    const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => x - y);
    const disabled = name === "inactive";
    if (!disabled) assert.equal(opacity, 1, name);
    samples.push({
      build, theme, state, name, font, foreground: hex(fg), background: hex(bg), opacity,
      ratio: disabled ? null : (b + .05) / (a + .05),
      minimum: disabled ? null : name === "focusOutline" ? 3 : 4.5,
    });
  }
}

async function inspect(browser, build, theme, dist) {
  const page = await isolatedPage(browser, {
    colorScheme: theme, reducedMotion: "reduce", viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1,
  }, dist);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const capture = (state, selectors) => measure(page, build, theme, state, selectors);
  await page.goto(url);
  await button("Skip").click();
  if (await page.locator("html").getAttribute("data-theme") !== theme) {
    await button(`Enable ${theme} theme`).click();
  }
  await page.waitForFunction(() => document.querySelector("#xpeng-files")?.disabled === false);
  const upload = page.locator("#xpeng-files");
  await upload.setInputFiles({ name: "invalid.zip", mimeType: "application/zip", buffer: Buffer.from("invalid") });
  await page.locator(".error-message[role=alert]").waitFor();
  await capture("error", {
    errorStatus: ".upload-heading strong", duplicateZipError: ".error-message",
    ...(await page.locator("button:disabled").count() ? { inactive: "button:disabled" } : {}),
  });
  await upload.setInputFiles(files);
  await page.locator(".simple-experience .recharts-legend-item-text").first().waitFor();
  assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
  await capture("simple", {
    period: primary.period, normal: ".period-bar > button:first-of-type",
    selected: ".period-bar > button.is-active", legend: ".simple-experience .recharts-legend-item-text",
  });
  await button("Advanced").click();
  await page.mouse.move(0, 0);
  await page.locator(".cockpit-main-grid .recharts-legend-item-text").first().waitFor();
  assert.equal(await page.locator(primary.noComparison).innerText(), "No comparable period");
  await capture("cockpit", {
    ...primary, distance: ".cockpit-kpis article:first-child em",
    legendDistance: ".cockpit-main-grid li:first-child .recharts-legend-item-text",
    legendConsumption: ".cockpit-main-grid li:nth-child(2) .recharts-legend-item-text",
  });
  await button("7 days").hover();
  await capture("hover", { hover: ".period-bar > button:hover" });
  await page.mouse.move(0, 0);
  await button("7 days").focus();
  await page.keyboard.press("Tab");
  await capture("focus", { focusText: ".period-bar button:focus-visible", focusOutline: ".period-bar button:focus-visible" });
  await page.locator(".cockpit-main-grid [role=application]").first().press("ArrowRight");
  await page.locator(".cockpit-main-grid .recharts-tooltip-item").first().waitFor();
  await capture("tooltip", {
    tooltipLabel: ".cockpit-main-grid .recharts-tooltip-label",
    tooltipDistance: ".cockpit-main-grid .recharts-tooltip-item:first-child",
    tooltipConsumption: ".cockpit-main-grid .recharts-tooltip-item:nth-child(2)",
  });
  await button("7 days").click();
  await capture("week", { favourable: ".cockpit-kpis article:nth-child(2) em.is-positive" });
  await page.context().close();
}

await mkdir(output, { recursive: true });
const browser = await launchBrowser();
try {
  for (const theme of ["light", "dark"]) {
    if (previous) await inspect(browser, "rc1", theme, previous);
    await inspect(browser, "rc2", theme);
  }
  await writeFile(resolve(output, "contrast.json"), JSON.stringify({ browser: browser.version(), samples }, null, 2));
  console.table(samples.map(({ build, theme, name, foreground, background, ratio }) =>
    ({ build, theme, name, foreground, background, ratio: ratio?.toFixed(2) || "inactive" })));
  // The duplicate ZIP notice (P2, item 15) is outside the five release fixes.
  // Keep the failure visible and guard against any further loss of contrast.
  const failed = samples.filter((r) => r.build === "rc2" && r.minimum && r.ratio < r.minimum);
  const duplicate = failed.find((r) => r.theme === "light" && r.name === "duplicateZipError");
  if (duplicate) {
    console.warn("Known P2 #15: duplicate ZIP notice below 4.5:1", duplicate.ratio);
    const before = samples.find((r) => r.build === "rc1" && r.theme === "light" && r.name === duplicate.name);
    assert.ok(duplicate.ratio >= (before?.ratio ?? 1.44));
    failed.splice(failed.indexOf(duplicate), 1);
  }
  assert.deepEqual(failed, []);
  for (const before of samples.filter((r) => r.build === "rc1" && r.theme === "dark" && r.state === "cockpit" && r.name in primary)) {
    const after = samples.find((r) => r.build === "rc2" && r.theme === "dark" && r.state === "cockpit" && r.name === before.name);
    assert.equal(after.foreground, before.foreground, before.name);
  }
} finally {
  await browser.close();
}
