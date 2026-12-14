import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import assert from "node:assert/strict";

const directory = process.argv[2] || "web/dist";
const files = await readdir(directory, { recursive: true, withFileTypes: true });
const html = [];
for (const item of files.filter(item => item.isFile())) {
  const path = join(item.parentPath, item.name);
  if (!/\.(js|html|mjs)$/.test(path)) continue;
  const source = await readFile(path, "utf8");
  assert(!source.includes(".apps.googleusercontent.com"), "Unexpected OAuth client in staging");
  if (item.name.endsWith(".html")) html.push([path, source]);
}
assert(html.some(([path]) => path.endsWith("index.html")));
assert(html.some(([path]) => path.endsWith("recovery.html")));
const policy = "default-src 'self' blob: data:; script-src 'self' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'";
for (const [path, source] of html) {
  assert(/<head>/i.test(source));
  if (!source.includes(policy)) await writeFile(path, source.replace(/<head>/i,
    '<head><meta http-equiv="Content-Security-Policy" content="' + policy + '">'));
}
console.log("Independent staging restricted to local resources. No OAuth ID.");
