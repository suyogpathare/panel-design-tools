# Worked example: MCMICRO exemplar-001

This runs the antibody list of a public dataset through AbScout, Methods Writer and MITI Checker, the way a user would in the browser, and keeps every output.

The dataset is exemplar-001 from MCMICRO (https://mcmicro.org), a cyclic immunofluorescence (CyCIF) image with ten cycles. Its markers.csv is downloaded from MCMICRO when the example runs and is not copied here: https://mcmicro.s3.amazonaws.com/exemplars/001/exemplar-001/markers.csv

From that file, the 24 antibody targets were used. The DNA channels and the autofluorescence and background channels were left out, and DAPI was added to the list as the nuclear stain. AbScout was set to "Cyclic immunofluorescence, direct conjugates" and human reactivity.

## What this example is and is not

The antibodies below are what AbScout suggests today from public catalog data (Antibody Registry, Human Protein Atlas, HuBMAP OMAP panels, knockout-validation records). They are not the antibodies used to make the exemplar images, and none of them were tested in tissue for this example. They are a starting list to check against datasheets and validate in your own hands.

Catalogs change, so running the example again later can give different picks.

## Files

- `picks.md`: one suggested antibody per target, with the cycle and channel from AbScout's channel plan
- `abscout-panel.csv`: the panel as AbScout exports it
- `methods-writer.csv`: the channel table from Methods Writer, after importing the AbScout panel and plan
- `markers.csv`: the MCMICRO markers.csv from Methods Writer, in cycle order
- `miti-check.txt`: the MITI Checker report on the Methods Writer table
- `run-log.txt`: status lines and flags from each tool

## What the tools reported

AbScout found a suggestion for all 24 targets. It flagged three unconjugated antibodies (CD1D, ELANE, ACTA2), which need a conjugation step or a secondary antibody in their own cycle, and one polyclonal (ELANE). Eleven of the picks are FITC conjugates, so the channel plan spreads them over separate cycles; picking other dyes for some of them would shorten the plan.

MITI Checker reports the lot numbers as missing for every row, which is expected: lots are known only once antibodies are ordered. It also reports a missing clone for the three products that do not list one.

## Problems this example found, now fixed

Running a real 24-target panel turned up five problems in AbScout and Methods Writer, fixed on 2026-12-22:

- violet and UV-excited dyes (eFluor 450, ATTO 390, DyLight 350 and similar) were suggested for cyclic panels, where they share the channel used for the nuclear stain in every cycle; they now rank last and are flagged
- a registry entry with a clone name in its conjugate field was treated as a fluorophore
- for CD1B, a product labeled only "CD1" ranked equal to products labeled "CD1B"; exact names now rank first
- the search filter matched gene names inside catalog numbers ("GWB-650CD8" is not a CD8 antibody)
- Methods Writer kept AbScout's row order instead of cycle order, so channel numbers in markers.csv did not follow the image

## Run it again

```
npm install
npx playwright install chromium
node examples/run-exemplar.mjs
```

## Picks

| Cycle | Channel | Asked for | Gene | Clone | Vendor and catalog | Conjugate | RRID |
|---|---|---|---|---|---|---|---|
| 1 | CoraLite® Plus 488 | FDX1 | FDX1 | 230196B12 | Proteintech CL488-82957 | CoraLite® Plus 488 | AB_3673151 |
| 1 | PerCP-eFluor 710 | CD357 (AITR/GITR) | TNFRSF18 | eBioAITR | Thermo Fisher Scientific 46-5875-42 (also 46-5875) | PerCP-eFluor 710 | AB_2573785 |
| 1 | unconjugated | CD1D | CD1D | none | LSBio (LifeSpan) LS-C106134-25 | unconjugated | AB_10626952 |
| 1 | FITC | CD163 | CD163 | GHI/61 | BioLegend 333618 (also 333617) | FITC | AB_2563094 |
| 2 | Alexa Fluor 555 | CD3D | CD3D | EP4426 | Abcam ab208514 | Alexa Fluor 555 | AB_2728789 |
| 2 | FITC | CD31 | PECAM1 | WM59 | BioLegend 303103 (also 303104) | FITC | AB_314329 |
| 3 | Alexa Fluor 488 | LDH (pan) |  | H-10 | Santa Cruz Biotechnology sc-133123 AF488 | Alexa Fluor 488 | AB_2943279 |
| 3 | Alexa Fluor 555 | CD66b | CEACAM8 | EPR25354-2 | Abcam ab307627 | Alexa Fluor 555 | AB_3756548 |
| 4 | DyLight 550 | VDAC1 | VDAC1 | S152B-23 | Novus NBP2-42187R | DyLight 550 | AB_3305974 |
| 2 | unconjugated | ELANE | ELANE | none | ABclonal A13015 | Unconjugated | AB_2759862 |
| 4 | FITC | CD57 | B3GAT1 | HCD57 | Novus NB100-78055 | FITC | AB_1083985 |
| 5 | FITC | CD45 | PTPRC | HI30 | BioLegend 304006 (also 304005, 304038, 304054) | FITC | AB_314394 |
| 2 | R-PE/Cy5 | ITGAM | ITGAM | M1/70.15 | Creative Diagnostics CABT-45462RM | R-PE/Cy5 | AB_2530004 |
| 3 | unconjugated | ACTA2 | ACTA2 | 1A4 | Santa Cruz Biotechnology sc-32251 | Unconjugated | AB_626631 |
| 6 | FITC | CD16 | FCGR3A | 3G8 | BD Biosciences 555406 | FITC | AB_395806 |
| 7 | FITC | CD324 | CDH1 | 67A4 | BioLegend 324103 (also 324104) | FITC | AB_756065 |
| 5 | eFluor 570 | FOXP3 | FOXP3 | 236A/E7 | Thermo Fisher Scientific 41-4777-82 (also 41-4777) | eFluor 570 | AB_2573609 |
| 3 | Alexa Fluor Plus 647 | CD56 (NCAM) | NCAM1 | TULY56 | Thermo Fisher Scientific 740093MP647XS | Alexa Fluor Plus 647 | AB_3719646 |
| 8 | FITC | CD4 | CD4 | RPA-T4 | BioLegend 300506 (also 300505, 300538) | FITC | AB_314074 |
| 4 | Alexa Fluor 647 | Human Pan-Keratin |  | C11 | Cell Signaling Technology 4528 | Alexa Fluor 647 | AB_836890 |
| 9 | FITC | CD14 | CD14 | HCD14 | BioLegend 325604 (also 325603) | FITC | AB_830677 |
| 10 | FITC | Human AIF1 | AIF1 | 1022-5 | LSBio (LifeSpan) LS-C96258-200 | FITC | AB_2032537 |
| 11 | FITC | Human CD1B | CD1B | none | RayBiotech DS-MB-00449 | FITC | AB_852359 |
| 12 | FITC | CD8 | CD8A | SK1 | BioLegend 344704 (also 344703) | FITC | AB_1877178 |
