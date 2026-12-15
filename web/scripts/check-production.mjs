import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";

const root = process.argv[2] || "web/dist";
const files = await readdir(root, { recursive: true });
const html = await readFile(join(root, "index.html"), "utf8");
assert(!html.includes("frame-src 'none'"), "Unexpected staging policy");
assert(files.includes("recovery.html"));
const entry = html.match(/src="\.\/(assets\/app-[\w-]+\.js)"/)?.[1];
assert(entry, "Missing application entry");
const app = await readFile(join(root, entry), "utf8");
assert(app.includes("3.0.5") && !app.includes("3.0.5-rc.") && !app.includes("3.0.5-beta."));
assert(app.includes("https://www.googleapis.com/auth/drive.file"));
assert(app.includes("https://ko-fi.com/mpinto"));
const ids = new Set(app.match(/[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com/g));
assert.equal(ids.size, 1, "Missing or ambiguous public OAuth client");
// Fingerprint of the client served by the verified 2.8 production deployment.
assert.equal(createHash("sha256").update([...ids][0]).digest("hex"), "02aae617804f95a0d21a31b4ac978571afa33ff824f5f21430b7572286736052");
console.log("Production entry, public Drive client, scope, recovery and support link verified.");
