import type { GraphNode } from "./types";
import { initials, relTime, shownType } from "./util";
import { h, clear } from "./dom";
import { mk, areaWords } from "./mock";
import { orgEvents, orgActions, orgProjects } from "./owners";
import { isPastEvent, isPastAction, isPastProject } from "./past";
import { fmtEventTime } from "./util";
import { topicsUrl } from "./topiclist";
import type { DataFile } from "./types";

// MOCKUP (Hover 1B / Hover 2): the richer hover card. Needs the map's data and its topic list.
type TRec = { host?: string; topics: string[] };
let mkTopics: { parents: { children: { id: string; label: string }[] }[]; records: TRec[] } | null = null;
let mkTopicsLoading = false;
function mkTopTopics(id: string, then: () => void): string[] {
  if (!mkTopics) {
    if (!mkTopicsLoading) { mkTopicsLoading = true; fetch(topicsUrl()).then((r) => r.json()).then((j) => { mkTopics = j; then(); }).catch(() => {}); }
    return [];
  }
  const label = new Map<string, string>();
  for (const p of mkTopics.parents) for (const c of p.children) label.set(c.id, c.label);
  const n = new Map<string, number>();
  for (const r of mkTopics.records) if (r.host === id) for (const t of r.topics) if (t !== "broad") n.set(t, (n.get(t) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => label.get(t) || t);
}
function mkRich(node: GraphNode, counts: ActivityCounts, rerender: () => void): HTMLElement[] {
  const data = (window as unknown as { __mkData?: DataFile }).__mkData;
  const logo = (node as { logo?: string }).logo;
  const color = node.kind === "coalition" ? node.color : "#3a3a4a";
  const swatch = logo
    ? h("div", { class: "swatch mk-logo", style: node.kind === "coalition" ? `border-color:${color}` : "" }, h("img", { src: logo, alt: "" }))
    : h("div", { class: "swatch", style: node.kind === "coalition" ? `background:${color}` : "background:#3a3a4a;color:#e5e7eb" }, node.kind === "coalition" ? node.abbrev || initials(node.name) : initials(node.name));
  const area = node.kind === "coalition" ? node.geographic_scope : node.geographic_focus;
  const sw = mk("statewide1");
  const areaTxt = area ? (sw === "D" ? area : areaWords(area, sw)) : "";
  const sub = node.kind === "coalition"
    ? [areaTxt, "coalition"].filter(Boolean).join(" ")
    : [node.abbrev, shownType(node.type), areaTxt].filter(Boolean).join(" · ");
  const out: HTMLElement[] = [h("div", { class: "header" }, swatch, h("div", {}, h("div", { class: "title" }, node.name), sub ? h("div", { class: "subtitle" }, sub) : null))];
  if (node.description) out.push(h("div", { class: "mk-tt-desc" }, node.description));
  if (data) {
    const evs = (node.kind === "coalition" ? node.events : orgEvents(data, node)).filter((x) => !isPastEvent(x)).sort((a, b) => a.date.localeCompare(b.date));
    if (evs[0]) out.push(h("div", { class: "mk-tt-line" }, h("span", { class: "mk-tt-k" }, "Next"), h("span", {}, `${fmtEventTime(evs[0].date, evs[0].end, evs[0].recurrence)} · ${evs[0].name}`)));
    const roles = (node.kind === "coalition" ? node.actions || [] : orgActions(data, node)).filter((a) => a.kind === "role" && !isPastAction(a));
    if (roles.length) out.push(h("div", { class: "mk-tt-vol" }, roles.length === 1 ? "Volunteers wanted" : `Volunteers wanted · ${roles.length} roles`));
    void orgProjects; void isPastProject;
  }
  const tops = mkTopTopics(node.id, rerender);
  if (tops.length) out.push(h("div", { class: "mk-tt-topics" }, ...tops.map((t) => h("span", { class: "mk-tt-chip" }, t))));
  const style = mk("hover2");
  const bits = ([[counts.projects, "project"], [counts.events, "event"], [counts.actions, "action"]] as [number, string][]).filter(([v]) => v > 0);
  if (node.kind === "coalition") bits.unshift([node.member_count, "member group"]);
  if (style === "B") out.push(h("div", { class: "stats mk-tt-stats" }, ...bits.map(([v, l]) => h("div", { class: "stat" }, h("div", { class: "val" }, String(v)), h("div", { class: "lbl" }, `${l}s`)))));
  else if (style === "C" && bits.length) out.push(h("div", { class: "mk-tt-count" }, bits.map(([v, l]) => `${v} ${l}${v === 1 ? "" : "s"}`).join(" · ")));
  return out;
}

export interface ActivityCounts { projects: number; events: number; actions: number }

export interface Tooltip {
  /** Lets the graph say how many projects / events / actions a node has. */
  setCounts(fn: (node: GraphNode) => ActivityCounts): void;
  show(node: GraphNode, x: number, y: number): void;
  hide(): void;
  move(x: number, y: number): void;
}

export function createTooltip(): Tooltip {
  const el = document.createElement("div");
  el.className = "tooltip";
  document.body.appendChild(el);

  let currentNode: GraphNode | null = null;
  let counts: ((node: GraphNode) => ActivityCounts) | null = null;

  function position(x: number, y: number) {
    const rect = el.getBoundingClientRect();
    let left = x + 14;
    let top = y + 14;
    if (left + rect.width > window.innerWidth - 8) {
      left = x - rect.width - 14;
    }
    if (top + rect.height > window.innerHeight - 8) {
      top = y - rect.height - 14;
    }
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }

  function stat(val: string | number, lbl: string): HTMLElement {
    return h(
      "div",
      { class: "stat" },
      h("div", { class: "val" }, String(val)),
      h("div", { class: "lbl" }, lbl),
    );
  }

  function activityStats(node: GraphNode): HTMLElement[] {
    const c = counts ? counts(node) : { projects: 0, events: 0, actions: 0 };
    return [stat(c.projects, "Projects"), stat(c.events, "Events"), stat(c.actions, "Actions")];
  }

  function render(node: GraphNode): HTMLElement[] {
    if (mk("hover1") === "B") {
      el.classList.add("mk-rich");
      return mkRich(node, counts ? counts(node) : { projects: 0, events: 0, actions: 0 }, () => {
        if (currentNode === node) { clear(el); for (const c of render(node)) el.appendChild(c); }
      });
    }
    el.classList.remove("mk-rich");
    if (node.kind === "coalition") {
      const ttl = node.abbrev || initials(node.name);
      return [
        h(
          "div",
          { class: "header" },
          h(
            "div",
            { class: "swatch", style: `background:${node.color}` },
            ttl,
          ),
          h(
            "div",
            {},
            h("div", { class: "title" }, node.name),
            h(
              "div",
              { class: "subtitle" },
              `${node.geographic_scope} coalition`,
            ),
          ),
        ),
        h(
          "div",
          { class: "stats" },
          stat(node.member_count, "Member groups"),
          ...activityStats(node),
        ),
        h(
          "div",
          { class: "footer" },
          `Last updated ${relTime(node.last_activity)}`,
        ),
      ];
    } else {
      const ttl = initials(node.name);
      return [
        h(
          "div",
          { class: "header" },
          h(
            "div",
            {
              class: "swatch",
              style: "background:#3a3a4a;color:#e5e7eb",
            },
            ttl,
          ),
          h(
            "div",
            {},
            h("div", { class: "title" }, node.name),
            h(
              "div",
              { class: "subtitle" },
              [node.abbrev, shownType(node.type), node.geographic_focus].filter(Boolean).join(" · "),
            ),
          ),
        ),
        h(
          "div",
          { class: "stats" },
          stat(node.coalition_ids.length, "Coalitions"),
          ...activityStats(node),
          stat(relTime(node.last_activity), "Last updated"),
        ),
      ];
    }
  }

  return {
    setCounts(fn) {
      counts = fn;
    },
    show(node, x, y) {
      const v = (window as unknown as { __mkV?: number }).__mkV ?? 0;
      if (currentNode !== node || el.dataset.mkv !== String(v)) {
        el.dataset.mkv = String(v);
        currentNode = node;
        clear(el);
        for (const child of render(node)) el.appendChild(child);
      }
      el.classList.add("visible");
      position(x, y);
    },
    hide() {
      currentNode = null;
      el.classList.remove("visible");
    },
    move(x, y) {
      if (!currentNode) return;
      position(x, y);
    },
  };
}
