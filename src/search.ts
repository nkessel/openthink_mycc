// Type-ahead search over coalitions, orgs, events and projects (used by the graph,
// the geographic map, and the Organizations list).
import { currentMap } from "./maps";
import type { DataFile } from "./types";
import { allActions, allEvents, allProjects } from "./owners";
import { sectorById } from "./sectors";
import { count as countUse } from "./usage";

/** "Palestinian rights · " in front of a sector layer's results, so they read as part of that layer. */
const sec = (x: { sector?: string }) => { const s = sectorById(x.sector); return s ? `${s.label} · ` : ""; };

export type SearchKind = "coalition" | "org" | "event" | "project" | "action" | "place";

export interface SearchItem {
  id: string;
  kind: SearchKind;
  label: string;
  sub: string;
  /** Extra words that should match (abbreviations, tags, locations). */
  keywords: string;
  /** For an event, project or action: the group or coalition it belongs to. */
  ownerId?: string;
  lat?: number;
  lng?: number;
}

const KIND_LABEL: Record<SearchKind, string> = {
  coalition: "Coalition",
  org: "Organization",
  event: "Event",
  project: "Project",
  action: "Action",
  place: "Place",
};

export function allNodesForSearch(data: DataFile): SearchItem[] {
  return [
    ...data.coalitions.map((c) => ({
      id: c.id, kind: "coalition" as const, label: c.name, sub: c.sector ? `${sec(c)}${c.member_count} groups` : `${c.abbrev} · ${c.member_count} member ${c.member_count === 1 ? "group" : "groups"}`,
      keywords: `${c.abbrev} ${c.focus_tags.join(" ")}`,
    })),
    ...data.organizations.map((o) => ({
      id: o.id, kind: "org" as const, label: o.name, sub: sec(o) + [o.abbrev, o.geographic_focus].filter(Boolean).join(" · "),
      keywords: `${o.abbrev || ""} ${(o.topic_tags || []).join(" ")} ${o.geographic_focus}`,
      lat: o.remote ? undefined : o.lat, lng: o.remote ? undefined : o.lng,
    })),
  ];
}

export function everythingForSearch(data: DataFile): SearchItem[] {
  return [
    ...allNodesForSearch(data),
    ...allEvents(data).map(({ event: e, owner }) => ({
      id: e.id, kind: "event" as const, ownerId: owner.node.id, label: e.name, sub: `${sec(e)}${owner.abbrev} · ${e.date.slice(0, 10)} · ${e.location || ""}`,
      keywords: `${e.location || ""} ${owner.name}`, lat: e.online ? undefined : e.lat, lng: e.online ? undefined : e.lng,
    })),
    ...allProjects(data).map(({ project: p, owner }) => ({
      id: p.id, kind: "project" as const, ownerId: owner.node.id, label: p.name, sub: `${sec(p)}${owner.abbrev} · ${p.status}`,
      keywords: `${p.location || ""} ${owner.name} ${p.skills_needed.join(" ")}`,
      lat: p.online ? undefined : p.lat, lng: p.online ? undefined : p.lng,
    })),
  ];
}

/** Everything on the network map: groups, coalitions, events, projects, actions and volunteer roles (Nov 12: "Search the map"). */
export function mapSearchItems(data: DataFile): SearchItem[] {
  return [
    ...everythingForSearch(data),
    ...allActions(data).map(({ action: a, owner }) => ({
      id: a.id, kind: "action" as const, ownerId: owner.node.id, label: a.name,
      sub: `${sec(a as { sector?: string })}${a.kind === "role" ? "Volunteer role · " : ""}${owner.abbrev}`,
      keywords: `${owner.name} ${a.kind === "role" ? "volunteer role" : ""}`,
    })),
  ];
}

export function matchItems(items: SearchItem[], q: string, limit = 8): SearchItem[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const scored: { item: SearchItem; score: number }[] = [];
  for (const item of items) {
    const name = item.label.toLowerCase();
    const hay = `${name} ${item.sub.toLowerCase()} ${item.keywords.toLowerCase()}`;
    if (!words.every((w) => hay.includes(w))) continue;
    let score = 0;
    const abbrev = item.keywords.toLowerCase().split(/\s+/)[0];
    if (abbrev && abbrev === q.toLowerCase()) score += 5; // "mycc" → the coalition first
    if (name.startsWith(q.toLowerCase())) score += 3;
    if (words.every((w) => name.includes(w))) score += 2;
    if (item.kind === "coalition") score += 0.5;
    scored.push({ item, score });
  }
  scored.sort((a, b) => b.score - a.score || a.item.label.localeCompare(b.item.label));
  return scored.slice(0, limit).map((s) => s.item);
}

export interface SearchOptions {
  placeholder?: string;
  /** Called with the typed text when nothing matches (e.g. to look up a place). */
  extra?: (q: string) => Promise<SearchItem[]>;
}

export function createNodeSearch(
  items: SearchItem[],
  onPick: (id: string, item: SearchItem) => void,
  opts: SearchOptions = {},
): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "search-box";
  const input = document.createElement("input");
  input.type = "search";
  input.placeholder = opts.placeholder || "Search groups and coalitions…";
  input.setAttribute("aria-label", input.placeholder);
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-expanded", "false");
  const list = document.createElement("div");
  list.className = "search-results";
  list.setAttribute("role", "listbox");
  wrap.appendChild(input);
  wrap.appendChild(list);

  let results: SearchItem[] = [];
  let active = 0;
  let seq = 0;
  let timer: number | undefined;
  // Dec 15: count a search once the person stops typing, and whether it found anything (never the words).
  let countTimer: number | undefined;
  let lastCounted = "";
  const countSearch = () => {
    const q = input.value.trim().toLowerCase();
    if (q.length < 2 || q === lastCounted) return;
    lastCounted = q;
    countUse("Search", { found: results.length > 0 });
  };

  const close = () => {
    list.replaceChildren();
    list.classList.remove("open");
    input.setAttribute("aria-expanded", "false");
  };
  const pick = (item: SearchItem) => {
    input.value = item.label;
    // a place lookup still on its way must not reopen the list after a pick
    seq++;
    window.clearTimeout(timer);
    close();
    window.clearTimeout(countTimer);
    countUse("Search pick", { kind: item.kind });
    onPick(item.id, item);
  };
  const render = () => {
    list.replaceChildren();
    results.forEach((r, i) => {
      const row = document.createElement("div");
      row.className = `search-result${i === active ? " active" : ""}`;
      row.setAttribute("role", "option");
      const name = document.createElement("span");
      name.className = "search-name";
      name.textContent = r.label;
      const sub = document.createElement("span");
      sub.className = "search-sub";
      sub.textContent = [KIND_LABEL[r.kind], r.sub].filter(Boolean).join(" · ");
      row.append(name, sub);
      row.addEventListener("mousedown", (e) => {
        e.preventDefault();
        pick(r);
      });
      list.appendChild(row);
    });
    list.classList.toggle("open", results.length > 0);
    input.setAttribute("aria-expanded", String(results.length > 0));
  };
  const update = async () => {
    const q = input.value.trim();
    const mine = ++seq;
    results = matchItems(items, q);
    active = 0;
    render();
    if (q.length >= 3 && opts.extra && results.length < 3) {
      const more = await opts.extra(q).catch(() => []);
      if (mine !== seq) return;
      results = [...results, ...more].slice(0, 8);
      render();
    }
  };

  input.addEventListener("input", () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(update, opts.extra ? 250 : 0);
    window.clearTimeout(countTimer);
    countTimer = window.setTimeout(countSearch, 1500);
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { active = Math.min(active + 1, results.length - 1); render(); e.preventDefault(); }
    else if (e.key === "ArrowUp") { active = Math.max(active - 1, 0); render(); e.preventDefault(); }
    else if (e.key === "Enter" && results[active]) { pick(results[active]); e.preventDefault(); }
    else if (e.key === "Escape") close();
  });
  input.addEventListener("blur", () => setTimeout(close, 120));
  return wrap;
}

/** Place-search box for each map: west,north,east,south (null = anywhere in the US). */
const PLACE_BOX: Record<string, string | null> = { ma: "-73.6,43.0,-69.8,41.2", vt: "-73.5,45.1,-71.4,42.7", or: "-124.7,46.3,-116.4,41.9", us: null };

/** Look up a place on the current map (OpenStreetMap Nominatim; no key needed, light use only). */
export async function findPlaces(q: string): Promise<SearchItem[]> {
  const box = PLACE_BOX[currentMap.id];
  const url =
    "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=4&countrycodes=us" +
    (box ? `&viewbox=${box}&bounded=1` : "") + "&q=" + encodeURIComponent(q);
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) return [];
  const rows = (await res.json()) as { place_id: number; display_name: string; lat: string; lon: string }[];
  return rows.map((r) => ({
    id: `place:${r.place_id}`, kind: "place" as const, label: r.display_name.split(",")[0],
    sub: r.display_name.split(",").slice(1, 3).join(",").trim(), keywords: "",
    lat: Number(r.lat), lng: Number(r.lon),
  }));
}
