// Builds public/data/htan2-channel.json: the HTAN Phase 2 multiplex microscopy
// ChannelMetadata attributes (name, type, requirement, allowed values,
// pattern), from github.com/ncihtan/htan2-data-model (MIT License,
// © 2024 Adam Taylor). Read by the MITI Checker, in the same shape as
// public/data/miti.json, so an HTAN2 channel table can be checked too.
//
// Run with Node 18+:
//   npm install --no-save js-yaml
//   node scripts/build-htan2.mjs [commit]
// The commit defaults to COMMIT below, so the output is reproducible.
import { writeFile, mkdir } from "node:fs/promises";
import yaml from "js-yaml";

const COMMIT = process.argv[2] || "0f13d60b9afa8a9b9629331f5121dc050cb70c93";
const FILE = "modules/MultiplexMicroscopy/domains/multiplex_microscopy_channel_metadata.yaml";
const URL_ = `https://raw.githubusercontent.com/ncihtan/htan2-data-model/${COMMIT}/${FILE}`;
const OUT = new URL("../public/data/htan2-channel.json", import.meta.url);

const r = await fetch(URL_);
if (!r.ok) throw new Error(`fetch failed: ${URL_}`);
const doc = yaml.load(await r.text());

const enums = doc.enums || {};
const cls = doc.classes?.ChannelMetadata;
if (!cls) throw new Error("ChannelMetadata class not found");

const TYPES = { integer: "integer", float: "float", double: "float", boolean: "boolean", date: "date", string: "string" };
const attrs = Object.entries(cls.attributes).map(([name, a]) => {
  const range = String(a.range || "string");
  const o = { name, type: TYPES[range] || "string", level: a.required ? "required" : "optional" };
  if (a.title) o.title = String(a.title).trim();
  if (a.description) o.desc = String(a.description).trim();
  if (enums[range]) o.values = Object.keys(enums[range].permissible_values || {});
  if (a.pattern) o.pattern = String(a.pattern);
  if (a.minimum_value != null) o.min = Number(a.minimum_value);
  if (a.maximum_value != null) o.max = Number(a.maximum_value);
  return o;
});

await mkdir(new URL("../public/data/", import.meta.url), { recursive: true });
await writeFile(OUT, JSON.stringify({
  source: `https://github.com/ncihtan/htan2-data-model/blob/${COMMIT}/${FILE}`,
  license: "MIT License, © 2024 Adam Taylor",
  commit: COMMIT,
  tables: [{ id: "htan2-channel", title: "HTAN2 Channel metadata", spec: "HTAN2", attrs }],
}) + "\n");
console.log(`htan2-channel: ${attrs.length} attributes`);
console.log(`wrote ${OUT.pathname}`);
