# Panel design tools: AbScout, PanelScout, Methods Writer and MITI Checker

[![DOI](https://zenodo.org/badge/1462079432.svg)](https://doi.org/10.5281/zenodo.24326636)
[![RRID](https://img.shields.io/badge/RRID-SCR__029500-blue)](https://scicrunch.org/resolver/RRID:SCR_029500)
[![bio.tools](https://img.shields.io/badge/bio.tools-panel--design--tools-blue)](https://bio.tools/panel-design-tools)
[![tests](https://github.com/suyogpathare/panel-design-tools/actions/workflows/tests.yml/badge.svg)](https://github.com/suyogpathare/panel-design-tools/actions/workflows/tests.yml)

Free web tools for designing spatial biology panels. Live at
[suyogpathare.com](https://suyogpathare.com/#tools).

Scientific design and validation by Suyog Pathare.

- **[AbScout](https://suyogpathare.com/abscout/)**: antibody search and
  panel builder for multiplex tissue imaging. It searches the Antibody
  Registry for a target and ranks the results by use in HuBMAP Organ Mapping
  Antibody Panels (OMAPs), knockout-based characterization by YCharOS,
  citations and recorded reactivity. The panel builder suggests one antibody
  per target for the chosen platform (indirect IF, cyclic IF, PhenoCycler,
  IMC/MIBI), flags host and fluorophore clashes and antibodies that failed a
  knockout test, assigns the brightest channels to the targets with the lowest
  RNA in the chosen tissue (Human Protein Atlas), and estimates bleed-through
  between dyes imaged together from FPbase spectra. A validation record keeps
  the specificity evidence for each panel antibody under the five strategies
  of the International Working Group for Antibody Validation (Uhlén et al.,
  Nature Methods 2016), adds published knockout and OMAP records, and drafts
  text for the authentication of key resources in grant applications. It
  records what the user enters and never declares an antibody validated.
- **[PanelScout](https://suyogpathare.com/panelscout/)**: paste a gene list and
  see how much of it each imaging spatial transcriptomics panel covers. It
  hosts no vendor panel lists: you download the panel files from the vendors
  (10x Genomics Xenium JSON, Bruker CosMx Excel) or use any CSV/TXT gene list,
  and the page reads them in your browser. Aliases and common shorthand are
  resolved through HGNC (human) and MGI (mouse).
- **[Methods Writer](https://suyogpathare.com/methods/)**: write the methods
  section and channel metadata for a multiplex tissue imaging study. The form
  follows the MITI reporting guidelines (Schapiro et al., Nature Methods 2022)
  for specimen preparation, staining, imaging and image processing, imports
  antibodies from an AbScout panel (with cycles and channels from its channel
  plan), and exports draft methods paragraphs, a MITI channel-level metadata
  CSV, a `markers.csv` for the [MCMICRO](https://mcmicro.org) image-processing
  pipeline, and a JSON record. It lists the MITI fields
  still empty; the text is built only from what the user enters, and nothing
  leaves the browser.
- **[MITI Checker](https://suyogpathare.com/miti-check/)**: check filled-in
  MITI metadata tables (CSV or TSV) before submitting a dataset. It guesses
  which of the eight MITI tables a file is, then lists missing required
  columns, empty required values (applying MITI's conditional requirements row
  by row), values outside MITI's value lists with the closest listed value,
  and wrong types (whole numbers, numbers, true/false, dates, RRIDs). For the
  channel table it requires one complete label per channel (fluorophore, metal
  element and mass, or both barcode strands) rather than all label columns,
  exempts nuclear stains from antibody-only fields, and flags duplicate
  channel IDs and names and one RRID used for different targets. It also
  checks the channel table saved in Methods Writer and channel tables written
  for the HTAN Phase 2 data model (its required columns, metal element list,
  and HTAN panel ID and RRID formats). On request it compares each antibody in
  a channel table with its Antibody Registry record and marks what to check:
  a clone that differs or is really a target name, an RRID recorded under a
  different catalog number, a different host, or no listed reactivity with the
  tissue's species. It also offers blank templates for each table,
  and downloads a text report. Files are read in the browser and
  are not uploaded; the registry comparison sends only RRIDs, catalog numbers,
  clones and target names, and only when asked.

Not affiliated with or endorsed by any vendor or database named here.

## Data sources

| Source | Used for | Terms |
|---|---|---|
| [Antibody Registry](https://www.antibodyregistry.org/) | antibody records (queried live) | CC BY; vendor-supplied fields non-commercial only |
| [Human Protein Atlas](https://www.proteinatlas.org/) | gene records, tissue RNA (queried live) | CC BY 4.0 |
| [HuBMAP OMAPs](https://humanatlas.io/omap) | `public/data/omap.json` | CC BY 4.0 |
| [YCharOS](https://ycharos.com) via [Only Good Antibodies](https://onlygoodantibodies.co.uk) | knockout results (`public/data/ko.json`, built) | CC BY 4.0 |
| [FPbase](https://www.fpbase.org) | dye spectra (`public/data/dyes.json`, built) | CC BY-SA 4.0 |
| [HGNC](https://www.genenames.org), [MGI](https://www.informatics.jax.org) | gene symbols and aliases (`public/data/genes-*.json`, built) | see sites |
| [MITI](https://github.com/miti-consortium/MITI) | field definitions and value lists (Methods Writer; `public/data/miti.json`, built, for MITI Checker) | MIT; see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) |
| [HTAN Phase 2 data model](https://github.com/ncihtan/htan2-data-model) | ChannelMetadata definitions (`public/data/htan2-channel.json`, built by `scripts/build-htan2.mjs`, for MITI Checker) | MIT; see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) |
| Vendor panel files | PanelScout | loaded by each user from the vendor; never hosted or redistributed here |

## Layout

- `public/abscout/index.html`, `public/panelscout/index.html`,
  `public/methods/index.html`, `public/miti-check/index.html`: the tools
  (plain HTML and JavaScript, no build step).
- `src/worker.js`: Cloudflare Worker serving `public/` plus the API AbScout
  uses: `/api/antibodies?q=...[&vendor=...][&species=Human|Mouse|Rat]`,
  `/api/antibodies/chunk`, `/api/gene?q=SYMBOL`, `/api/papers`, and
  `/api/record?rrid=|catalog=|clone=` for MITI Checker. Responses are
  cached at the edge for a day.
- `scripts/build-genes.py`: builds `public/data/genes-{human,mouse}.json`
  (HGNC and MGI symbols and aliases).
- `scripts/build-omap-index.mjs`, `scripts/build-ko-index.mjs`,
  `scripts/build-dyes.mjs`: build `omap.json`, `ko.json` and `dyes.json`.
- `scripts/build-miti.mjs`: builds `miti.json` from the MITI YAML files at a
  pinned commit (needs `npm install` for js-yaml).
- `tests/`: automated checks, described below.
- `examples/mcmicro-exemplar-001/`: a worked example on a public dataset.

## Run locally

```bash
python3 scripts/build-genes.py
node scripts/build-ko-index.mjs
node scripts/build-dyes.mjs
node scripts/build-omap-index.mjs   # optional; omap.json is included
node scripts/build-miti.mjs         # optional; miti.json is included
npx wrangler dev
```

## Worked example

[`examples/mcmicro-exemplar-001/`](examples/mcmicro-exemplar-001/) runs the
24 antibody targets of MCMICRO's public exemplar-001 CyCIF dataset through
AbScout, Methods Writer and MITI Checker and keeps every output: the suggested
panel, the cycle plan, the Methods Writer channel table, an MCMICRO
markers.csv and the MITI Checker report.

## Tests

```bash
npm install
npx playwright install chromium
npm test
```

`tests/api.test.mjs` checks the search API against the live public sources
(common, rare and misspelled targets, Greek letters, catalog numbers, refused
input). `tests/flow.test.mjs` drives the tool pages in a headless browser: a
search, a panel with a nuclear stain, the import into Methods Writer, the
MCMICRO markers.csv, and MITI Checker, and fails on any page error.
`tests/record.test.mjs` checks the registry comparison on antibody details that
published tables have given wrongly or left out. GitHub Actions runs all three on every push and every Monday, so a change in a public
source shows up here first.

## Cite

See [`CITATION.cff`](CITATION.cff); GitHub shows a "Cite this repository"
button. Each release is archived on Zenodo with a DOI.

## License

MIT, see [`LICENSE`](LICENSE). Data from the sources above stays under its own
terms.
