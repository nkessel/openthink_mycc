import "./styles.css";
import { displayControls, initDisplay, largePrint, onDisplayChange } from "./display";
import { initCrashNotes } from "./crashnotes";

initCrashNotes(); // Dec 6: only with ?debug=1, for the iPhone group-tap crash

initDisplay();
import type { Action, CoalitionEvent, DataFile, GraphNode, Project, Thought } from "./types";
import { createTopbar, type TopTab } from "./topbar";
import { createSidebar } from "./sidebar";
import { createGraph } from "./graph";
import { createTooltip } from "./tooltip";
import { createDrawer } from "./drawer";
import { findItem, showItemCard, setCardActions } from "./itemcard";
import { createControls } from "./controls";
import { h, clear } from "./dom";
import { applyKindStyle } from "./kinds.config";
applyKindStyle(); // item-type colours from kinds.config.ts
import { webLogo, tinyLogo } from "./weblogos";
import { createFeedbackButton, openFeedback } from "./feedbackbtn";
import { createFab, setFormLabelData, setItemLabelData } from "./fab";
import { setPrefillData } from "./prefill";
import { checkSources, keepVerified } from "./sourcecheck";
import { showUnverified } from "./unverified";
import { lazyPage, preloadWhenQuiet } from "./lazypage";
import { atFallback, geoCanLocate } from "./placed";
import { setQuickFormData } from "./quickform";
import { applyMapChoices } from "./forms.live";
import { handleLoginLink } from "./auth";
import { setupSidebarToggle, createMapLegend, captureLandText } from "./sidebar";

captureLandText(); // before the loading screen goes away
import { currentMap, MAPS, type MapDef } from "./maps";
import { rollRecurringForward } from "./recurrence";
import { parseEventDate } from "./util";
import { attachSectors, createSectorSection } from "./sectors";
import { attachMoney, createMoneySection } from "./money";
import { count as countUse, showUsageNote } from "./usage";
import { Scope } from "./remount";

// The splash in index.html shows a progress bar; these tell it how far along we really are.
type BootWindow = Window & { bootPhase?: (p: "build") => void; bootProgress?: (p: number, label?: string) => void; bootDetail?: (text: string) => void; bootDone?: () => void; bootHeld?: boolean; bootRelease?: () => void; bootDetailPendingMs?: () => number; bootAfterLines?: (cb: () => void, maxMs: number) => void };
/** The loading screen's one line of text: short, true, and about the people on the map. */
function bootDetail(text: string) {
  bootWin.bootDetail?.(text);
}
const bootWin = window as BootWindow;
function bootProgress(p: number) {
  bootWin.bootProgress?.(p);
}

/** Fill the bar, then fade out the splash that index.html shows while the data and map load. */
function hideBoot() {
  const el = document.getElementById("boot");
  if (!el) return;
  bootWin.bootDone?.();
  const go = () => {
    el.classList.add("done");
    setTimeout(() => el.remove(), 600);
    setTimeout(showUsageNote, 1200);
  };
  // Someone pressed "Keep this screen open": wait for their "Open the map".
  if (bootWin.bootHeld) {
    bootDetail("Everything is loaded. Open the map when you're ready.");
    bootWin.bootRelease = go;
    return;
  }
  // Otherwise let the last loading lines finish (they speed up now); the bar fills as they do, then the map opens.
  const open = () => (bootWin.bootHeld ? (bootWin.bootRelease = go) : go());
  if (bootWin.bootAfterLines) bootWin.bootAfterLines(open, 1800);
  else setTimeout(open, 250);
}

async function main() {
  document.title = currentMap.fullTitle;
  const app = document.getElementById("app")!;
  clear(app);

  // Fetch data
  // The map's name at the top of the loading screen, and the welcome line while the data is on its way
  const bootTitle = document.querySelector<HTMLElement>("#boot .boot-title");
  if (bootTitle) bootTitle.textContent = currentMap.fullTitle;
  // the page's one level-one heading: for screen readers only (the visible name is the gradient title in the top bar)
  const pageTitle = document.getElementById("page-title");
  if (pageTitle) pageTitle.textContent = currentMap.fullTitle;
  // When the map reloads itself for newer data (applyLateUpdate), the small card says what's new instead of welcoming
  // again, and skips the counts you just saw (Nathan picked Load 4B, 2026-12-02).
  const quick = !!document.getElementById("boot")?.classList.contains("quick");
  if (quick) {
    let line = "";
    try { line = sessionStorage.getItem(REFRESH_KEY) || ""; sessionStorage.removeItem(REFRESH_KEY); } catch { /* ignore */ }
    bootDetail(line || REFRESH_FALLBACK);
  } else {
    const WELCOME = ["Inviting everyone to a seat at the table\u2026", "Making room for every voice\u2026"];
    let v = 0;
    try { v = Number(localStorage.getItem("openthink.visits")) || 0; } catch { /* private mode */ }
    bootDetail(WELCOME[v % WELCOME.length]);
  }
  let data: DataFile;
  try {
    bootProgress(0.03);
    data = await loadData();
  } catch (err) {
    createTopbar(app, { onTabChange: () => {} });
    app.appendChild(
      h(
        "div",
        { class: "stub" },
        h(
          "div",
          { class: "inner" },
          h("h2", {}, "Couldn't load data"),
          h("p", {}, (err as Error).message),
        ),
      ),
    );
    return;
  }

  mounted = await build(data, app, quick);
  // Newer data that arrived while the map was still being built goes in now (applyLateUpdate).
  if (pendingUpdate) { const d = pendingUpdate; pendingUpdate = null; applyLateUpdate(undefined, d); }
}

/** What one build of the map leaves behind: its element, what it hooked onto the page, and its graph. */
interface Mounted {
  app: HTMLElement;
  scope: Scope;
  graph: ReturnType<typeof createGraph>;
}
let mounted: Mounted | null = null;
let pendingUpdate: DataFile | null = null;

/**
 * Build the map into `app` from `data`. `quick` skips the loading screen's counting lines; `soft` is a rebuild with
 * newer data behind the map that is already showing (no loading screen at all).
 */
async function build(data: DataFile, app: HTMLElement, quick: boolean, soft = false): Promise<Mounted> {
  if (!soft) bootWin.bootPhase?.("build"); // the bar's second stage follows the lines below
  // The loading lines: a warm verb, then a true count from the data (Nathan picked Load 2A, 2026-12-02).
  // The first number in each line counts up on screen (countUp in index.html).
  const n = (verb: string, count: number, label: string) => `${verb} ${count} ${label}\u2026`;
  if (!quick) {
    bootDetail(n("Gathering", data.coalitions.length, "coalitions"));
    bootDetail(n("Meeting", data.organizations.length, "groups"));
    bootDetail(n("Linking", data.edges.length, "coalition memberships"));
  }
  await attachThoughts(data);
  // Sector layers (Map settings → Social justice) that this browser has switched on.
  const sectorsOn = await attachSectors(data, currentMap.id);
  const moneyOnMap = await attachMoney(data, currentMap.id);
  // Recurring events carry one stored date; show their next occurrence.
  for (const n of [...data.coalitions, ...data.organizations]) if (n.events) rollRecurringForward(n.events);
  const groups = [...data.coalitions, ...data.organizations];
  for (const g of groups) g.logo = webLogo(g.logo); // small WebP copies (src/weblogos.ts)
  const bridges = data.organizations.filter((o) => (o.coalition_ids?.length || 0) > 1).length;
  const facts: string[] = [];
  if (bridges) facts.push(n("Finding", bridges, "groups that work across coalitions"));
  // "Connecting N groups across N towns": each placed group goes to its nearest town centre (the map's states' town lists)
  if (currentMap.geo.length) {
    try {
      const lists = await Promise.all(currentMap.geo.map(async (p) => {
        const res = await fetch(`${import.meta.env.BASE_URL}geo/${p}-town-centroids.json`);
        return Object.entries((await res.json()) as Record<string, [number, number]>).map(([n, at]) => [`${p}:${n}`, at] as [string, [number, number]]);
      }));
      const centres = lists.flat();
      const towns = new Set<string>();
      let placed = 0;
      for (const o of data.organizations) {
        if (o.remote || !Number.isFinite(o.lat) || !Number.isFinite(o.lng) || atFallback(o.lat, o.lng)) continue;
        let best = "", bd = Infinity;
        for (const [name, [la, ln]] of centres) {
          const d = (la - o.lat) ** 2 + ((ln - o.lng) * 0.74) ** 2;
          if (d < bd) { bd = d; best = name; }
        }
        if (best && Math.sqrt(bd) < 0.08) { towns.add(best); placed++; } // within ~9 km of a town centre
      }
      if (towns.size > 1) facts.push(n("Connecting", placed, `groups across ${towns.size} towns`));
    } catch {
      /* no towns list: skip this line */
    }
  }
  const now = Date.now();
  const eventsWithin = (days: number) => groups.flatMap((g) => g.events || []).filter((e) => {
    const t = e.date ? parseEventDate(e.date).getTime() : NaN;
    return t >= now - 12 * 3600e3 && t <= now + days * 864e5;
  }).length;
  const week = eventsWithin(7), month = eventsWithin(30);
  if (week) facts.push(n("Finding", week, week === 1 ? "event this week" : "events this week"));
  if (month) facts.push(n("Finding", month, month === 1 ? "event in the next 30 days" : "events in the next 30 days"));
  const projectsNow = groups.flatMap((g) => g.projects || []).filter((p) => (p.status || "active") === "active").length;
  if (projectsNow) facts.push(n("Finding", projectsNow, projectsNow === 1 ? "project underway" : "projects underway"));
  const today = new Date().toISOString().slice(0, 10);
  const acts = groups.flatMap((g) => g.actions || []).filter((a) => !a.deadline || a.deadline >= today);
  const roles = acts.filter((a) => a.kind === "role").length;
  if (acts.length - roles) facts.push(n("Finding", acts.length - roles, acts.length - roles === 1 ? "action you can take" : "actions you can take"));
  if (roles) facts.push(n("Finding", roles, roles === 1 ? "volunteer opportunity" : "volunteer opportunities"));
  // a different order each visit, so a quick load still shows something new
  for (let i = facts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [facts[i], facts[j]] = [facts[j], facts[i]]; }
  if (!quick) for (const f of facts) bootDetail(f);
  // The map's first view uses the 32px copies for groups (graph.ts sharpens them later); coalitions are few and large.
  const logosReady = preloadLogos([...data.coalitions.map((c) => c.logo), ...data.organizations.map((o) => tinyLogo(o.logo))]);

  // Everything below hooks onto the page; the scope records it so a rebuild with newer data can unhook this copy.
  const scope = new Scope();
  try {
  scope.begin();
  let activeTab: TopTab = "map";

  const topbar = createTopbar(
    app,
    {
      onTabChange: (t) => setTab(t),
      onHome: () => {
        setTab("map");
        graphApi?.exitFocus();
        drawerApi?.close();
        graphApi?.setSelectedNode(null);
      },
    },
    activeTab,
  );

  // ---- Shared content area (one of these is visible at a time) ----
  // <main>: the page's main landmark, so screen-reader users can jump past the top bar
  const content = h("main", { class: "content" });
  // the hidden level-one heading belongs inside <main> (index.html puts it outside until now)
  const pageTitleEl = document.getElementById("page-title");
  if (pageTitleEl) content.appendChild(pageTitleEl);
  // Make content fill the remaining space
  content.style.position = "relative";
  content.style.overflow = "hidden";
  app.appendChild(content);

  // ----- Map view (sidebar + graph + drawer) -----
  const mapView = h("div", { class: "view map", style: "height:100%" });
  mapView.style.display = "grid";
  content.appendChild(mapView);

  const tooltip = createTooltip();

  let graphApi: ReturnType<typeof createGraph> | null = null;
  let drawerApi: ReturnType<typeof createDrawer> | null = null;

  const sidebar = createSidebar(mapView, data, {
    onChange: (visible) => {
      graphApi?.setVisibleCoalitions(visible);
    },
  });

  const graphContainer = h("div", {
    class: "graph-area",
    style: "position:relative;overflow:hidden",
  });
  mapView.appendChild(graphContainer);
  // Note on the map (Nathan, Oct 29): at the bottom, just above the legend and Reset view (Nov 6). The × hides it for this visit; drag it anywhere out of the way.
  let noteHidden = false;
  try { noteHidden = sessionStorage.getItem("openthink.devnote") === "1"; } catch { /* ignore */ }
  if (!noteHidden) {
    const link = h("a", { href: "about#contact" }, "please let us know");
    link.addEventListener("click", (e) => { if (!(e as MouseEvent).metaKey && !(e as MouseEvent).ctrlKey && openFeedback("note at the bottom")) e.preventDefault(); });
    const close = h("button", { type: "button", class: "dev-note-x", "aria-label": "Hide this note", title: "Hide this note" }, "\u00d7");
    const note = h("div", { class: "dev-note", role: "note", title: "Drag to move" },
      h("span", {}, "Note: this map is currently in development and uses data gathered from organization websites.  If you see any inaccuracies, ", link),
      close,
    );
    close.addEventListener("click", () => {
      note.remove();
      try { sessionStorage.setItem("openthink.devnote", "1"); } catch { /* ignore */ }
    });
    graphContainer.appendChild(note);
    // Drag the note (not its link or ×) anywhere inside the map; it stays where it is put for this visit.
    let drag: { id: number; dx: number; dy: number } | null = null;
    note.addEventListener("pointerdown", (e) => {
      if ((e.target as HTMLElement).closest("a, button") || e.button !== 0) return;
      const r = note.getBoundingClientRect();
      drag = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top };
      note.setPointerCapture(e.pointerId);
      note.classList.add("dragging");
      e.preventDefault();
      e.stopPropagation();
    });
    note.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const box = graphContainer.getBoundingClientRect();
      const w = note.offsetWidth, hh = note.offsetHeight;
      const x = Math.min(Math.max(0, e.clientX - box.left - drag.dx), Math.max(0, box.width - w));
      const y = Math.min(Math.max(0, e.clientY - box.top - drag.dy), Math.max(0, box.height - hh));
      Object.assign(note.style, { left: `${x}px`, top: `${y}px`, right: "auto", bottom: "auto", width: `${w}px`, maxWidth: "none", transform: "none" });
    });
    const drop = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      note.classList.remove("dragging");
    };
    note.addEventListener("pointerup", drop);
    note.addEventListener("pointercancel", drop);
  }
  setupSidebarToggle(mapView, sidebar.element(), graphContainer);

  drawerApi = createDrawer(graphContainer, data, {
    onOrgClick: (id) => {
      const org = data.organizations.find((o) => o.id === id);
      if (!org) return;
      const node: GraphNode = { ...org, kind: "org" };
      drawerApi!.open(node);
      graphApi?.setSelectedNode(node);
    },
    onCoalitionClick: (cid) => {
      const coalition = data.coalitions.find((c) => c.id === cid);
      if (!coalition) return;
      const node: GraphNode = { ...coalition, kind: "coalition" };
      drawerApi!.open(node);
      graphApi?.setSelectedNode(node);
    },
    // The pane never moves a map on its own; only these buttons do.
    onLocate: (where, node, it) => {
      if (where === "map") locateOnMap(node, it);
      else locateOnGeo(node, it);
    },
    canLocateGeo: (node, item) => geoCanLocate(node, item as { lat?: number; lng?: number } | undefined),
    currentView: () => activeTab,
  });

  // On a phone the details tray would cover the group you just opened, so with bubbles on we show only
  // the small summary card at the top; tapping it (or switching to Classic) opens the tray.
  const isMobile = () => window.innerWidth <= 900;
  const trayWouldBlockMap = () => isMobile() && !!graphApi?.bubblesOn();
  graphApi = createGraph(graphContainer, data, tooltip, {
    onNodeClick: (node) => {
      if (trayWouldBlockMap()) drawerApi!.close();
      else drawerApi!.open(node);
      graphApi!.setSelectedNode(node);
    },
    onOpenDetails: (node) => {
      drawerApi!.open(node);
      graphApi!.setSelectedNode(node);
    },
    onItemClick: (kind, item, owner) => {
      drawerApi!.openItem(kind, item, owner);
    },
    showsDetailsOf: (node) => (trayWouldBlockMap() ? !drawerApi!.showingItem() : drawerApi!.isOpen() && !drawerApi!.showingItem() && drawerApi!.current()?.id === node.id),
    onNodeDeselect: () => {
      drawerApi!.close();
      graphApi!.setSelectedNode(null);
    },
  });
  graphApi.setVisibleCoalitions(sidebar.getVisibleCoalitions());
  bootProgress(0.9);

  // The key to the map sits on the map itself.
  const linkBox = graphApi.orgLinkToggle().querySelector("input");
  createMapLegend(graphContainer, sectorsOn, linkBox ? { box: linkBox, count: (data.org_links || []).length } : undefined, moneyOnMap);

  // Controls panel — mounts inside the sidebar
  const controls = createControls(sidebar.controlsContainer(), {
    // The Bubbles/Classic switch lives on the map itself, so saved control state never overrides it.
    onSettingsChange: (partial) => {
      // These two belong to the switches on the map (and their copies in the sidebar), not to saved settings.
      const { showBubbles: _ignored, alwaysShow: _ignored2, ...rest } = partial;
      graphApi!.updateSettings(rest);
    },
    onGroupsChange: (rules) => graphApi!.setGroups(rules),
    onAnimate: () => graphApi!.kickSimulation(),
  });
  // While a group is open, its size sliders float on the map, open by default (Oct 29).
  graphContainer.appendChild(controls.focusPanel());
  // The org-to-org connections switch sits right under the coalitions list.
  sidebar.linksContainer().appendChild(graphApi.orgLinkToggle());
  // Money & opposition (maps with money data only), right under the connections switch.
  createMoneySection(sidebar.linksContainer(), currentMap.id);
  // Large print and Reduce motion (also in the top bar's Accessibility button).
  controls.advancedContainer().appendChild(displayControls());
  // Large print leaves out the Topics page; if it was showing, go back to the map.
  onDisplayChange(() => { if (largePrint() && activeTab === "topics") setTab("map"); });
  // "Social justice": one switch per sector layer, closed by default, just above Advanced display settings.
  createSectorSection(sidebar.controlsContainer(), currentMap.id);

  // The drawer is mounted inside the map view's graphContainer; we want
  // it to overlay other views too — re-parent it to content so it appears
  // above all views.
  if (drawerApi) {
    const drawerEl = graphContainer.querySelector(".drawer");
    if (drawerEl) content.appendChild(drawerEl);
  }

  // ----- The other pages: each loads the first time it's opened (or earlier, while nobody is using the page) -----
  const geoPage = lazyPage(content, "the geographic map", () => import("./geographic"), (m) => {
    const v = m.createGeographicView(data, {
      onNodeClick: (node) => {
        drawerApi!.open(node);
      },
      onItemClick: (_kind, id, at) => {
        const f = findItem(data, id);
        if (f) showItemCard(v.el, f.kind, f.item, f.owner, () => locateOnMap(f.owner.node), at);
      },
      onLocateMap: (node) => locateOnMap(node),
    });
    return v;
  });
  const eventsPage = lazyPage(content, "events", () => import("./events"), (m) =>
    m.createEventsView(data, { onCoalitionClick: (node) => openDetails(node) }));
  const orgsPage = lazyPage(content, "organizations", () => import("./orgs"), (m) =>
    m.createOrgsView(data, {
      onOrgClick: (node) => {
        drawerApi!.open(node);
        graphApi!.setSelectedNode(node);
      },
    }));
  const projectsPage = lazyPage(content, "projects", () => import("./projects"), (m) =>
    m.createProjectsView(data, { onCoalitionClick: (node) => openDetails(node) }));
  const actionsPage = lazyPage(content, "actions", () => import("./actions"), (m) =>
    m.createActionsView(data, { onCoalitionClick: (node) => openDetails(node) }));
  // Topics: streams of energy into topics; also loads public/topics*.json the first time it's shown.
  const topicsPage = lazyPage(content, "topics", () => import("./topics"), (m) => {
    const v = m.createTopicsView({
      hasGroup: (id) => data.coalitions.some((c) => c.id === id) || data.organizations.some((o) => o.id === id),
      logoOf: (id) => (data.coalitions.find((c) => c.id === id) ?? data.organizations.find((o) => o.id === id))?.logo || undefined,
      hasItem: (rid) => !!findItem(data, rid.slice(rid.indexOf(":") + 1)),
      openItem: (rid, at) => {
        const f = findItem(data, rid.slice(rid.indexOf(":") + 1));
        if (f) showItemCard(v.el, f.kind, f.item, f.owner, () => openGroup(f.owner.node.id), at);
      },
      onGroupClick: (id) => openGroup(id),
      data: () => data,
    });
    return v;
  });
  const pages = { geo: geoPage, events: eventsPage, orgs: orgsPage, projects: projectsPage, actions: actionsPage, topics: topicsPage } as const;
  function openGroup(id: string): boolean {
    const c = data.coalitions.find((x) => x.id === id);
    const o = data.organizations.find((x) => x.id === id);
    const node: GraphNode | null = c ? { ...c, kind: "coalition" } : o ? { ...o, kind: "org" } : null;
    if (!node) return false;
    openDetails(node);
    return true;
  }

  /** A group's full details in the pane, over whatever page you're on. Nothing moves. */
  function openDetails(node: GraphNode) {
    drawerApi!.open(node);
    graphApi!.setSelectedNode(node);
  }
  /** "Locate on strategy map": go to the group (and open the item, if one was asked for). */
  function locateOnMap(node: GraphNode, it?: { kind: "event" | "project" | "action"; item: CoalitionEvent | Project | Action }) {
    setTab("map");
    setTimeout(() => {
      graphApi!.setSelectedNode(node);
      graphApi!.focusOnNode(node.id);
      if (it) drawerApi!.openItem(it.kind, it.item, node);
      else if (!trayWouldBlockMap()) drawerApi!.open(node);
    }, 60);
  }
  /** "Locate on geographic map": the item's pin, or the group's place. */
  function locateOnGeo(node: GraphNode, it?: { kind: "event" | "project" | "action"; item: CoalitionEvent | Project | Action }) {
    setTab("geo");
    const pt = it?.item as { lat?: number; lng?: number } | undefined;
    void geoPage.get().then((v) => v.locate(node, it ? { kind: it.kind, id: it.item.id, lat: pt?.lat, lng: pt?.lng } : undefined));
    if (it) drawerApi!.openItem(it.kind, it.item, node);
    else drawerApi!.open(node);
  }
  setCardActions({
    details: (kind, item, owner) => drawerApi!.openItem(kind, item, owner.node),
    locateMap: (kind, item, owner) => locateOnMap(owner.node, { kind, item }),
    locateGeo: (kind, item, owner) => locateOnGeo(owner.node, { kind, item }),
    hasGeo: (_kind, item, owner) => geoCanLocate(owner.node, item as { lat?: number; lng?: number }),
  });

  // The browser's Back button goes to the tab you were on before, instead of leaving the site (Oct 24): each tab
  // change adds a history entry (#topics, #events…; the map has no hash), and Back/Forward switch tabs.
  const TAB_IDS: TopTab[] = ["map", "geo", "orgs", "events", "projects", "actions", "topics"];
  const tabFromHash = (): TopTab => {
    const h = location.hash.replace(/^#/, "") as TopTab;
    return TAB_IDS.includes(h) ? h : "map";
  };
  const urlFor = (tab: TopTab) => `${location.pathname}${location.search}${tab === "map" ? "" : `#${tab}`}`;
  const startTab = tabFromHash(); // a link like …/#events opens that tab
  try { history.replaceState({ tab: startTab }, "", urlFor(startTab)); } catch { /* ignore */ }
  window.addEventListener("popstate", (e) => {
    const t = ((e.state as { tab?: TopTab } | null)?.tab) ?? tabFromHash();
    if (t !== activeTab) setTab(t, false);
  });

  // Dec 15: which pages people open (usage.ts). Names as the top bar shows them.
  const PAGE_NAME: Record<TopTab, string> = { map: "Network map", geo: "Geographic map", orgs: "Organizations", events: "Events", projects: "Projects", actions: "Actions", topics: "Topics" };
  function setTab(tab: TopTab, remember = true) {
    if (tab !== activeTab) countUse("Open page", { page: PAGE_NAME[tab] ?? tab });
    if (remember && tab !== activeTab) {
      try { history.pushState({ tab }, "", urlFor(tab)); } catch { /* ignore */ }
    }
    activeTab = tab;
    topbar.setActive(tab);
    mapView.style.display = tab === "map" ? "grid" : "none";
    for (const [id, p] of Object.entries(pages)) p.holder.style.display = tab === id ? "block" : "none";
    if (tab === "topics") void topicsPage.get().then((v) => { if (activeTab === "topics") v.show(); });
    if (tab === "geo") void geoPage.get().then((v) => { if (activeTab === "geo") v.invalidate(); });
    if (tab !== "map" && tab in pages) void pages[tab as keyof typeof pages].get();
    drawerApi?.refresh(); // its "Locate on …" buttons depend on the page
    if (tab === "map") setTimeout(() => graphApi?.ensureInView(), 150);
    if (tab !== "map") {
      tooltip.hide();
      // The org details panel belongs to the map; don't leave it floating over the other tabs.
      graphApi?.exitFocus();
      drawerApi?.close();
      graphApi?.setSelectedNode(null);
    }
  }

  // "+" button for proposing edits/additions through the forms (pre-filled from the open drawer)
  setFormLabelData(data.organizations);
  if (currentMap.editable) applyMapChoices(data); // the form's coalition choices: the map's current coalitions
  setPrefillData(data);
  setQuickFormData(data);
  setItemLabelData([...data.coalitions, ...data.organizations]);
  // Sector groups aren't in the Google Sheet yet, so the forms aren't pre-filled with them.
  // Feedback button, always on the map: straight to the team (src/feedbackbtn.ts)
  createFeedbackButton(() => {
    const cur = drawerApi?.current() as { name?: string } | null;
    return [currentMap.name, activeTab, cur?.name].filter(Boolean).join(" · ");
  });
  createFab(content, () => {
    const cur = drawerApi?.current() ?? null;
    return cur && (cur as { sector?: string }).sector ? null : cur;
  });

  scope.end();
  // Give the logos a moment so the map doesn't open on empty circles (they keep loading after that anyway).
  await Promise.race([logosReady, new Promise((r) => setTimeout(r, 1500))]);
  scope.begin();
  if (startTab !== "map" && !(startTab === "topics" && largePrint())) setTab(startTab, false);
  else countUse("Open page", { page: PAGE_NAME[activeTab] ?? activeTab });
  // A link like …/?group=mycc opens the map zoomed in on that group, with its details open (Nov 19: the Group 1
  // outreach emails link "<group> is already on the map" here for groups with 3 or more items).
  const startGroup = new URLSearchParams(location.search).get("group");
  if (startGroup) {
    const c = data.coalitions.find((x) => x.id === startGroup);
    const o = data.organizations.find((x) => x.id === startGroup);
    const node: GraphNode | null = c ? { ...c, kind: "coalition" } : o ? { ...o, kind: "org" } : null;
    if (node) locateOnMap(node);
  }
  // Once the map is up and nobody is using the page for a moment, fetch the other pages in the background.
  preloadWhenQuiet([geoPage, eventsPage, orgsPage, projectsPage, actionsPage, topicsPage], 4000);

  // Escape closes drawer
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      graphApi?.exitFocus();
      drawerApi?.close();
      graphApi?.setSelectedNode(null);
    }
  });
  scope.end();
  return { app, scope, graph: graphApi! };
  } catch (err) {
    scope.dispose();
    throw err;
  }
}

/** Live data from the Google Sheet when configured, else the committed snapshot. */
let lastErrBg: unknown = null;
/**
 * The live sheet had something newer than what is shown, but arrived after the map was up (Oct 27: no more "The map
 * has new updates · Show them" note). If nobody has touched the page yet, the map takes it in place (Dec 24, Nathan:
 * "can you fix the issue where the whole map reloads when it loads the newer map data?"): a second copy is built with
 * the newer data under the one showing, starting from the same layout, the same page and the same open group, and the
 * old copy fades out. Only if that fails does the page reload (the small quick-start card, from the copy just saved).
 * If the page has been touched, the newer data is already saved and shows on the next visit or reload.
 */
let touched = false;
for (const ev of ["pointerdown", "keydown", "wheel", "touchstart"]) window.addEventListener(ev, () => { touched = true; }, { once: true, capture: true, passive: true });
const REFRESH_KEY = "openthink.refreshline";
const REFRESH_FALLBACK = "Updating the map with the latest groups and events\u2026";
/** The refresh card's line (Load 4B): what the newer data adds, e.g. "Adding 2 new events and 1 new group…". */
function refreshLine(was: DataFile, now: DataFile): string {
  const all = (d: DataFile) => [...d.coalitions, ...d.organizations];
  // key-sorted, so the same group from the snapshot and from the sheet compares equal
  const stable = (v: unknown): string => JSON.stringify(v, (_k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
  const before = new Map(all(was).map((g) => [g.id, stable(g)]));
  const oldEvents = new Set(all(was).flatMap((g) => (g.events || []).map((e) => e.id)));
  let groups = 0, events = 0, changed = 0;
  for (const g of all(now)) {
    const b = before.get(g.id);
    if (b === undefined) groups++;
    else if (b !== stable(g)) changed++;
    for (const e of g.events || []) if (!oldEvents.has(e.id)) events++;
  }
  const count = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  const parts = [events && count(events, "new event", "new events"), groups && count(groups, "new group", "new groups")].filter(Boolean);
  if (parts.length) return `Adding ${parts.join(" and ")}\u2026`;
  if (changed) return `Updating details for ${count(changed, "group", "groups")}\u2026`;
  return REFRESH_FALLBACK;
}
function applyLateUpdate(was?: DataFile, now?: DataFile) {
  if (touched || document.visibilityState !== "visible" || !now) return;
  if (!mounted) { pendingUpdate = now; return; } // still building the first copy: take it in as soon as that is up
  void swapInPlace(now).catch((err) => {
    console.warn("Couldn't update the map in place, reloading:", err);
    reloadForUpdate(was, now);
  });
}
/** The old way (until Dec 24), now only a fallback: reload the page, with the small quick-start card. */
function reloadForUpdate(was?: DataFile, now?: DataFile) {
  try { sessionStorage.setItem("openthink.quickboot", "1"); } catch { /* ignore */ }
  try { if (was && now) sessionStorage.setItem(REFRESH_KEY, refreshLine(was, now)); } catch { /* ignore */ }
  location.reload();
}
let swapping = false;
/** Build the map again with `data` under the copy showing now, then fade the old copy out. Nothing moves or flashes. */
async function swapInPlace(data: DataFile) {
  if (swapping || !mounted) return;
  swapping = true;
  const old = mounted;
  const next = document.createElement("div");
  next.id = "app"; // the same styles; old.app loses its id once it is gone
  // The old copy stays on top, exactly where it is, until the new one is ready; clicks already reach the new one.
  const cover = old.app.style;
  const was = { position: cover.position, top: cover.top, left: cover.left, zIndex: cover.zIndex, pointerEvents: cover.pointerEvents };
  Object.assign(cover, { position: "fixed", top: "0", left: "0", zIndex: "1", pointerEvents: "none" });
  next.style.position = "relative";
  next.style.zIndex = "0";
  old.app.after(next);
  let fresh: Mounted;
  try {
    fresh = await build(data, next, true, true);
  } catch (err) {
    next.remove();
    Object.assign(cover, was);
    swapping = false;
    throw err;
  }
  mounted = fresh;
  // Let the new copy settle behind the old one (an opened group zooms in over about half a second), unless the
  // visitor starts using the map: then show the new copy straight away.
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("low-power");
  await new Promise<void>((resolve) => {
    const evs = ["pointerdown", "keydown", "wheel", "touchstart"];
    const done = () => { clearTimeout(t); evs.forEach((e) => window.removeEventListener(e, done, true)); resolve(); };
    const t = setTimeout(done, 700);
    evs.forEach((e) => window.addEventListener(e, done, { capture: true, passive: true }));
  });
  // Every group where it sits in the old copy, at the same zoom, so only what is new changes as the old copy fades.
  try { fresh.graph.adoptLayout(old.graph.layout()); } catch { /* keep the new copy's own layout */ }
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const finish = () => {
    old.graph.dispose();
    old.scope.dispose();
    old.app.remove();
    next.style.position = "";
    next.style.zIndex = "";
    swapping = false;
  };
  if (reduce || touched || !old.app.animate) { finish(); return; }
  const fade = old.app.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, easing: "ease-out", fill: "forwards" });
  fade.onfinish = finish;
  fade.oncancel = finish;
}

async function loadData(map: MapDef = currentMap): Promise<DataFile> {
  // Unverified items: hidden by default on a verifiedOnly map, shown with Map settings → "Show unverified…" (Dec 21).
  // Applied here, after the saved copy is written, so switching it on needs no new download.
  if (!map.combine && map.verifiedOnly && !showUnverified()) return keepVerified(await loadAll(map));
  return loadAll(map);
}

async function loadAll(map: MapDef): Promise<DataFile> {
  if (map.combine) {
    // USA view: every state we have, side by side (a state that fails to load is skipped).
    const parts = await Promise.all(map.combine.map((id) => loadData(MAPS[id]).catch(() => null)));
    const got = parts.filter((p): p is DataFile => !!p);
    if (!got.length) throw new Error("No state maps could be loaded");
    const seen = new Set<string>();
    const uniq = <T extends { id: string }>(xs: T[]) => xs.filter((x) => (seen.has(x.id) ? false : (seen.add(x.id), true)));
    return {
      generated_at: got.map((d) => d.generated_at).sort().pop() || "",
      coalitions: uniq(got.flatMap((d) => d.coalitions)),
      organizations: uniq(got.flatMap((d) => d.organizations)),
      edges: got.flatMap((d) => d.edges || []),
      org_links: got.flatMap((d) => d.org_links || []),
    };
  }
  const get = async (url: string, ms: number, quiet = false) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error(`fetch failed: ${res.status}`);
      const d = JSON.parse(quiet ? await res.text() : await readWithProgress(res)) as DataFile;
      if (!Array.isArray(d.coalitions) || !Array.isArray(d.organizations)) throw new Error("bad data");
      return checkSources(d);
    } finally {
      clearTimeout(timer);
    }
  };
  // Faster start (the live sheet takes ~4 s to answer): fetch the live sheet, and while the loading screen is up give
  // it a few seconds. If it isn't back by then, show the copy saved on this device (or, on a first visit, the
  // nightly snapshot), and bring in the newer data by itself when it arrives (applyLateUpdate).
  const liveUrl = map.sources.find((u) => /script\.google/.test(u));
  if (liveUrl) {
    const key = `openthink.data.v1.${map.id}`;
    const strip = (d: DataFile) => JSON.stringify({ ...d, generated_at: "" });
    let cached: DataFile | null = null;
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const c = JSON.parse(raw) as { at: number; data: DataFile };
        if (Date.now() - c.at < 7 * 86400000 && Array.isArray(c.data?.organizations)) cached = checkSources(c.data);
      }
    } catch { /* private mode or a full store: no saved copy */ }
    const live = get(liveUrl, 20000, !!cached).then((d) => {
      try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), data: d })); } catch { /* full */ }
      return d;
    });
    // With a saved copy there is no wait (Nov 12): the sheet takes 4 to 6 s, so a 3 s wait almost never won and only
    // held the loading screen. The newer data still arrives by itself (applyLateUpdate).
    // A first visit fetches the nightly snapshot at the same time (Nov 13): when it is under two days old it is shown
    // straight away; otherwise the sheet gets up to 2.5 s as before.
    const early = cached ? null : (async () => {
      for (const u of map.sources.filter((x) => x !== liveUrl)) {
        try { return await get(u, 8000); } catch (err) { lastErrBg = err; }
      }
      return null;
    })();
    const recent = (d: DataFile | null) => !!d && Date.now() - Date.parse(d.generated_at || "") < 2 * 86400000;
    const never = new Promise<never>(() => { /* stays pending */ });
    const won = await Promise.race([
      live.then((d) => ({ d, live: true })),
      early ? early.then((d) => (recent(d) ? { d: d!, live: false } : never)) : never,
      new Promise<null>((r) => setTimeout(() => r(null), cached ? 0 : 2500)),
    ]).catch(() => null);
    if (won?.live) return won.d;
    let first: DataFile | null = won?.d ?? cached;
    if (!first) {
      first = early ? await early : null;
      if (!first) return live; // nothing else to show: wait for the sheet after all
    }
    const shownKey = strip(first);
    const shownCopy = JSON.parse(shownKey) as DataFile; // the map changes its own copy as it opens (thoughts, recurring dates)
    const vis = (d: DataFile) => (map.verifiedOnly && !showUnverified() ? keepVerified(d) : d);
    live.then((d) => { if (strip(vis(d)) !== strip(vis(shownCopy))) applyLateUpdate(vis(shownCopy), vis(d)); }).catch(() => { /* offline: keep what is shown */ });
    return first;
  }
  let lastErr: unknown = null;
  for (let i = 0; i < map.sources.length; i++) {
    const last = i === map.sources.length - 1;
    const live = /script\.google/.test(map.sources[i]);
    // (no line here: the heading already says "Loading the map…")
    try {
      return await get(map.sources[i], last ? 15000 : 8000);
    } catch (err) {
      lastErr = err;
      if (!last) console.warn("Data source unavailable, trying the next one:", err);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("No data source");
}

/** Read a response body, reporting download progress to the splash when the size is known. */
async function readWithProgress(res: Response): Promise<string> {
  const total = Number(res.headers.get("content-length")) || 0;
  if (!res.body || !total) return res.text();
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
    // content-length can be the compressed size, so cap the share this step may claim
    bootProgress(0.05 + Math.min(1, got / total) * 0.7);
  }
  const all = new Uint8Array(got);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.length;
  }
  return new TextDecoder().decode(all);
}

/**
 * Public "thinking" bubbles live in public/thoughts.json ({ "<org or coalition id>": Thought[] }),
 * separate from the sheet so each item can be reviewed and approved before it is published.
 * Missing or malformed file = no thinking bubbles, never an error.
 */
/** Warm the browser cache with the groups' logos, counting them off on the loading screen. */
function preloadLogos(logos: (string | undefined)[]): Promise<void> {
  const urls = [...new Set(logos.filter((u): u is string => !!u))];
  if (!urls.length) return Promise.resolve();
  let done = 0;
  return new Promise((resolve) => {
    const tick = () => {
      done++;
      if (done === urls.length) resolve();
    };
    for (const u of urls) {
      const im = new Image();
      im.onload = im.onerror = tick;
      im.src = u;
    }
  });
}

async function attachThoughts(data: DataFile): Promise<void> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}thoughts.json`);
    if (!res.ok) return;
    const byId = (await res.json()) as Record<string, Thought[]>;
    for (const n of [...data.coalitions, ...data.organizations]) {
      const list = byId[n.id];
      if (Array.isArray(list) && list.length) n.thoughts = list;
    }
  } catch {
    /* optional */
  }
}

main().finally(() => requestAnimationFrame(() => requestAnimationFrame(() => {
  hideBoot();
  handleLoginLink(); // a login link from "Confirm with email" (src/auth.ts)
})));
