import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

// Serve the local build in a fresh context. No HTTP listener, Google account or Pages storage.
const { chromium } = createRequire(import.meta.url)(process.env.XPENG_PLAYWRIGHT || "playwright");
const defaultDist = resolve(dirname(fileURLToPath(import.meta.url)), "../dist");
export const url = "http://127.0.0.1:4174/";

export async function launchBrowser() {
  return chromium.launch({
    executablePath: process.env.XPENG_CHROME_PATH || undefined,
    args: ["--disable-background-networking", "--disable-sync"],
  });
}

export async function isolatedPage(browser, options = {}, dist = process.env.XPENG_DIST || defaultDist) {
  const root = resolve(dist);
  if (!existsSync(resolve(root, "index.html"))) throw new Error(`Build the web app first: ${root}`);
  const context = await browser.newContext({ ...options, serviceWorkers: "block" });
  await context.route("**/*", (route) => {
    const request = route.request().url();
    // WebKit exposes same-origin blob reads to request interception.
    if (request.startsWith("blob:" + url)) return route.continue();
    if (!request.startsWith(url)) return route.abort();
    const path = resolve(root, decodeURIComponent(new URL(request).pathname.slice(1)) || "index.html");
    if (!path.startsWith(root + sep) || !existsSync(path)) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ path });
  });
  return context.newPage();
}
