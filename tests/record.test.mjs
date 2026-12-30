// MITI Checker's registry comparison: the /api/record lookup against the live
// Antibody Registry, then the page on a small table of details that public papers
// have printed wrongly or left out.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import { open, BASE } from "./browser.mjs";

const rec = async (qs) => (await worker.fetch(new Request("https://tools.test/api/record?" + qs), {}, null)).json();

test("catalog, RRID and clone lookups are exact", async () => {
  const [cat, rrid, clone, none, bad] = await Promise.all([
    rec("catalog=356523"), rec("rrid=RRID:AB_2811053"), rec("clone=SolA15"), rec("clone=KP13&target=CD68"), rec("rrid=nope")]);
  assert.equal(cat.items[0].clone, "MI15");
  assert.deepEqual(rrid.items.map((i) => i.rrid), ["AB_2811053"]);
  assert.ok(clone.items.length && clone.items.every((i) => i.host === "Rat"));
  assert.equal(none.items.length, 0);
  assert.ok(none.similar.includes("KP1"), JSON.stringify(none.similar));
  assert.ok(bad.error);
  // Short clone names are missing from the registry's keyword index.
  assert.ok((await rec("clone=KP1")).items.length >= 10);
});

const HEAD = "Channel ID,Channel Name,Cycle Number,Target name,Antibody Name,RRID identifier,Fluorophore,Clone,Host,Lot,Vendor,Catalog #,Dilution";
const ROWS = [
  "Channel:0:0,DNA,1,DNA,Hoechst,,Hoechst,,,,,,",
  "Channel:0:1,CD138,1,CD138,anti-CD138,,AF647,Syndecan-1,mouse IgG1,L1,BioLegend,356523,1:200",
  "Channel:0:2,Ki67,1,Ki67,anti-Ki67,,eF570,SolA15,mouse IgG1,L1,Thermo Fisher,41-5698-80,1:100",
  "Channel:0:3,CD44,,CD44,anti-CD44,,AF488,,mouse,L1,BD Biosciences,555476,",
  "Channel:0:4,CD68,2,CD68,anti-CD68,,AF555,KP13,,L1,Fluidigm,,1:100",
  "Channel:0:5,CD20,2,CD20,anti-CD20,RRID:AB_11151691,eF660,L26,mouse,L1,eBioscience,50-0202-80,1:400",
  "Channel:0:6,CD57,3,CD57,anti-CD57,RRID:AB_395986,FITC,NK-1,mouse,L1,BD,561906,1:100", // 25-test pack of 555619
  "Channel:0:7,CD4,3,CD4,anti-CD4,RRID:AB_1516770,,SP35,rabbit,L1,Cell Marque,104R,1:100", // sold as 104R-14 to -18
  "Channel:0:8,pTBK1,3,pTBK1,anti-pTBK1,RRID:AB_2943237,AF555,D52C2,rabbit,L1,Cell Signaling Technology,13498S,1:200",
];
let browser, context, errors;
before(async () => ({ browser, context, errors } = await open()));
after(async () => browser?.close());

test("the page flags known problems and leaves a correct row alone", { timeout: 120_000 }, async () => {
  const p = await context.newPage();
  const calls = [];
  p.on("request", (r) => r.url().includes("/api/") && calls.push(r.url()));
  await p.goto(BASE + "/miti-check/");
  await p.setInputFiles("#file", { name: "panel.csv", mimeType: "text/csv", buffer: Buffer.from([HEAD, ...ROWS].join("\n")) });
  await p.waitForSelector("[data-look]");
  assert.equal(calls.length, 0, "nothing is sent before the user asks");
  await p.selectOption("[data-tissue]", "mouse");
  await p.click("[data-look]");
  await p.waitForSelector("[data-look]", { timeout: 90_000 });
  const found = (await p.$$eval(".find li", (li) => li.map((x) => x.textContent.replace(/\s+/g, " ").trim()))).filter((x) => x.startsWith("check this"));
  const has = (re) => assert.ok(found.some((x) => re.test(x)), `${re} not in\n${found.join("\n")}`);
  has(/Clone: "Syndecan-1" looks like a name for the target.*MI15.*row 3/);
  has(/Host: the table says mouse.*rat.*row 4/);
  has(/Clone: is empty.*G44-26.*row 5/);
  has(/Target species: .*human, not mouse.*rows? [\d, ]*5/);
  has(/Clone: no product with clone "KP13".*KP1.*row 6/);
  assert.ok(!found.some((x) => /Clone|RRID|Host/.test(x) && /row 7/.test(x)), found.join("\n"));
  assert.ok(!found.some((x) => /RRID/.test(x) && /rows? [\d, ]*[89]\b/.test(x)), "pack sizes are not mismatches\n" + found.join("\n"));
  has(/RRID.*70483.*13498S.*same clone.*row 10/);
  assert.match(await p.textContent("#results"), /no dilution or concentration given\s+row 5/);
  assert.deepEqual(errors, []);
});
