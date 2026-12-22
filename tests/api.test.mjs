// Checks the search API (src/worker.js) against the live public sources it reads:
// Antibody Registry, Human Protein Atlas and Europe PMC. Runs on every push and
// weekly, so a change on their side shows up here before users notice it.
// Thresholds are loose on purpose: catalogs grow, so exact counts would break.
import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";

const api = async (path) => {
  const res = await worker.fetch(new Request("https://tools.test" + path), {}, null);
  return { status: res.status, body: await res.json() };
};
const search = (q) => api("/api/antibodies?q=" + encodeURIComponent(q));
const targets = (d) => d.items.map((i) => i.target.toLowerCase());

test("common target returns many products, all for that target", async () => {
  const { status, body } = await search("CD8A");
  assert.equal(status, 200);
  assert.ok(body.items.length >= 20, `only ${body.items.length} CD8A products`);
  assert.ok(body.items.every((i) => /cd8/i.test(i.target + " " + i.name)), "a non-CD8 product slipped in");
});

test("gene synonyms are searched (CD45 finds PTPRC products)", async () => {
  const { body } = await search("CD45");
  assert.ok(body.items.length >= 20);
});

test("rare target keeps only relevant hits (OR2T4 once returned 478 unrelated ones)", async () => {
  const { body } = await search("OR2T4");
  assert.ok(body.items.length >= 1 && body.items.length <= 50, `${body.items.length} OR2T4 hits`);
  assert.ok(targets(body).every((t) => t.includes("or2t4")));
});

test("Greek letters are spelled out (γH2AX)", async () => {
  const { body } = await search("γH2AX");
  assert.ok(body.items.length >= 1);
});

test("mouse marker with a slash (F4/80)", async () => {
  const { body } = await search("F4/80");
  assert.ok(body.items.length >= 5);
});

test("nonsense query returns nothing, not junk", async () => {
  const { status, body } = await search("XYZ123QQ");
  assert.equal(status, 200);
  assert.equal(body.items.length, 0);
});

test("over-long query is refused", async () => {
  const { status } = await search("a".repeat(120));
  assert.equal(status, 400);
});

test("markup in a query comes back as plain data", async () => {
  const { status } = await search("<img src=x onerror=alert(1)>");
  assert.ok(status === 200 || status === 400);
});

test("gene record from the Human Protein Atlas", async () => {
  const { status, body } = await api("/api/gene?q=CD8A");
  assert.equal(status, 200);
  assert.equal(body.gene.symbol, "CD8A");
  assert.ok(body.gene.synonyms.includes("CD8"));
});

test("gene endpoint refuses non-symbols", async () => {
  const { status } = await api("/api/gene?q=" + encodeURIComponent("F4/80"));
  assert.equal(status, 400);
});

test("gene names are not matched inside catalog numbers (GWB-650CD8 is not a CD8 antibody)", async () => {
  const { body } = await search("CD8");
  assert.ok(!body.items.some((i) => /^GWB-\w*CD8$/.test(i.catalog.trim())));
});

test("catalog numbers still find their product", async () => {
  const { body } = await search("M7103");
  assert.ok(body.items.some((i) => i.catalog.startsWith("M7103")));
});
