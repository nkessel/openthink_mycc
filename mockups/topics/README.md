# Topics mockup

A simpler Topics page and clearer names for its two topic lists (Dec 21), with decisions Topics 1 to 5:
https://claude.ai/artifact/VNooXbH84RGig4PKaFhcyZ

An artifact can only be changed by the account that published it, so this folder is the shared copy (rule in
`docs/DESIGN.md`, 2026-12-14). Any account can edit these files, republish them (as a new artifact if the old one
isn't theirs) and add the new link here.

## What's here

- `topics-dec21/`: only the mockup's own files. The map under it is built from `src/` by `make.sh`, so it always
  matches the code it's built from.
  - `mktp.js`: the new Topics page (topic cards or tiles, the panel a topic opens, the two lists' switch, "More
    views" for today's Streams and Command room) and the review panel with Topics 1 to 5 and the send box.
  - `mktp.css`: its look. It uses the map's own list classes (`list-toolbar`, `list-body`, `list-card`, `chip`,
    `pill`) and adds only what's new.
  - `make.sh`: builds the whole page into a folder. Two mockup-only changes to the built map: the Topics page hands
    its callbacks to `window.__mkTopicsCb` (so a group opens on the map, as on today's page), and the logos are
    packed into four script files, since an artifact page can't load pictures from other sites.
- The builder is shared with the Tutorial mockup: `../tutorial/build-map.mjs`. Since Dec 21 it also builds
  `map.config.ts` (the repo-root settings file `src/region.config.ts` imports) and fills the `%MAP_TITLE%` and
  `%LAND_ACKNOWLEDGEMENT%` placeholders in `index.html`.

## Publish again

```
TS_PATH=/path/to/node_modules/typescript bash mockups/topics/topics-dec21/make.sh /some/folder
```

Then publish every file in that folder as the artifact (index.html is the page).
