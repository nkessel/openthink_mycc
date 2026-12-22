import type { DataFile } from "./types";
import { h, clear } from "./dom";

export interface Sidebar {
  setVisibleCoalitions(ids: Set<string>): void;
  getVisibleCoalitions(): Set<string>;
  /** Extra filters, right under the coalitions list. */
  filtersContainer(): HTMLElement;
  linksContainer(): HTMLElement;
  /** A mount point below the coalitions list. */
  controlsContainer(): HTMLElement;
  element(): HTMLElement;
}

const MOBILE = "(max-width: 720px)";
const COLLAPSE_KEY = "mccm.sidebarCollapsed";

/**
 * Retractable sidebar. It starts hidden (Dec 3). Desktop: it slides in beside the map (open or closed is remembered
 * per browser). Phones: it opens as an overlay.
 */
export function setupSidebarToggle(view: HTMLElement, aside: HTMLElement, graphArea: HTMLElement): void {
  const mobile = () => window.matchMedia(MOBILE).matches;
  let saved: string | null = null;
  try { saved = localStorage.getItem(COLLAPSE_KEY); } catch { /* storage unavailable */ }

  const hideBtn = h("button", { class: "sidebar-hide", type: "button", "aria-label": "Hide panel", title: "Hide panel" }, "‹ Hide");
  // Dec 3 (Nathan picked Settings 1B and 2A): "☰ Filters" becomes a labeled "Map settings" button in the same spot.
  const showBtn = h("button", { class: "sidebar-show", type: "button", "aria-label": "Open map settings", title: "Open map settings" });
  showBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg><span>Map settings</span>';
  // A header that stays at the top while the panel scrolls, with the hide button always next to it.
  const head = h("div", { class: "sidebar-head" }, h("span", { class: "sidebar-title" }, "Map settings"), hideBtn);
  aside.prepend(head);
  graphArea.appendChild(showBtn);

  const set = (collapsed: boolean, remember: boolean) => {
    view.classList.toggle("sidebar-collapsed", collapsed);
    showBtn.setAttribute("aria-expanded", String(!collapsed));
    if (remember && !mobile()) {
      try { localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0"); } catch { /* ignore */ }
    }
    // The graph re-centers on window resize; its width changed on desktop.
    requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
    // and once more when the slide has finished (Dec 6: the panel now slides open and shut)
    setTimeout(() => window.dispatchEvent(new Event("resize")), 320);
  };
  hideBtn.addEventListener("click", () => set(true, true));
  showBtn.addEventListener("click", () => set(false, true));
  // The legend's "More map settings ›" link (Settings 3B) opens the same panel.
  window.addEventListener("openthink:open-settings", () => set(false, true));
  // On phones, tapping the map closes the overlay.
  graphArea.addEventListener("pointerdown", (e) => {
    if (mobile() && !view.classList.contains("sidebar-collapsed") && e.target !== showBtn) set(true, false);
  });
  // Dec 3 (Nathan): the panel starts hidden on every screen, so the map gets the whole view. On a computer it stays
  // open next time only if this browser opened it last time.
  set(mobile() ? true : saved !== "0", false);
}

export interface SidebarCallbacks {
  onChange(visible: Set<string>): void;
}

export function createSidebar(
  parent: HTMLElement,
  data: DataFile,
  cb: SidebarCallbacks,
): Sidebar {
  const aside = h("aside", { class: "sidebar", id: "map-sidebar" });
  parent.appendChild(aside);

  // Social-justice layers (src/sectors.ts) bring their own coalition bubbles; those start hidden so the map stays
  // about the climate coalitions. Their groups still show (graph.ts), and the coalition can be ticked on here.
  let visible = new Set(data.coalitions.filter((c) => !(c as { sector?: string }).sector).map((c) => c.id));

  // Sub-containers — built once. Only the coalitions list re-renders.
  const coalitionsBlock = h("div", { class: "coalitions-block" });
  /** Right under the coalitions: the "Groups that work together" switch (main.ts puts it here). */
  const linksBlock = h("div", { class: "links-block" });
  const filtersBlock = h("div", { class: "filters-block" });
  const controlsBlock = h("div", { class: "controls-block" });
  // Coalitions fold open and closed (Oct 29), remembered in this browser: the list, then the "Groups that work
  // together" switch.
  const COAL_KEY = "openthink.coalitionsOpen";
  let coalOpen = true;
  try { coalOpen = localStorage.getItem(COAL_KEY) !== "0"; } catch { /* ignore */ }
  const coalHead = h("button", { class: "section-head coalitions-head", type: "button", "aria-expanded": String(coalOpen) },
    h("span", { class: "caret" }, "▾"), h("span", { class: "section-title" }, "Coalitions"));
  const coalSection = h("section", { class: `panel-section coalitions-section ${coalOpen ? "open" : ""}` });
  const coalBody = h("div", { class: "section-body" });
  coalHead.addEventListener("click", () => {
    coalOpen = !coalSection.classList.contains("open");
    coalSection.classList.toggle("open", coalOpen);
    coalHead.setAttribute("aria-expanded", String(coalOpen));
    try { localStorage.setItem(COAL_KEY, coalOpen ? "1" : "0"); } catch { /* ignore */ }
  });
  const coalTools = h("div", { class: "coalitions-tools" });
  coalBody.append(coalitionsBlock, linksBlock, coalTools);
  coalSection.append(coalHead, coalBody);
  aside.appendChild(coalSection);
  aside.appendChild(filtersBlock);
  aside.appendChild(controlsBlock);

  // The land acknowledgement and dedication from the loading screen, kept reachable once the map is up.
  const landLink = h("button", { class: "land-link", type: "button" }, "Land acknowledgement & dedication");
  landLink.addEventListener("click", openLandDialog);
  aside.appendChild(landLink);

  function renderCoalitions() {
    clear(coalitionsBlock);
    clear(coalTools);

    for (const c of data.coalitions) {
      const cb_in = h("input", {
        type: "checkbox",
        id: `co-${c.id}`,
      }) as HTMLInputElement;
      cb_in.checked = visible.has(c.id);
      cb_in.addEventListener("change", () => {
        if (cb_in.checked) visible.add(c.id);
        else visible.delete(c.id);
        cb.onChange(new Set(visible));
      });
      const row = h(
        "label",
        { class: "coalition-row", for: `co-${c.id}` },
        cb_in,
        h("div", { class: "dot", style: `background:${c.color}` }),
        h("span", { class: "label" }, c.name),
        h("span", { class: "count" }, String(c.member_count)),
      );
      coalitionsBlock.appendChild(row);
    }

    // (No All / None buttons, Oct 29: Nathan took them out.)
  }

  renderCoalitions();

  return {
    setVisibleCoalitions(ids) {
      visible = new Set(ids);
      renderCoalitions();
    },
    getVisibleCoalitions() {
      return new Set(visible);
    },
    filtersContainer() {
      return filtersBlock;
    },
    linksContainer() {
      return linksBlock;
    },
    controlsContainer() {
      return controlsBlock;
    },
    element() {
      return aside;
    },
  };
}

/** The capitol icon used for the legislature in the money & opposition layer (same shape as in graph.ts). */
function capitolMark(): HTMLElement {
  const span = h("span", { class: "capitol-mark" });
  span.innerHTML = '<svg viewBox="0 0 100 100" width="14" height="14"><path d="M48 4h4v12h-4z M27 40a23 23 0 0 1 46 0z M22 40h56v7H22z M10 56L50 47L90 56z M16 58h9v24h-9z M31 58h9v24h-9z M46 58h8v24h-8z M60 58h9v24h-9z M75 58h9v24h-9z M8 84h84v6H8z M4 92h92v5H4z"/></svg>';
  return span;
}

/** The key to the network map, shown on the map itself (bottom-left); click its title to fold it. */
export function createMapLegend(
  parent: HTMLElement,
  sectors: { label: string; color: string }[] = [],
  orgLinks?: { box: HTMLInputElement; count: number },
  money = false,
): HTMLElement {
  // Dec 6 (team picks in the meeting notes, Legend 1B): folded on every screen until someone opens it.
  const startOpen = false;
  const legend = h("div", { class: startOpen ? "map-legend open" : "map-legend" });
  // Dec 6 (Nathan): "I like the blue legend button, that can turn grey when opened (since the open full settings is in
  // blue there). let's have it hide downward and be draggable along the bottom, and have it say 'map legend'".
  const head = h("button", { class: "map-legend-head", type: "button", "aria-expanded": String(startOpen), title: "Tap to open or close · drag along the bottom to move it" },
    h("span", { class: "map-legend-title" }, "Map legend"),
    h("span", { class: "map-legend-close", "aria-hidden": "true" }, "\u25BE Hide"));
  const label = (open: boolean) => head.setAttribute("aria-label", open ? "Hide the map legend" : "Show the map legend");
  label(startOpen);
  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("low-power");
  /** Open or fold with a short grow / shrink, anchored at the bottom, so it rises from and sinks back into its spot. */
  const setOpen = (open: boolean) => {
    const before = legend.getBoundingClientRect();
    legend.classList.toggle("open", open);
    head.setAttribute("aria-expanded", String(open));
    label(open);
    keepInside();
    if (calm() || !legend.animate) return;
    const after = legend.getBoundingClientRect();
    legend.getAnimations().forEach((a) => a.cancel());
    // Dec 7 (Nathan): the subheader "should always start on 1 line and just reveal more of itself when the box gets wider".
    // While it grows or shrinks, text keeps to one line and the box's edge uncovers it, instead of rewrapping.
    legend.classList.add("resizing");
    const anim = legend.animate(
      [{ width: `${before.width}px`, height: `${before.height}px` }, { width: `${after.width}px`, height: `${after.height}px` }],
      { duration: open ? 260 : 220, easing: "cubic-bezier(.2,.9,.3,1)" },
    );
    const done = () => { if (!legend.getAnimations().length) legend.classList.remove("resizing"); };
    anim.onfinish = done;
    anim.oncancel = done;
  };
  // Drag the legend left or right along the bottom of the map; it stays where it's put on this device.
  const X_KEY = "openthink.legendX";
  let fracX: number | null = null;
  try { const v = localStorage.getItem(X_KEY); if (v !== null && isFinite(+v)) fracX = +v; } catch { /* private mode */ }
  function keepInside() {
    const box = legend.offsetParent as HTMLElement | null;
    if (!box || fracX === null) { legend.style.left = ""; return; }
    const room = box.clientWidth - legend.offsetWidth - 12;
    legend.style.left = `${Math.round(Math.max(12, Math.min(room, fracX * box.clientWidth)))}px`;
  }
  let drag: { id: number; x0: number; left: number; moved: boolean } | null = null;
  let justDragged = false;
  head.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    drag = { id: e.pointerId, x0: e.clientX, left: legend.offsetLeft, moved: false };
  });
  head.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    if (!drag.moved) {
      if (Math.abs(dx) < 6) return;
      drag.moved = true;
      try { head.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      legend.classList.add("dragging");
    }
    const box = legend.offsetParent as HTMLElement | null;
    if (!box) return;
    const left = Math.max(12, Math.min(box.clientWidth - legend.offsetWidth - 12, drag.left + dx));
    legend.style.left = `${left}px`;
    fracX = left / box.clientWidth;
  });
  const endDrag = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.moved) {
      justDragged = true;
      legend.classList.remove("dragging");
      try { if (fracX !== null) localStorage.setItem(X_KEY, String(fracX)); } catch { /* ignore */ }
    }
    drag = null;
  };
  head.addEventListener("pointerup", endDrag);
  head.addEventListener("pointercancel", endDrag);
  head.addEventListener("click", () => {
    if (justDragged) { justDragged = false; return; } // a drag isn't a tap
    setOpen(!legend.classList.contains("open"));
  });
  window.addEventListener("resize", keepInside);
  requestAnimationFrame(keepInside);
  const row = (mark: HTMLElement, text: string) => h("div", { class: "row" }, mark, h("span", {}, text));
  legend.append(
    head,
    h("div", { class: "map-legend-body" },
      // Dec 3 (Nathan): simpler. No note on what the sizes mean or what a coalition is, and the "work together" lines
      // only appear here once someone switches them on in Map settings (until there's better data on them).
      row(h("span", { class: "swatch", style: "width:18px;height:18px" }), "Coalition"),
      row(h("span", { class: "swatch", style: "width:9px;height:9px" }), "Organization"),
      row(h("span", { class: "line" }), "Member of a coalition"),
      ...(orgLinks && orgLinks.count ? [orgLinkRows(orgLinks.box)] : []),
      h("div", { class: "map-legend-sub" }, "Dots around each group"),
      row(h("span", { class: "kdot k-event" }), "Event"),
      row(h("span", { class: "kdot k-project" }), "Project"),
      row(h("span", { class: "kdot k-action" }), "Action"),
      row(h("span", { class: "kdot k-volunteer" }), "Volunteer role"),
      ...(sectors.length ? [h("div", { class: "map-legend-sub" }, "Social justice (switched on in Map settings)")] : []),
      ...sectors.map((s) => row(h("span", { class: "swatch sector-swatch", style: `--sector:${s.color}` }), s.label)),
      ...(money ? [
        h("div", { class: "map-legend-sub" }, "Money & opposition (Map settings)"),
        row(h("span", { class: "swatch opp-halo", style: "width:9px;height:9px" }), "Opposed climate bills on the record"),
        row(capitolMark(), "Oregon Legislature"),
        row(h("span", { class: "line money-line side-good" }), "Lobbying by climate groups (thicker = more)"),
        row(h("span", { class: "line money-line side-bad" }), "Lobbying by opposing groups"),
        row(h("span", { class: "line money-line k-political" }), "Political spending (opposing group)"),
      ] : []),
      // Dec 3 (Nathan picked Settings 3B): a second way into Map settings, at the bottom of the legend.
      moreSettings(),
    ),
  );
  parent.appendChild(legend);
  return legend;
}

function moreSettings(): HTMLElement {
  const b = h("button", { class: "legend-more", type: "button" }, "More map settings \u203A");
  b.addEventListener("click", () => window.dispatchEvent(new Event("openthink:open-settings")));
  return b;
}

/** The "partnership connections" key: shown only while that switch in Map settings is on (Dec 3). */
function orgLinkRows(box: HTMLInputElement): HTMLElement {
  const row = (mark: HTMLElement, text: string) => h("div", { class: "row" }, mark, h("span", {}, text));
  const wrap = h("div", { class: "legend-org-links" },
    row(h("span", { class: "line org" }), "Partnership connections (thicker = more often)"),
    row(h("span", { class: "line org mutual-key" }), "Both groups named each other"),
    row(h("span", { class: "line org one-way-key" }), "Named by one group (arrow points to the group it named)"));
  const sync = () => { wrap.hidden = !box.checked; };
  box.addEventListener("change", sync);
  sync();
  return wrap;
}

/** A dialog with the same text as the loading screen's land acknowledgement and dedication (copied from index.html once at startup). */
let landHtml: string | null = null;
export function captureLandText(): void {
  landHtml = document.getElementById("land-dedication")?.innerHTML ?? null;
}
function openLandDialog(): void {
  // The full acknowledgement page from index.html (Dec 22), the same one the loading screen opens.
  const page = (window as Window & { openLandPage?: (from?: Element | null) => void }).openLandPage;
  if (page) { page(document.activeElement); return; }
  if (!landHtml) return;
  const body = h("div", { class: "land-text" });
  body.innerHTML = landHtml; // our own markup from index.html
  const close = h("button", { class: "detail-close", type: "button", "aria-label": "Close" }, "×");
  const card = h("div", { class: "detail-card land-card", role: "dialog", "aria-label": "Land acknowledgement and dedication" }, close, body);
  const overlay = h("div", { class: "detail-overlay land-overlay" }, card);
  const done = () => overlay.remove();
  close.addEventListener("click", done);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) done(); });
  document.body.appendChild(overlay);
}
