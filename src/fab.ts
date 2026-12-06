// Floating "+" button: opens the map's own forms for proposing edits and additions (src/quickform.ts), and the note to
// the map team. When an org or coalition is open in the drawer, the forms open pre-filled with it.
// Dec 6 (Nathan, "are the forms needed at all?" ... "if we can do it safely?"): no Google Forms any more.
import type { Coalition, GraphNode, Organization } from "./types";
import { h } from "./dom";
import { currentMap } from "./maps";
import { liveEntry, prefill } from "./prefill";
import { openQuickForm } from "./quickform";
import { openFeedback } from "./feedbackbtn";
import type { Action, CoalitionEvent, Project } from "./types";

export type FormKind = "org" | "event" | "project" | "action" | "feedback";
export type EditKind = Exclude<FormKind, "feedback">;

// Must match the dropdown labels built by buildLabelIndex_ in apps-script/Code.gs:
// plain names, with " [id]" added only when two orgs share a name.
let sharedOrgNames = new Set<string>();
const hostOrgs = new Map<string, Organization>();
export function setFormLabelData(orgs: Organization[]): void {
  hostOrgs.clear();
  for (const o of orgs) hostOrgs.set(o.id, o);
  const seen = new Set<string>();
  sharedOrgNames = new Set();
  for (const o of orgs) (seen.has(o.name) ? sharedOrgNames : seen).add(o.name);
}
export const orgLabel = (o: Organization) => (sharedOrgNames.has(o.name) ? `${o.name} [${o.id}]` : o.name);

// Events, projects and actions are labelled the same way as the form's "Which … is this about?" lists
// (LABEL_BASE_ in apps-script/Code.gs): events "Name — Mon D, YYYY", others just the name; " [id]" is added
// only when two items of that kind share a label.
type Item = { id: string; name: string; date?: string; sheet_date?: string };
const sharedItemLabels: Record<string, Set<string>> = { event: new Set(), project: new Set(), action: new Set() };
const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function itemBase(kind: "event" | "project" | "action", it: Item): string {
  if (kind !== "event") return it.name;
  const raw = it.sheet_date || it.date || "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
  return `${it.name} — ${m ? `${SHORT_MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}` : raw}`;
}
export function setItemLabelData(nodes: { events?: Item[]; projects?: Item[]; actions?: Item[] }[]): void {
  for (const kind of ["event", "project", "action"] as const) {
    const seen = new Set<string>();
    const shared = new Set<string>();
    for (const n of nodes) {
      for (const it of (n[`${kind}s` as "events" | "projects" | "actions"] || []) as Item[]) {
        const b = itemBase(kind, it);
        (seen.has(b) ? shared : seen).add(b);
      }
    }
    sharedItemLabels[kind] = shared;
  }
}
export function itemLabel(kind: "event" | "project" | "action", it: Item): string {
  const b = itemBase(kind, it);
  return sharedItemLabels[kind].has(b) ? `${b} [${it.id}]` : b;
}
export const coalitionLabel = (c: Coalition) => (c.abbrev ? `${c.name} (${c.abbrev})` : c.name);

/**
 * Everything the map knows about what's being edited, as answers keyed by question (src/prefill.ts), so people only
 * change what's different. `copy` turns an existing event into a new one (same details, new date). null = nothing
 * to edit here (a sector layer, or a map without its own sheet).
 */
export function formAnswers(
  kind: EditKind,
  context: GraphNode | null = null,
  item: (Item & Partial<CoalitionEvent & Project & Action>) | null = null,
  opts: { copy?: boolean } = {},
): URLSearchParams | null {
  // Sector layers (src/sectors.ts) and the money & opposition layer aren't in the sheet, so there's nothing to edit.
  if ((context as { sector?: string } | null)?.sector) return null;
  // Only Massachusetts has its own sheet; elsewhere suggestions go to the note to the map team.
  if (!currentMap.editable) return null;
  const which = { org: "Which organization is this about?", event: "Which event is this about?", project: "Which project is this about?", action: "Which action or volunteer opportunity is this about?" } as const;
  const orgEntry = kind === "org" ? liveEntry("org", which.org) : liveEntry(kind, "Organization");
  const coalitionEntry = liveEntry(kind, "Coalition");
  const itemEntry = kind !== "org" ? liveEntry(kind, which[kind]) : undefined;
  const params = prefill(kind, context, item as CoalitionEvent | Project | Action | null, !!opts.copy) ?? new URLSearchParams();
  if (context?.kind === "org") {
    if (orgEntry) params.set(orgEntry, orgLabel(context));
  } else if (context?.kind === "coalition") {
    if (coalitionEntry) params.set(coalitionEntry, coalitionLabel(context));
    // a coalition's item hosted by one of its member orgs: fill that in too
    const host = item?.host_org_id ? hostOrgs.get(item.host_org_id) : null;
    if (host && orgEntry && kind !== "org") params.set(orgEntry, orgLabel(host));
  }
  if (item && itemEntry && !opts.copy && (kind === "event" || kind === "project" || kind === "action")) params.set(itemEntry, itemLabel(kind, item));
  return params;
}

/** Opens the note to the map team; if it can't open here, the About page's Contact us form. */
export function writeToTeam(from: string): void {
  if (!openFeedback(from)) location.href = "about#contact";
}

export function createFab(parent: HTMLElement, getContext: () => GraphNode | null): void {
  const wrap = h("div", { class: "fab-wrap" });
  const menu = h("div", { class: "fab-menu", role: "menu" });
  const btn = h(
    "button",
    { class: "fab", "aria-label": "Suggest an edit or addition", "aria-expanded": "false", title: "Suggest an edit or addition" },
    "+",
  );
  wrap.appendChild(menu);
  wrap.appendChild(btn);
  parent.appendChild(wrap);

  const setOpen = (open: boolean) => {
    wrap.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
    if (open) render();
  };

  function item(kind: FormKind, label: string, hint: string): HTMLElement {
    // Dec 6 (Nathan): the map's own forms open here ("take out the google form links"); on maps without their own
    // sheet, both items open the note to the map team.
    const quick = currentMap.editable && kind !== "feedback";
    const el = h("button", { type: "button", class: "fab-item", role: "menuitem" });
    el.appendChild(h("span", { class: "fab-item-label" }, label));
    el.appendChild(h("span", { class: "fab-item-hint" }, hint));
    el.addEventListener("click", () => {
      setOpen(false);
      // Adding an event/project/action, or updating the open organization or coalition: the map's own form.
      if (quick) openQuickForm(kind as EditKind, getContext());
      else writeToTeam(label);
    });
    return el;
  }

  function render() {
    menu.replaceChildren();
    if (!currentMap.editable) {
      menu.appendChild(item("feedback", "Suggest a correction or addition", `The ${currentMap.name} map isn't connected to its own forms yet`));
      menu.appendChild(item("feedback", "Write to the map team", "Feedback, questions, ideas"));
      return;
    }
    const ctx = getContext();
    const org = ctx?.kind === "org" ? ctx : null;
    const coalition = ctx?.kind === "coalition" ? ctx : null;
    const where = org ? ` · ${org.abbrev || org.name}` : coalition ? ` · ${coalition.abbrev}` : "";
    menu.appendChild(
      item("org", org ? `Update ${org.abbrev || org.name}` : coalition ? `Update ${coalition.abbrev || coalition.name}` : "Add or update an organization",
        "Fill in what's missing or out of date"),
    );
    menu.appendChild(item("event", "Add or edit an event", `Public events${where}`));
    menu.appendChild(item("project", "Add or edit a project", `Projects that need help${where}`));
    menu.appendChild(item("action", "Add or edit an action or volunteer opportunity", `Ways for people to help${where}`));
    menu.appendChild(item("feedback", "Write to the map team", "Feedback, questions, ideas"));
  }

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    setOpen(!wrap.classList.contains("open"));
  });
  document.addEventListener("click", (e) => {
    if (!wrap.contains(e.target as Node)) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });

  // MOCKUP ONLY (Add 1, Dec 6): the About page's "Add to the map" button lands here with ?mkadd=…
  const mk = new URLSearchParams(location.search).get("mkadd");
  if (mk) {
    const go = () => {
      if (mk === "menu") setOpen(true);
      else if (mk === "tip") {
        wrap.classList.add("mk-tip");
        const tip = h("div", { class: "mk-tip-box", role: "status" }, "Press + to add a group, event, project or action");
        wrap.appendChild(tip);
        btn.addEventListener("click", () => { wrap.classList.remove("mk-tip"); tip.remove(); }, { once: true });
      } else if (/^(org|event|project|action)$/.test(mk)) openQuickForm(mk as EditKind, null);
    };
    const wait = () => {
      const boot = document.getElementById("boot");
      if (!boot || boot.classList.contains("done")) setTimeout(go, 600);
      else setTimeout(wait, 250);
    };
    wait();
  }
}
