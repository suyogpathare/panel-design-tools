// The full path a user takes: AbScout search -> panel suggestions -> Methods
// Writer import -> CSV and MCMICRO markers.csv -> MITI Checker. Runs the pages in
// ./public with the API from src/worker.js.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { open, BASE } from "./browser.mjs";

let browser, context, errors;
before(async () => ({ browser, context, errors } = await open()));
after(async () => browser?.close());
const text = async (page, sel) => (await page.textContent(sel)).replace(/\s+/g, " ").trim();
const download = async (page, sel) => {
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click(sel)]);
  return readFile(await dl.path(), "utf8");
};

test("AbScout single search shows results", { timeout: 120_000 }, async () => {
  const p = await context.newPage();
  await p.goto(BASE + "/abscout/");
  await p.fill("#q", "CD8A");
  await p.press("#q", "Enter");
  await p.waitForFunction(() => document.querySelectorAll("#grows tr, #rows tr").length > 0, null, { timeout: 90_000 });
});

test("AbScout does not execute markup typed into the search box", { timeout: 120_000 }, async () => {
  const p = await context.newPage();
  let fired = false;
  p.on("dialog", (d) => { fired = true; d.dismiss(); });
  await p.goto(BASE + "/abscout/");
  await p.fill("#q", "<img src=x onerror=alert(1)>");
  await p.press("#q", "Enter");
  await p.waitForTimeout(5000);
  assert.equal(fired, false);
  assert.equal(await p.$('img[src="x"]'), null);
});

test("panel -> Methods Writer -> markers.csv -> MITI Checker", { timeout: 600_000 }, async () => {
  const p = await context.newPage();
  await p.goto(BASE + "/abscout/");
  await p.evaluate(() => { document.getElementById("panel").open = true; document.getElementById("pb-add").open = true; });
  await p.fill("#pb-list", "CD3E, CD8A, PD-L1, FOXP3, PanCK, DAPI");
  await p.click("#pb-suggest");
  await p.waitForFunction(() => {
    const s = document.getElementById("pb-suggestions").textContent;
    return !/Searching/.test(s) && s.length > 20;
  }, null, { timeout: 480_000 });
  const suggestions = await text(p, "#pb-suggestions");
  assert.match(suggestions, /Nuclear stain, not an antibody/, "DAPI should be treated as a stain");
  await p.click("#pb-addall");
  await p.waitForTimeout(1500);
  const rows = await p.evaluate(() => document.querySelectorAll("#panel-rows tr").length);
  assert.equal(rows, 5, "five antibodies in the panel (DAPI is not one)");
  const panelCsv = await download(p, "#panel-csv");
  assert.ok(panelCsv.split("\n").length >= 6);

  const m = await context.newPage();
  await m.goto(BASE + "/methods/");
  await m.click("#abs-import");
  await m.waitForTimeout(800);
  assert.equal(await m.evaluate(() => document.querySelectorAll("#abs-rows tr").length), 5);
  assert.match(await text(m, "#abs-flash"), /Imported 5 antibodies/);
  const markers = (await download(m, "#mcmicro")).trim().split("\n");
  assert.equal(markers[0], "channel_number,cycle_number,marker_name");
  assert.equal(markers.length, 6);
  for (const line of markers.slice(1)) assert.match(line, /^\d+,\d+,[^,]+$/);
  const cycles = markers.slice(1).map((l) => +l.split(",")[1]);
  assert.deepEqual(cycles, [...cycles].sort((a, b) => a - b), "markers.csv rows follow cycle order");

  const c = await context.newPage();
  await c.goto(BASE + "/miti-check/");
  await c.waitForTimeout(1000);
  await c.click("#from-mw");
  await c.waitForTimeout(1000);
  assert.ok((await text(c, "#results")).length > 50, "checker produced a report");
});

test("no page errors on any tool page", { timeout: 120_000 }, async () => {
  for (const path of ["/", "/abscout/", "/panelscout/", "/methods/", "/miti-check/"]) {
    const p = await context.newPage();
    await p.goto(BASE + path);
    await p.waitForTimeout(1500);
    await p.close();
  }
  assert.deepEqual(errors, []);
});
