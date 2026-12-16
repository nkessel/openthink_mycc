# MA Climate Coalition Map — notes for Claude Code

**Nathan's Claude accounts:** open work, decisions waiting on Nathan and standing rules live in his private Google Doc "Sync doc for Nathan's two Claude accounts". Read its Start here section before any work and update it when something is decided, built or finished.

**Start with [HANDOFF.md](HANDOFF.md)** (current state, what's waiting, recent changes) and update it before you finish a session, so any account can pick up where the last one stopped.

Follow the team's shared rules in [LLM_GUIDELINES.md](LLM_GUIDELINES.md). In short: brief answers, number every point in responses (`12`, `12.1`, `12.1.1`) and never reuse a number in a conversation: each reply continues from the last number used, so every number points to one place, use detail tags `[0]`–`[4]` (default `[2]`), state your uncertainty, `git pull` + check open PRs before coding, branch off `development_branch` and open a PR into it (never push to `main` or `development_branch` directly), and log what you did and why in `<github-username>_LLM.log`. One decision per number, and each design question carries its mockup link. Design mockups must show the real UI in real context (screenshots of the actual page, with its progress bar, buttons and layout), never a simplified stand-in.

## Project rules

Project rules for the MA Climate Organization Map:
1. Meeting notes: delete completed action items; never strike them through. No "in progress" lines.
2. Meeting notes: no names or dates in section titles; one bullet per item.
3. Meeting notes: group progress under each person's name, and don't repeat remaining action items there.
4. Say "outreach emails", never "blasts". Stagger sends to stay under Mailmeteor's 50/day limit.

## Project

- Vite + TypeScript + D3 single-page app; data is a static `public/data.json` (schema in `src/types.ts`).
- Org list, org data, and logos come from the MA Climate Coalition Map (github.com/aissatabarry/ma-climate-coalition-map) via `node scripts/import-orgs.mjs`. Logos live in `public/logos/`.
- The Google Sheet is the source of truth after launch. Point-people edit through Google Forms (sign-in required); `apps-script/Code.gs` checks their email against the sheet's Editors tab, queues anything else in Needs Review, and logs every submission. See `apps-script/SETUP.md`.
- The site is static (GitHub Pages, `.github/workflows/pages.yml`) and reads the sheet's public JSON via `dataUrl` in `map.config.ts` (the map's one settings file, as in the template), falling back to `public/data.json` (nightly snapshot PRs from `.github/workflows/sync-data.yml`).
- `npm run test:apps-script` and `npm run check:apps-script` test the Apps Script in Node; CI runs them on every PR.
- The `+` button (`src/fab.ts`) and every Edit button open the map's own form (`src/quickform.ts`), which sends straight to the sheet script (`apps-script/SignIn.gs`). Its questions live in `src/forms.fields.json` (titles must match `Q` in `apps-script/Code.gs`); since Dec 6 the site uses no Google Form links.

## Commands

- `npm run dev` — local dev server
- `npm run build` — typecheck + production build (run before opening a PR)
