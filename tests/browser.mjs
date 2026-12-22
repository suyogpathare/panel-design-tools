// Serves ./public to a headless browser without a server: pages come from disk,
// /api/* goes to src/worker.js, and data files that are built rather than
// committed (gene lists, knockout index, dye spectra) come from the live site.
import { chromium } from "playwright";
import { readFile, stat } from "node:fs/promises";
import { extname, join } from "node:path";
import worker from "../src/worker.js";

export const BASE = "https://tools.test";
const ROOT = new URL("../public/", import.meta.url).pathname;
const LIVE = "https://suyogpathare.com";
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml" };

async function local(path) {
  let file = join(ROOT, decodeURIComponent(path));
  try { if ((await stat(file)).isDirectory()) file = join(file, "index.html"); return { file, body: await readFile(file) }; }
  catch { return null; }
}

export async function open() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 900 } });
  const errors = [];
  await context.route(BASE + "/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.startsWith("/api/")) {
      const res = await worker.fetch(new Request(url), {}, null);
      return route.fulfill({ status: res.status, contentType: "application/json", body: Buffer.from(await res.arrayBuffer()) });
    }
    const hit = await local(url.pathname);
    if (hit) return route.fulfill({ status: 200, contentType: TYPES[extname(hit.file)] || "application/octet-stream", body: hit.body });
    if (url.pathname.startsWith("/data/")) {
      const res = await fetch(LIVE + url.pathname);
      return route.fulfill({ status: res.status, contentType: "application/json", body: Buffer.from(await res.arrayBuffer()) });
    }
    return route.fulfill({ status: 404, body: "not found" });
  });
  context.on("page", (p) => {
    p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
    p.on("console", (m) => m.type() === "error" && errors.push(`${p.url()}: ${m.text()}`));
  });
  return { browser, context, errors };
}
