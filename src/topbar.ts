import { accessibilityButton } from "./display";
import { h } from "./dom";
import { accountButton } from "./auth";
import { currentMap, MAPS, switchMap, type MapId } from "./maps";
import { trackDispose } from "./remount";

/** The heading over About, Contact us and Accessibility in the folded menu (Dec 6: Nathan asked for a suggestion). */
const INFO_HEAD = "Help & about";

export type TopTab = "map" | "geo" | "orgs" | "events" | "projects" | "actions" | "topics";

export interface TopbarCallbacks {
  onTabChange(tab: TopTab): void;
  /** The brand/logo was clicked: go back to the default map. */
  onHome?(): void;
}

export function createTopbar(
  parent: HTMLElement,
  cb: TopbarCallbacks,
  active: TopTab | "about" | "page" = "map", // "page": a page of its own (the guide), so no tab is current
): { setActive(tab: TopTab): void } {
  const bar = h("header", { class: "topbar" });
  parent.appendChild(bar);

  // Short name so it fits on one line, even on phones; the full name is the tooltip / page title.
  const brand = h("a", { class: "brand", href: "./", title: `${currentMap.fullTitle} — click: back to the map · right-click: switch map` }, h("span", { class: "brand-long" }, currentMap.title), h("span", { class: "brand-short" }, currentMap.short || currentMap.title));
  brand.addEventListener("click", (e) => {
    e.preventDefault();
    cb.onHome?.();
  });
  bar.appendChild(brand);

  // Right-click (or long-press on a phone) the title to switch between maps.
  const mapMenu = h("div", { class: "map-menu", role: "menu", "aria-label": "Switch map" });
  mapMenu.appendChild(h("div", { class: "map-menu-head" }, "Switch map"));
  // States in the order they're listed in maps.ts, with the USA view last.
  const ids = (Object.keys(MAPS) as MapId[]).sort((a, b) => Number(a === "us") - Number(b === "us"));
  for (const id of ids) {
    const m = MAPS[id];
    const opt = h("button", { class: `map-opt ${id === currentMap.id ? "active" : ""}`, type: "button", role: "menuitemradio", "aria-checked": String(id === currentMap.id) },
      h("span", { class: "map-opt-check" }, id === currentMap.id ? "●" : ""), `${m.name} map`);
    opt.addEventListener("click", () => {
      closeMenu();
      if (id !== currentMap.id) switchMap(id);
    });
    mapMenu.appendChild(opt);
  }
  mapMenu.style.display = "none";
  document.body.appendChild(mapMenu);
  function closeMenu() { mapMenu.style.display = "none"; }
  // iPhones don't send contextmenu for a long-press on a link, so time it ourselves.
  let pressTimer = 0;
  let longPressed = false;
  brand.addEventListener("touchstart", () => {
    longPressed = false;
    pressTimer = window.setTimeout(() => { longPressed = true; openMenu(); }, 550);
  }, { passive: true });
  const cancelPress = () => clearTimeout(pressTimer);
  brand.addEventListener("touchend", cancelPress);
  brand.addEventListener("touchmove", cancelPress, { passive: true });
  brand.addEventListener("click", (e) => { if (longPressed) { e.preventDefault(); e.stopImmediatePropagation(); longPressed = false; } }, true);
  brand.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    openMenu();
  });
  function openMenu() {
    const r = brand.getBoundingClientRect();
    mapMenu.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - 220))}px`;
    mapMenu.style.top = `${r.bottom + 6}px`;
    mapMenu.style.display = "block";
    (mapMenu.querySelector(".map-opt") as HTMLElement | null)?.focus();
  }
  document.addEventListener("click", (e) => { if (!mapMenu.contains(e.target as Node) && !longPressed) closeMenu(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
  window.addEventListener("resize", closeMenu);

  // Order (Oct 29): the three views, then the lists under "Directories" (a heading in the phone menu, a divider on
  // wide screens).
  // Each page has a one-line hint (Oct 29: "make the menu more self-explanatory"): a second line in the phone menu,
  // a tooltip on wide screens.
  const tabs: { id: TopTab; label: string; hint: string; disabled?: boolean; group?: "dir" }[] = [
    { id: "map", label: "Network map", hint: "Groups and coalitions, and who works with whom" },
    { id: "geo", label: "Geographic map", hint: "Where groups and events are, on a map" },
    { id: "topics", label: "Topics", hint: "What groups are working on" },
    { id: "orgs", label: "Organizations", hint: "Every group, with its links and contacts", group: "dir" },
    { id: "events", label: "Events", hint: "Upcoming events you can go to", group: "dir" },
    { id: "projects", label: "Projects", hint: "Ongoing work you can join", group: "dir" },
    { id: "actions", label: "Actions", hint: "Things to do now, and volunteer roles", group: "dir" },
  ];
  const buttons = new Map<TopTab, HTMLElement>();
  // On a phone the tabs don't fit: they fold into a menu opened from a button showing the current tab.
  const nav = h("nav", { class: "tabs", id: "top-tabs", "aria-label": "Pages" });
  const menuLabel = h("span", { class: "tab-menu-label" }, active === "about" ? "About" : tabs.find((t) => t.id === active)?.label ?? "Menu");
  // Its accessible name starts with the page name it shows ("Map, menu of pages"), so voice control's "click Map" finds it.
  const menuBtn = h("button", { class: "tab-menu-btn", type: "button", title: "Pages: map, topics and lists", "aria-haspopup": "true", "aria-expanded": "false", "aria-controls": "top-tabs" },
    menuLabel, h("span", { class: "sr-only" }, ", menu of pages"), h("span", { class: "tab-menu-icon", "aria-hidden": "true" }));
  // Nov 12: a down arrow instead of the three lines (next to a page name it reads as "switch page", where the three
  // lines read as "settings"), and a one-time hint on a phone's first visit.
  (menuBtn.lastElementChild as HTMLElement).innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
  let dropHint: () => void = () => {};
  const setOpen = (open: boolean) => {
    bar.classList.toggle("menu-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    if (open) dropHint();
  };
  const HINT_KEY = "openthink.pagesHint";
  const hintSeen = () => { try { return localStorage.getItem(HINT_KEY) === "1"; } catch { return true; } };
  if (!hintSeen()) {
    let tries = 0;
    let shown: HTMLElement | null = null;
    trackDispose(() => shown?.remove()); // this copy of the map was replaced by one with newer data (src/remount.ts)
    const wait = window.setInterval(() => {
      const boot = document.getElementById("boot");
      const ready = !boot || boot.classList.contains("done");
      if (++tries > 80 || hintSeen()) { window.clearInterval(wait); return; }
      if (!ready) return;
      window.clearInterval(wait);
      if (menuBtn.offsetParent === null) return; // wide screen: the pages are already in the bar
      const tip = h("div", { class: "pages-hint", role: "status" },
        h("span", { class: "pages-hint-arrow", "aria-hidden": "true" }),
        h("div", {}, "Tap here for other pages: a geographic map, topics, and lists of events and projects."));
      const ok = h("button", { type: "button", class: "pages-hint-ok" }, "Got it");
      tip.appendChild(ok);
      const place = () => {
        const r = menuBtn.getBoundingClientRect();
        tip.style.display = r.width ? "" : "none"; // wide screens show every page in the bar, so no hint
        tip.style.top = `${Math.round(r.bottom + 10)}px`;
        (tip.firstElementChild as HTMLElement).style.right = `${Math.max(14, Math.round(window.innerWidth - 8 - (r.left + r.width / 2) - 7))}px`;
      };
      dropHint = () => {
        dropHint = () => {};
        try { localStorage.setItem(HINT_KEY, "1"); } catch { /* private mode: it shows again next time */ }
        window.removeEventListener("resize", place);
        menuBtn.classList.remove("hinting");
        tip.remove();
      };
      ok.addEventListener("click", (e) => { e.stopPropagation(); dropHint(); });
      window.addEventListener("resize", place);
      document.body.appendChild(tip);
      shown = tip;
      menuBtn.classList.add("hinting");
      place();
    }, 500);
  }
  menuBtn.addEventListener("click", (e) => { e.stopPropagation(); setOpen(!bar.classList.contains("menu-open")); });
  document.addEventListener("click", (e) => { if (!nav.contains(e.target as Node)) setOpen(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });

  // Dec 6 (Nathan): the folded menu has a header for each of its three sections: "maps, directories", and one for
  // About, Contact us and Accessibility. On wide screens each header is a thin divider.
  nav.appendChild(h("div", { class: "tab-group-head tab-group-first", role: "presentation" }, "Maps"));
  let dirHead = false;
  for (const t of tabs) {
    if (t.group === "dir" && !dirHead) {
      dirHead = true;
      nav.appendChild(h("div", { class: "tab-group-head", role: "presentation" }, "Directories"));
    }
    const btn = h(
      "button",
      {
        class: `tab ${t.id === active ? "active" : ""} ${t.disabled ? "disabled" : ""}`,
        "data-tab": t.id,
        title: t.hint,
      },
      h("span", { class: "tab-label" }, t.label),
      h("span", { class: "tab-hint" }, t.hint),
    );
    if (!t.disabled) {
      btn.addEventListener("click", () => {
        for (const [, el] of buttons) el.classList.remove("active");
        btn.classList.add("active");
        menuLabel.textContent = t.label;
        setOpen(false);
        cb.onTabChange(t.id);
      });
    }
    buttons.set(t.id, btn);
    nav.appendChild(btn);
  }
  // Dec 2: the About page (about.html, linked as /about since Dec 3 so the address has no .html; the old link still works: who makes the map, its story, how to get involved, contact form). A plain link,
  // last in the bar and in the phone menu, styled like the other pages. Only the Massachusetts map has one.
  const a11y = accessibilityButton();
  if (currentMap.id === "ma") {
    nav.appendChild(h("div", { class: "tab-group-head", role: "presentation" }, INFO_HEAD));
    const hint = "Who makes the map, its story, and how to get involved";
    nav.appendChild(h("a", { class: `tab tab-about ${active === "about" ? "active" : ""}`, href: "about", title: hint },
      h("span", { class: "tab-label" }, "About"), h("span", { class: "tab-hint" }, hint)));
    // Dec 6 (Nathan): "a contact us section to the right of the 'about us' section" (in place of the chat bubble);
    // it opens the About page's Contact us form.
    const cHint = "Questions, ideas, or help with your group's listing";
    const contact = h("a", { class: "tab tab-contact", href: "about#contact", title: cHint },
      h("span", { class: "tab-label" }, "Contact us"), h("span", { class: "tab-hint" }, cHint));
    // Dec 6 (Nathan): "clicking contact us button should scroll to the section, not jump". On the About page itself,
    // glide down to the form (instantly with Reduce motion on); from other pages the About page glides there on arrival.
    if (active === "about") contact.addEventListener("click", (e) => {
      const target = document.getElementById("contact");
      if (!target) return;
      e.preventDefault();
      setOpen(false);
      const still = document.documentElement.classList.contains("low-power") || (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
      target.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
      try { history.replaceState(null, "", "#contact"); } catch { /* ignore */ }
    });
    nav.appendChild(contact);
  }
  // In the folded menu, Accessibility is the last item; it opens the same panel as the button in the bar.
  const a11yItem = h("button", { class: "tab tab-a11y", type: "button", title: "Large print, reduce motion" },
    h("span", { class: "tab-label" }, "Accessibility"), h("span", { class: "tab-hint" }, "Large print, reduce motion"));
  a11yItem.addEventListener("click", (e) => {
    e.stopPropagation();
    setOpen(false);
    (a11y.querySelector(".a11y-btn") as HTMLElement | null)?.click();
  });
  nav.appendChild(a11yItem);
  // (No "Switch map…" item: the other maps stay a quiet extra, reached by long-pressing or right-clicking the title.)
  bar.appendChild(nav);
  bar.appendChild(a11y);
  bar.appendChild(menuBtn);
  // Dec 6 (Nathan): "the profile icon should be to the right of the dropdown menu".
  // Sign in (point people): only the map with its own sheet + forms takes submissions
  if (currentMap.editable) bar.appendChild(accountButton());

  // Dec 6 (Nathan): "the dropdown should show when there's not enough horizontal space for all the menu items".
  // The bar folds its pages into the menu when they don't fit, and unfolds once there's room for all of them again.
  let needed = 0;
  const fit = () => {
    if (!bar.classList.contains("fold")) {
      if (bar.scrollWidth > bar.clientWidth + 1) { needed = bar.scrollWidth; bar.classList.add("fold"); }
    } else if (bar.clientWidth >= needed) {
      bar.classList.remove("fold");
      setOpen(false);
      if (bar.scrollWidth > bar.clientWidth + 1) { needed = bar.scrollWidth; bar.classList.add("fold"); }
    }
  };
  if ("ResizeObserver" in window) new ResizeObserver(fit).observe(bar);
  window.addEventListener("resize", fit);
  fit();
  requestAnimationFrame(fit);
  document.fonts?.ready.then(fit).catch(() => {});

  return {
    setActive(tab) {
      for (const [id, el] of buttons) {
        el.classList.toggle("active", id === tab);
      }
      menuLabel.textContent = tabs.find((t) => t.id === tab)?.label ?? menuLabel.textContent;
    },
  };
}
