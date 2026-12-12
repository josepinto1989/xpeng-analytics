import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { spawn } from "node:child_process";

const root = new URL("../", import.meta.url);
const files = [
  "design-lab/index.html", "design-lab/lab.css", "design-lab/lab.js", "design-lab/demo-data.js", "design-lab/views.js",
  "design-lab/owner-experiments.html", "design-lab/owner-experiments.css", "design-lab/owner-experiments.js",
  "web/src/charging-calculator.js", "web/src/dashboard-metrics.js", "web/src/units.js",
  "web/src/monthly-summary.js",
  "web/public/assets/xpeng-analytics-mark-96.png", "web/public/assets/replay/generic-suv-body.png",
];
const allowed = new Set(files.map((file) => "/" + file));
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".jpg": "image/jpeg" };
const port = Number(process.env.XPENG_DESIGN_LAB_PORT ?? 4196);
const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://127.0.0.1");
  if (pathname === "/") { res.writeHead(302, { Location: "/design-lab/" }).end(); return; }
  const path = pathname === "/design-lab/" ? "/design-lab/index.html" : pathname;
  const evidence = /^\/design-lab\/evidence\/[a-z\d-]+\.jpg$/.test(path);
  if (!allowed.has(path) && !evidence) { res.writeHead(404).end(); return; }
  try {
    const bytes = await readFile(new URL(path.slice(1), root));
    res.writeHead(200, {
      "Content-Type": types[extname(path)],
      "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'self'; connect-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; object-src 'none'; form-action 'none'; base-uri 'none'",
      "X-Content-Type-Options": "nosniff",
    }).end(bytes);
  } catch { res.writeHead(404).end(); }
});
const url = `http://127.0.0.1:${port}/design-lab/`;
server.on("error", (error) => {
  if (error.code === "EADDRINUSE") console.error(`A porta ${port} já está em uso. Se o estudo estiver aberto, visita ${url}`);
  else console.error(error.message);
  process.exitCode = 1;
});
server.listen(port, "127.0.0.1", () => {
  console.log(`XPENG Design Lab · ${url}`);
  if (process.argv.includes("--open") && process.platform === "win32") {
    const opener = spawn("explorer.exe", [url], { detached: true, stdio: "ignore" });
    opener.on("error", () => console.log(`Abre este endereço no navegador: ${url}`));
    opener.unref();
  }
});
