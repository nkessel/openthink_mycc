import type { DataFile, Project, GraphNode } from "./types";
import { richText } from "./richtext";
import { allProjects, ownerBadge, type Owner, sectorAttrs, sectorPill } from "./owners";
import { itemButtons, joinLine, wantsHelp } from "./links";
import { showItemCard } from "./itemcard";
import { isPast, showPast } from "./past";
import { makeFoldable } from "./dom";
import { h, clear } from "./dom";
import { staleNotice } from "./notice";
import { createItemFilters, placeFor, termsMatch } from "./itemfilters";

export interface ProjectsView {
  el: HTMLElement;
  refresh(): void;
}

export interface ProjectsCallbacks {
  onCoalitionClick(node: GraphNode): void;
}

interface Row {
  project: Project;
  owner: Owner;
}

export function createProjectsView(
  data: DataFile,
  cb: ProjectsCallbacks,
): ProjectsView {
  const wrap = h("div", { class: "list-view" });

  const rows: Row[] = allProjects(data);

  // Skill universe across all projects
  const skillSet = new Set<string>();
  for (const r of rows) for (const s of r.project.skills_needed) skillSet.add(s);
  const allSkills = Array.from(skillSet).sort();

  type StatusFilter = "all" | "active" | "planning" | "completed";
  let q = "";
  let statusFilter: StatusFilter = "all";
  const selectedSkills = new Set<string>();

  // ---- Toolbar ----
  const toolbar = h("div", { class: "list-toolbar" });
  toolbar.appendChild(h("h2", {}, "Projects"));
  const count = h("span", { class: "count" }, "");
  toolbar.appendChild(count);

  const search = h("input", {
    class: "search",
    type: "search",
    placeholder: "Search topics, names, places…",
  }) as HTMLInputElement;
  search.addEventListener("input", () => {
    q = search.value.trim().toLowerCase();
    render();
  });
  toolbar.appendChild(search);

  const statusFilters = h("div", { class: "filters" });
  const statusDefs: { id: StatusFilter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "active", label: "Active" },
    { id: "planning", label: "Planning" },
  ];
  const statusChips = new Map<string, HTMLElement>();
  for (const f of statusDefs) {
    const chip = h(
      "button",
      { class: `chip ${statusFilter === f.id ? "active" : ""}` },
      f.label,
    );
    chip.addEventListener("click", () => {
      statusFilter = f.id;
      for (const [id, el] of statusChips) el.classList.toggle("active", id === statusFilter);
      render();
    });
    statusChips.set(f.id, chip);
    statusFilters.appendChild(chip);
  }
  toolbar.appendChild(statusFilters);
  wrap.appendChild(toolbar);

  const itemFilters = createItemFilters({ online: true, inView: true, freeFood: true, publicSwitch: true, helpWanted: true }, () => render());
  wrap.appendChild(itemFilters.el);

  // Second toolbar row for skill chips (so they wrap nicely)
  const skillBar = h("div", {
    class: "list-toolbar",
    style: "padding-top:8px;padding-bottom:8px;border-bottom:1px solid var(--border)",
  });
  skillBar.appendChild(
    h(
      "span",
      { class: "count", style: "color:var(--text-faint);font-size:11px;text-transform:uppercase;letter-spacing:0.06em" },
      "Skills needed",
    ),
  );
  const skillChips = h("div", { class: "filters" });
  for (const s of allSkills) {
    const chip = h("button", { class: "chip" }, s);
    chip.addEventListener("click", () => {
      if (selectedSkills.has(s)) {
        selectedSkills.delete(s);
        chip.classList.remove("active");
      } else {
        selectedSkills.add(s);
        chip.classList.add("active");
      }
      render();
    });
    skillChips.appendChild(chip);
  }
  skillBar.appendChild(skillChips);
  wrap.appendChild(skillBar);
  // On a phone the 20+ skill chips fold behind one button, like the other filters, so the projects come first.
  makeFoldable(skillBar, "skills");

  // ---- Body ----
  const body = h("div", { class: "list-body" });
  wrap.appendChild(body);

  function matches(r: Row): boolean {
    if (statusFilter !== "all" && r.project.status !== statusFilter) return false;
    if (selectedSkills.size > 0) {
      const need = r.project.skills_needed;
      let any = false;
      for (const s of selectedSkills) {
        if (need.includes(s)) { any = true; break; }
      }
      if (!any) return false;
    }
    const p = r.project;
    const hay = `${p.name} ${p.description} ${p.location || ""} ${(p.topic_tags || []).join(" ")} ${(p.skills_needed || []).join(" ")} ${r.owner.name} ${r.owner.abbrev}`;
    if (q && !termsMatch(q, hay)) return false;
    return itemFilters.test(facts(r, hay));
  }
  const ownerOf = (r: Row) => r.owner.node as unknown as { public_contact?: string; website?: string; name: string; lat?: number; lng?: number; remote?: boolean; kind?: string };
  const facts = (r: Row, hay = "") => {
    const p = r.project;
    return { hay, ...placeFor(p, ownerOf(r)), online: p.online, free_food: p.free_food, affiliated_only: p.affiliated_only, help_wanted: wantsHelp(p) };
  };
  // how many projects each switch would show (among those not hidden as past)
  const current = rows.filter((r) => !isPast("project", r.project));
  itemFilters.setCounts({
    freeFood: current.filter((r) => r.project.free_food).length,
    affiliated: current.filter((r) => r.project.affiliated_only).length,
    helpWanted: current.filter((r) => facts(r).help_wanted).length,
  });

  function render() {
    clear(body);
    // past ones only when Map settings → "Show past events, projects and actions" is on
    const filtered = rows.filter((r) => matches(r) && (showPast() || !isPast("project", r.project)));
    count.textContent = `${filtered.length} project${filtered.length === 1 ? "" : "s"}`;
    if (!filtered.length) {
      body.appendChild(h("div", { class: "list-empty" }, itemFilters.emptyReason() || "No projects match."));
      return;
    }
    for (const r of filtered) {
      const meta = h("div", { class: "meta-row" });
      meta.appendChild(
        h("span", { class: `pill status-${r.project.status}` }, r.project.status),
      );
      for (const s of r.project.skills_needed) {
        meta.appendChild(h("span", { class: "pill skill" }, s));
      }
      const card = h(
        "div",
        { class: `list-card${sectorAttrs(r.owner).cls}`, style: sectorAttrs(r.owner).style },
        h(
          "div",
          { class: "head" },
          ownerBadge(r.owner),
          h("div", { class: "coalition-name" }, r.owner.name), sectorPill(r.owner),
        ),
        h("div", { class: "name" }, r.project.name),
        h("div", { class: "desc rt" }, richText(r.project.description)),
        meta,
        r.project.status !== "completed" ? joinLine(r.project, ownerOf(r)) : null,
        itemButtons("project", r.project),
        staleNotice("project", r.owner.node, r.project.needs_info, r.project.verified, r.project),
      );
      card.querySelectorAll("a").forEach((a) => a.addEventListener("click", (ev) => ev.stopPropagation()));
      // a quick look at the project in a card, without leaving the page
      card.addEventListener("click", () => showItemCard(wrap, "project", r.project, r.owner, () => cb.onCoalitionClick(r.owner.node)));
      body.appendChild(card);
    }
  }

  render();
  window.addEventListener("openthink:showpast", () => render());
  return { el: wrap, refresh: render };
}
