// Warning shown on every project, event and action: the details were gathered from public pages and
// may be wrong or stale. Opens the map's own form (pre-filled with what the map knows) to fix them; maps without their
// own sheet open the note to the map team. Dec 6: no Google Forms any more.
import type { Action, CoalitionEvent, GraphNode, Project } from "./types";
import { writeToTeam } from "./fab";
import { h } from "./dom";
import { currentMap } from "./maps";
import { openQuickForm } from "./quickform";

/** A plain click opens the map's own form (when it can); Ctrl/⌘/Shift-click still follows a link, if it is one. */
export function onPlain<T extends HTMLElement>(el: T, open: () => boolean): T {
  el.addEventListener("click", (e) => {
    const me = e as MouseEvent;
    if (me.metaKey || me.ctrlKey || me.shiftKey || me.button !== 0) return;
    if (open()) e.preventDefault();
  });
  return el;
}

/** Events, projects and actions each open the map's own form. */
export function staleNotice(kind: "project" | "event" | "action", owner: GraphNode | null, needsInfo = false, verified = false, item: CoalitionEvent | Project | Action | null = null): HTMLElement {
  if (owner && (owner as { sector?: string }).sector) {
    // Sector layers come from community newsletters and aren't in the Google Sheet yet: no edit link.
    return h("div", { class: "stale-notice sector" }, h("span", {}, "⚠ From a community newsletter, not confirmed by the host. This layer can't be edited through the map's forms yet."));
  }
  const own = currentMap.editable;
  // An event that happens again: same details, new date, as a new event (only where the map has its own sheet).
  const canCopy = kind === "event" && !!item && own;
  // Dec 6: the map's own form opens, not the Google Form ("take out the google form links").
  const edit = () => (own
    ? onPlain(h("button", { type: "button", class: "edit-btn" }, `Edit this ${kind}`), () => openQuickForm(kind, owner, item))
    : onPlain(h("button", { type: "button", class: "edit-btn" }, "Suggest a correction"), () => { writeToTeam("Suggest a correction"); return true; }));
  const copyBtn = () => onPlain(h("button", { type: "button", class: "edit-btn copy-btn", title: "Opens the event form with these details filled in, as a new event" }, "Copy as a new event"), () => openQuickForm("event", owner, item, { copy: true }));
  if (verified && !needsInfo) {
    // Confirmed on the group's own page: no warning, just a quiet note and the way to update it.
    const ok = h("div", { class: "stale-notice verified" });
    ok.appendChild(h("span", {}, "✓ Listed on the group's own website. "));
    ok.appendChild(edit());
    if (canCopy) ok.appendChild(copyBtn());
    return ok;
  }
  const box = h("div", { class: needsInfo ? "stale-notice needs-info" : "stale-notice" });
  box.appendChild(h("span", {}, needsInfo
    ? `⚠ Needs more information. We couldn't confirm this ${kind} is current. `
    : "⚠ May be inaccurate or out of date. Gathered from public websites, not confirmed by the group. "));
  box.appendChild(edit());
  if (canCopy) box.appendChild(copyBtn());
  return box;
}
