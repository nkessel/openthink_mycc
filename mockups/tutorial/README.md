# Tutorial mockup

The Tutorial decisions live in the **Improvements mockup** (Menu, Tutorial, Labels, Profile and Stars):
https://claude.ai/artifact/6esGEVUF4zLG1Jv4pfG1Ti

An artifact can only be changed by the account that published it, so this folder is the shared copy
(rule in `docs/DESIGN.md`, 2026-12-14). Any account can edit these files, republish them (as a new
artifact if the old one isn't theirs) and add the new link here.

## What's here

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

```
bash mockups/tutorial/assemble.sh mockups/tutorial/improvements-dec6 /tmp/improvements
```

Then publish every file in `/tmp/improvements` as one artifact, keeping the folder paths.
Logos don't load in the mockup copy.

## Links

| Version | Link |
| --- | --- |
| Dec 6 (Menu, Tutorial 1-3, Labels 1-4, Profile 1-3, Stars 1-2) | https://claude.ai/artifact/6esGEVUF4zLG1Jv4pfG1Ti |
