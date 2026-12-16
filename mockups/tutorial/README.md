# Tutorial mockup

Since Dec 14 the Tutorial decisions (Tutorial 1 to 7) live in their own mockup, built on today's map:
https://claude.ai/artifact/SVfv3umaPJRYZgcyuD3mhK

Until then they were part of the **Improvements mockup** (Menu, Tutorial, Labels, Profile and Stars):
https://claude.ai/artifact/6esGEVUF4zLG1Jv4pfG1Ti. Its Tutorial section now links to the new mockup, and
its other decisions stay there.

An artifact can only be changed by the account that published it, so this folder is the shared copy
(rule in `docs/DESIGN.md`, 2026-12-14). Any account can edit these files, republish them (as a new
artifact if the old one isn't theirs) and add the new link here.

## What's here

- `tutorial-dec14/`: the Tutorial mockup (Dec 14). Only the mockup's own files are kept here; the map
  under it is built from `src/` by `make.sh`, so it always matches the code it's built from.
  - `mkt.js`, `mkt.css`: the tutorial (steps, the task list, the two styles) and its review panel.
  - `mk.css`: the review panel's look, the same as the Details mockup's.
  - `make.sh`: builds the whole page into a folder (see below). Two mockup-only changes to the built
    map: a factor on how far opening a group zooms (`window.__mkFrameK`, Tutorial 7), and the logos
    packed into four script files, since an artifact page can't load pictures from other sites.
- `build-map.mjs`: builds today's map from `src/` without `npm install` (TypeScript only), with d3 and
  Leaflet from jsDelivr. Used by `tutorial-dec14/make.sh`; other mockups can use it too.
- `improvements-dec6/`: every file the Improvements mockup page uses, exactly as published on Dec 6
  (version 1796598413-1ad0), checked against the artifact's sha256 list:
  - `index.html`: a copy of the map with the review panel.
  - `mk.js`, `mk.css`: the review panel, the Tutorial (`STEPS`, `tour`), Menu and Labels decisions.
  - `mkp.js`, `mkp-data.js`: the Profile and Stars decisions.
  - `assets/`: the map's built code from Dec 6. Its TypeScript source (a copy of `src/` with an
    `__mkSpread` hook in `graph.ts` for Labels 4) wasn't kept; the bundle is what the page runs.
  - `about.html`, `confirm.html`, `privacy.html`, `guide.html`: other pages that were in the artifact.
- `assemble.sh`: adds the map's data files from `public/` (identical to the ones the artifact serves),
  so the folder can be published again.

## Publish again

The Tutorial mockup (Dec 14):

```
TS_PATH=/path/to/node_modules/typescript bash mockups/tutorial/tutorial-dec14/make.sh /tmp/tutorial
```

(`TS_PATH` only if `node_modules/typescript` isn't there.) Then publish every file in `/tmp/tutorial`
as one artifact, keeping the folder paths (about 100 files).

The Improvements mockup (Dec 6):

```
bash mockups/tutorial/assemble.sh mockups/tutorial/improvements-dec6 /tmp/improvements
```

Then publish every file in `/tmp/improvements` as one artifact, keeping the folder paths.
Logos don't load in the Dec 6 copy.

## Links

| Version | Link |
| --- | --- |
| Dec 14 Tutorial mockup (Tutorial 1-7) | https://claude.ai/artifact/SVfv3umaPJRYZgcyuD3mhK |
| Dec 6 Improvements (Menu, Tutorial 1-3, Labels 1-4, Profile 1-3, Stars 1-2) | https://claude.ai/artifact/6esGEVUF4zLG1Jv4pfG1Ti |
