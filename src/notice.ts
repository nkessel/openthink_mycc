// Warning shown on every project, event and action: the details were gathered from public pages and
// may be wrong or stale. Links to the matching Google Form (pre-filled with the group) to fix them.
import type { Action, CoalitionEvent, GraphNode, Project } from "./types";
import { formUrl, type FormKind } from "./fab";
import { FORMS } from "./forms.config";
import { h } from "./dom";
import { currentMap } from "./maps";
import { openQuickForm } from "./quickform";

/** A plain click opens the map's own form (when it can); Ctrl/⌘/Shift-click still follows the link to the Google Form. */
export function onPlain<T extends HTMLElement>(el: T, open: () => boolean): T {
  el.addEventListener("click", (e) => {
    const me = e as MouseEvent;
    if (me.metaKey || me.ctrlKey || me.shiftKey || me.button !== 0) return;
    if (open()) e.preventDefault();
  });
  return el;
}

/** A real button (an <a> styled as one) that opens the form for this item. */
function editBtn(url: string, kind: string): HTMLElement {
  // Maps without their own forms send people to the feedback form instead.
  const label = currentMap.editable ? `Edit this ${kind}` : "Suggest a correction";
  return h("a", { class: "edit-btn", href: url, target: "_blank", rel: "noopener noreferrer" }, label);
}

/** Events, projects and actions each have their own form (actions fall back to feedback until it is connected). */
export function staleNotice(kind: "project" | "event" | "action", owner: GraphNode | null, needsInfo = false, verified = false, item: CoalitionEvent | Project | Action | null = null): HTMLElement {
  // Until the actions form is connected (forms.config.ts), actions fall back to the feedback form.
  if (owner && (owner as { sector?: string }).sector) {
    // Sector layers come from community newsletters and aren't in the Google Sheet yet: no edit link.
    return h("div", { class: "stale-notice sector" }, h("span", {}, "⚠ From a community newsletter, not confirmed by the host. This layer can't be edited through the map's forms yet."));
  }
  const form: FormKind = kind === "action" && !FORMS.action.url ? "feedback" : kind;
  const url = formUrl(form, form === "feedback" ? null : owner, form === "feedback" ? null : item);
  // An event that happens again: same details, new date, as a new event.
  const copyUrl = kind === "event" && form === "event" && item ? formUrl("event", owner, item, { copy: true }) : null;
  const own = form !== "feedback" && currentMap.editable;
  // Dec 6: the map's own form opens, not the Google Form ("take out the google form links").
  const edit = () => (own ? onPlain(h("button", { type: "button", class: "edit-btn" }, `Edit this ${kind}`), () => openQuickForm(kind, owner, item)) : editBtn(url!, kind));
  const copyBtn = () => onPlain(h("button", { type: "button", class: "edit-btn copy-btn", title: "Opens the event form with these details filled in, as a new event" }, "Copy as a new event"), () => openQuickForm("event", owner, item, { copy: true }));
  if (verified && !needsInfo) {
    // Confirmed on the group's own page: no warning, just a quiet note and the way to update it.
    const ok = h("div", { class: "stale-notice verified" });
    ok.appendChild(h("span", {}, "✓ Listed on the group's own page. "));
    if (url) ok.appendChild(edit());
    if (copyUrl) ok.appendChild(copyBtn());
    return ok;
  }
  const box = h("div", { class: needsInfo ? "stale-notice needs-info" : "stale-notice" });
  box.appendChild(h("span", {}, needsInfo
    ? `⚠ Needs more information. We couldn't confirm this ${kind} is current. `
    : "⚠ May be inaccurate or out of date. Gathered from public web pages, not confirmed by the group. "));
  if (url) box.appendChild(edit());
  if (copyUrl) box.appendChild(copyBtn());
  return box;
}
