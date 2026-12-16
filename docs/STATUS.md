# Status: open work and decisions

One point of truth for every Claude account (and person) working on the MA climate map.
Last updated: 2026-12-16.

## How to use this file
- **Before you start:** read this file, then [HANDOFF.md](../HANDOFF.md) (setup, deploy steps, change history), [CLAUDE.md](../CLAUDE.md), [LLM_GUIDELINES.md](../LLM_GUIDELINES.md) and [docs/DESIGN.md](DESIGN.md) (Nathan's design picks, in his words).
- **When something is decided, built, merged or dropped:** update the entry here in the same PR (or a small docs PR). Move finished work to HANDOFF.md "Recent" and delete it here.
- Decision codes (like "Track 2A") are what Nathan uses to OK things. Mockup pages live in his Claude account and can't be opened from another account, so each decision is described in words here.
- This repo is public: no personal emails, phone numbers, passwords, tokens or private sheet contents.

## Open work

### Usage tracking with Umami
- **Where:** branch `claude/usage-counts` (no PR yet). Counts visits and clicks on the main steps, adds a short note on the map and updates `privacy.html`. Checks pass.
- **Picks (Nathan):** Track 1A Umami (free Hobby plan, no cookies), 2A count the main steps, 3A no screen recordings or mouse tracking, 4A a note on the map for two weeks plus the updated privacy policy (no email about it). Final "Track: OK" not yet given.
- **Waiting on:** a free Umami Cloud account under the team address maclimateorgmap@gmail.com (sign-up is Nathan's step; it may already be done, check with him). Then add the site "MA climate map", domain `ma.climateorgmap.earth`, copy its Website ID into the branch, open the PR, merge.
- Google Analytics (#255) was closed: the team chose Umami.

### Links and documents on map items
- **Where:** not built. Mockup only.
- **Picks (Claude's, awaiting "Links: OK"):** 1A links only, no file uploads; 2A a "Links & documents" section with name + link rows on the review page and form; 3A a quiet list of links under the description on the item's card. Alternatives: 1B uploads, 2B one box per line, 3B buttons, 3C folded list.
- **Build plan:** new `resources` column on Projects/Events/Actions ("Name | https://…", one per line, http(s) only, about 6 max) in `Code.gs` + `Confirm.gs` + `src/types.ts`; review page, form, card and details pane. Needs a new sheet script version.

### Thank-you journey for point people
- **Where:** a patch exists in Nathan's project files (not pushed): thank-you card on the map form and one "you're on the map" email for new groups. Tests pass; not checked in a browser.
- **Picks (Nathan, Dec 11 call):** Thanks 1B thank-you card on the form; 2 dropped; 3 the one email for new groups only; 5A, 6B, 8B. Still open for discussion: Thanks 4 (tracking, as a proposal) and 7 (a team discussion milestone).
- **Waiting on:** Nathan's OK to push it as a draft PR for the team to review.

### New groups sign in before they're reviewed
- **Where:** PR #258, merged and live on the site (Dec 15).
- **Waiting on:** a new sheet script version (paste `Code.gs` + `SignIn.gs` from `development_branch`, deploy a new version on the same URL). Needs Nathan's Google account in Chrome. Then test "Send link" for a new group with a test address and check Needs Review.

### Sheet script redeploy (covers several merged PRs)
- The live sheet script is older than `development_branch`. One redeploy picks up: confirm-link fix (#254), new groups by email (#253), new-group sign-in (#258) and the Dec 15 Change Log PENDING fix (#260). Steps are in HANDOFF.md "Where things are".

### Loading screen wording (welcome lines and Load lines)
- **Where:** not built. Third round of welcome-line options shown Dec 9.
- **Nathan's words (Dec 9):** liked the verb "connecting the people"; no to "protecting the places you love" (too vague), "building a livable Massachusetts…" and "doing the work". For the loading lines he chose Load 2G: "mapping coalitions, gathering groups, tracking projects, finding events, collecting actions, checking volunteer opportunities" (skip "groups working across coalitions").
- **Waiting on:** his OK on a welcome line and on "Load 2G: OK". Add both to docs/DESIGN.md when built.

### Turibius's pull requests
- #260 (one settings file `map.config.ts`) and #261 (holding a bubble lets the map settle, formatted descriptions, Add/Modify button): merged Dec 16.
- #256 (tutorial feedback in the design guide): merged Dec 16. #257 (tutorial mockup files): Nathan OK'd merging it Dec 16.
- #124 (item check against group websites, trial of 9 groups): open. Waits on Nathan's TP-4 pick and the team's review of its data.

### Support chat
- Live: chat messages go to the sheet's Feedback tab and email the whole core team on one thread. Not yet tested with a real message.

### Nightly data snapshots
- Fixed Dec 15: GitHub Actions may now open PRs. Each nightly snapshot PR still needs someone to merge it.

## Standing rules for any account
- **Pull requests:** Turibius's PRs merge without asking Nathan (check CI first). Every other PR that changes what people see waits on Nathan's OK; ask him about new PRs as they come in.
- **Analytics:** Umami only. No Google Analytics.
- **Design:** show Nathan a mockup with coded decisions (e.g. "Links 2A") before building visible changes; record his picks in docs/DESIGN.md in his words with the date.
- **Outreach emails:**
  - Use the map's own terms: "your group's information", "on the map", "your personal link", "review page". Never "listing" or "profile", and never coin new terms.
  - Don't use the map's full name in the first line. Use "correct", not "right", in corrections.
  - Always include the link for any page, form or button mentioned.
  - No emoji in signatures. Team emails sign "Warmly, The MA Climate Organization Map Team"; Nathan's own sign "Warmly, Nathan".
  - Every draft gets two reviews before Nathan sees it: one read as the recipient, one for tone (friendly, warm, energetic, direct, short).
  - Ask Nathan before any batch goes from his own Gmail without the team CC'd.
  - Never send an email with links through the Claude Gmail connector: it rewrites every link into a google.com redirect. Use the team's Mailmeteor or let Nathan send it.
  - Mailmeteor's free plan sends about 50 emails a day.
