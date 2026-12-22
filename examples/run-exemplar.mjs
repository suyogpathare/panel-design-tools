// Rebuilds examples/mcmicro-exemplar-001/ by running MCMICRO exemplar-001's
// antibody list through AbScout, Methods Writer and MITI Checker, exactly as a
// user would in the browser. Run: node examples/run-exemplar.mjs
import { writeFile, readFile } from "node:fs/promises";
import { open, BASE } from "../tests/browser.mjs";

const OUT = new URL("./mcmicro-exemplar-001/", import.meta.url).pathname;
const src = await (await fetch("https://mcmicro.s3.amazonaws.com/exemplars/001/exemplar-001/markers.csv")).text();
const markers = src.trim().split("\n").slice(1).map((l) => l.split(",")[2])
  .filter((m) => !/^DNA_|^AF\d|_background$/.test(m));
console.log(markers.length, "antibody targets:", markers.join(", "));

const { browser, context, errors } = await open();
const save = async (page, sel, name) => {
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click(sel)]);
  const text = await readFile(await dl.path(), "utf8");
  await writeFile(OUT + name, text);
  return text;
};
const p = await context.newPage();
await p.goto(BASE + "/abscout/");
await p.evaluate(() => { document.getElementById("panel").open = true; document.getElementById("pb-add").open = true; });
await p.selectOption("#pb-platform", "cyclic");
await p.selectOption("#pb-species", "Human");
await p.fill("#pb-list", ["DAPI", ...markers].join(", "));
await p.click("#pb-suggest");
await p.waitForFunction(() => {
  const s = document.getElementById("pb-suggestions").textContent;
  return !/Searching/.test(s) && s.length > 20;
}, null, { timeout: 900_000 });
const status = (await p.textContent("#pb-status")).replace(/\s+/g, " ").trim();
if (await p.$("#pb-addall")) await p.click("#pb-addall");
await p.waitForTimeout(2000);
const panelCsv = await save(p, "#panel-csv", "abscout-panel.csv");
const flags = (await p.innerText("#panel-flags")).replace(/\s+/g, " ").trim();

const m = await context.newPage();
await m.goto(BASE + "/methods/");
await m.click("#abs-import");
await m.waitForTimeout(1000);
const imported = (await m.textContent("#abs-flash")).trim();
await save(m, "#csv", "methods-writer.csv");
const markersOut = await save(m, "#mcmicro", "markers.csv");

const c = await context.newPage();
await c.goto(BASE + "/miti-check/");
await c.waitForTimeout(1000);
await c.click("#from-mw");
await c.waitForTimeout(1500);
const miti = (await c.innerText("#results")).trim();
await writeFile(OUT + "miti-check.txt", miti + "\n");

await writeFile(OUT + "run-log.txt", [
  `Source: MCMICRO exemplar-001 markers.csv, ${markers.length} antibody targets`,
  `AbScout: ${status}`, `AbScout flags: ${flags}`, `Methods Writer: ${imported}`,
  `markers.csv rows: ${markersOut.trim().split("\n").length - 1}`,
  `MITI Checker: ${miti.split("\n").filter((l) => /errors|warnings|columns present|^ERROR|^WARN/.test(l)).join(" / ")}`,
  `Page errors: ${errors.length ? errors.join(" | ") : "none"}`, "",
].join("\n"));
// A readable table of the picks, for the example's README.
const parse = (line) => [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((x) => (x[1] ?? x[2] ?? "").replace(/""/g, '"'));
const lines = panelCsv.trim().split("\n").filter((l) => !l.startsWith("#"));
const head = parse(lines[0]); const col = (r, k) => r[head.indexOf(k)] || "";
const table = ["| Cycle | Channel | Asked for | Gene | Clone | Vendor and catalog | Conjugate | RRID |", "|---|---|---|---|---|---|---|---|",
  ...lines.slice(1).map(parse).map((r) => `| ${col(r, "round")} | ${col(r, "channel")} | ${col(r, "target")} | ${col(r, "gene")} | ${col(r, "clone") || "none"} | ${col(r, "vendor")} ${col(r, "catalog")} | ${col(r, "conjugate") || "unconjugated"} | ${col(r, "rrid")} |`)];
await writeFile(OUT + "picks.md", table.join("\n") + "\n");
console.log(status, "\n", imported, "\nerrors:", errors.length);
await browser.close();
