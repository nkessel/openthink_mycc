import type { GraphNode, OrgNode, CoalitionNode } from "./types";
import type { GraphSettings, GroupRule } from "./graph";
import { DEFAULT_GRAPH_SETTINGS } from "./graph";
import { showPast, setShowPast } from "./past";
import { showUnverified, setShowUnverified } from "./unverified";
import { currentMap } from "./maps";
import { h, clear } from "./dom";
import { typeLabel, typeList } from "./util";

export interface ControlsState {
  settings: GraphSettings;
  groups: GroupSpec[];
}

export interface GroupSpec {
  id: string;
  label: string;
  color: string;
  active: boolean;
  kind: "org_type" | "coalition_tag";
  matchValue: string;
}

export interface ControlsCallbacks {
  onSettingsChange(partial: Partial<GraphSettings>): void;
  onGroupsChange(rules: GroupRule[]): void;
  onAnimate(): void;
}

type KindKey = "showAllEvents" | "showAllProjects" | "showAllActions" | "showAllVolunteer";
/** The four kinds of items around each group, in Map settings and the legend. */
export const KIND_ROWS: [string, KindKey][] = [
  ["Events", "showAllEvents"], ["Projects", "showAllProjects"], ["Actions", "showAllActions"], ["Volunteer roles", "showAllVolunteer"],
];

// v5: tighter default spacing — bumping the key lets everyone get the new defaults once.
const STORAGE_KEY = "openthink.controls.v6";

// Built-in group types (org types / coalition tags). All on by default.
// Hidden for now: few orgs have a type yet. Set SHOW_GROUP_TYPES = true to bring the section back.
const SHOW_GROUP_TYPES = false;
/** Unique ids for the settings switches (each one is named by its label through aria-labelledby). */
let toggleIds = 0;
const DEFAULT_GROUPS: GroupSpec[] = [
  { id: "g_school_club", label: "School clubs", color: "#34d399", active: true, kind: "org_type", matchValue: "school_club" },
  { id: "g_youth_org", label: "Youth orgs", color: "#a3e635", active: true, kind: "org_type", matchValue: "youth_org" },
  { id: "g_faith_org", label: "Faith orgs", color: "#fb923c", active: true, kind: "org_type", matchValue: "faith_org" },
  { id: "g_501c3", label: "501(c)(3)s", color: "#60a5fa", active: true, kind: "org_type", matchValue: "501c3" },
  { id: "g_501c4", label: "501(c)(4)s", color: "#a78bfa", active: true, kind: "org_type", matchValue: "501c4" },
  { id: "g_union", label: "Unions", color: "#ef4444", active: true, kind: "org_type", matchValue: "union" },
  { id: "g_ej", label: "EJ-focused coalitions", color: "#f472b6", active: true, kind: "coalition_tag", matchValue: "environmental_justice" },
  { id: "g_youth_serving", label: "Youth-serving coalitions", color: "#22d3ee", active: true, kind: "coalition_tag", matchValue: "youth_serving" },
];

function loadState(): ControlsState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ControlsState>;
      const settings = { ...DEFAULT_GRAPH_SETTINGS, ...(parsed.settings || {}) };
      // Merge groups: existing default list, override active/color from storage
      const stored = new Map((parsed.groups || []).map((g) => [g.id, g]));
      const groups = DEFAULT_GROUPS.map((g) => {
        const s = stored.get(g.id);
        return s ? { ...g, color: s.color, active: s.active } : g;
      });
      return { settings, groups };
    }
  } catch (_) { /* ignore */ }
  return {
    settings: { ...DEFAULT_GRAPH_SETTINGS },
    groups: DEFAULT_GROUPS.map((g) => ({ ...g })),
  };
}

function saveState(state: ControlsState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) { /* ignore quota errors */ }
}

function specToRule(spec: GroupSpec): GroupRule {
  if (spec.kind === "org_type") {
    return {
      id: spec.id,
      label: spec.label,
      color: spec.color,
      matches: (n: GraphNode) =>
        n.kind === "org" && typeList((n as OrgNode).type).includes(spec.matchValue as string),
    };
  } else {
    return {
      id: spec.id,
      label: spec.label,
      color: spec.color,
      matches: (n: GraphNode) =>
        n.kind === "coalition" &&
        (n as CoalitionNode).focus_tags.includes(spec.matchValue),
    };
  }
}

export interface ControlsPanel {
  /** Returns the current settings + groups (after init applied). */
  initialState(): ControlsState;
  /** Returns the GroupRules corresponding to active groups, for graph.setGroups(). */
  activeRules(): GroupRule[];
  /** Where extra advanced options (e.g. the org-to-org links toggle) go. */
  advancedContainer(): HTMLElement;
  /** The "Sizes in this view" panel shown on the map while a group is open (Oct 29). */
  focusPanel(): HTMLElement;
}

export function createControls(
  parent: HTMLElement,
  cb: ControlsCallbacks,
): ControlsPanel {
  const state = loadState();
  // Apply persisted settings on mount
  cb.onSettingsChange(state.settings);
  cb.onGroupsChange(activeRulesFromSpecs(state.groups));

  function activeRulesFromSpecs(specs: GroupSpec[]): GroupRule[] {
    if (!SHOW_GROUP_TYPES) return []; // hidden section: don't colour the map by group type
    return specs.filter((g) => g.active).map(specToRule);
  }

  function notifyGroupsChanged() {
    cb.onGroupsChange(activeRulesFromSpecs(state.groups));
    saveState(state);
  }

  function makeSlider(
    label: string,
    initial: number,
    onChange: (v: number) => void,
    opts: { min?: number; max?: number; step?: number; hint?: string } = {},
  ): HTMLElement {
    const min = opts.min ?? 0;
    const max = opts.max ?? 1;
    const step = opts.step ?? 0.01;
    const wrap = h("div", { class: "control" });
    wrap.appendChild(h("label", { class: "ctrl-label" }, label));
    const input = h("input", {
      type: "range",
      min: String(min),
      max: String(max),
      step: String(step),
      value: String(initial),
      class: "slider",
    }) as HTMLInputElement;
    input.addEventListener("input", () => {
      onChange(parseFloat(input.value));
    });
    wrap.appendChild(input);
    if (opts.hint) wrap.appendChild(h("div", { class: "ctrl-hint slider-hint" }, opts.hint));
    return wrap;
  }

  // The opened-group size sliders appear twice (Map settings, and the panel on the map while a group is open):
  // both copies stay in step.
  const focusInputs = new Map<string, HTMLInputElement[]>();
  type FocusKey = "focusSize" | "focusMoonSize" | "focusCoalSize" | "focusSatSize" | "focusSpace" | "focusRowGap";
  const FOCUS_SLIDERS: [FocusKey, string, number, number, number, string][] = [
    ["focusSize", "This group", 0.4, 1.6, 0.05, "The group you clicked"],
    ["focusMoonSize", "Its events, projects & actions", 0.4, 2.5, 0.05, "The small circles right around it"],
    ["focusCoalSize", "Its coalitions", 0.3, 2, 0.05, "The coalitions it belongs to"],
    ["focusSatSize", "Partner groups", 1, 7, 0.25, "Groups it works with"],
  ];
  // ...and its spacing (Nov 13: these were only in Map settings, so the panel on the map had no way to spread things out)
  const FOCUS_SPACING: [FocusKey, string, number, number, number, string][] = [
    ["focusSpace", "Room around its activity", 0.4, 1.6, 0.05, "How far its partner groups sit from its events, projects and actions"],
    ["focusRowGap", "Space between partner rows", 0.4, 1.6, 0.05, "The rings of coalitions and partner groups around it"],
  ];
  function focusSlider(key: FocusKey, label: string, min: number, max: number, step: number, hint: string): HTMLElement {
    const el = makeSlider(label, state.settings[key], (v) => {
      state.settings[key] = v;
      for (const i of focusInputs.get(key) || []) if (i !== input) i.value = String(v);
      cb.onSettingsChange({ [key]: v });
      saveState(state);
    }, { min, max, step, hint });
    const input = el.querySelector("input") as HTMLInputElement;
    focusInputs.set(key, [...(focusInputs.get(key) || []), input]);
    return el;
  }

  // Other code turns these switches on and off by their "on" class, so aria-checked follows the class.
  function syncChecked(sw: HTMLElement): void {
    const set = () => sw.setAttribute("aria-checked", String(sw.classList.contains("on")));
    set();
    new MutationObserver(set).observe(sw, { attributes: true, attributeFilter: ["class"] });
  }

  function makeToggle(
    label: string,
    initial: boolean,
    onChange: (v: boolean) => void,
  ): HTMLElement {
    const wrap = h("div", { class: "control toggle-row" });
    // Screen readers name the switch by its label and hear on/off (aria-checked); clicking the words switches it too.
    const id = `tgl-${++toggleIds}`;
    wrap.appendChild(h("label", { class: "ctrl-label", id: `${id}-l`, for: id }, label));
    const sw = h("button", {
      class: `switch ${initial ? "on" : ""}`,
      type: "button",
      id,
      role: "switch",
      "aria-labelledby": `${id}-l`,
    });
    sw.appendChild(h("span", { class: "knob" }));
    syncChecked(sw);
    sw.addEventListener("click", () => {
      const next = !sw.classList.contains("on");
      sw.classList.toggle("on", next);
      onChange(next);
    });
    wrap.appendChild(sw);
    return wrap;
  }

  function makeSection(title: string, initiallyOpen = true): {
    section: HTMLElement;
    body: HTMLElement;
  } {
    const section = h("section", { class: `panel-section ${initiallyOpen ? "open" : ""}` });
    const head = h("button", { class: "section-head", type: "button" });
    head.appendChild(h("span", { class: "caret" }, "▾"));
    head.appendChild(h("span", { class: "section-title" }, title));
    head.addEventListener("click", () => section.classList.toggle("open"));
    section.appendChild(head);
    const body = h("div", { class: "section-body" });
    section.appendChild(body);
    return { section, body };
  }

  // ---- Top of the bar: names, and hiding the events / actions / projects around each group ----
  const textRow = makeToggle("Show organization names", state.settings.showText, (v) => {
    state.settings.showText = v;
    cb.onSettingsChange({ showText: v });
    saveState(state);
  });
  textRow.classList.add("show-text-row");
  parent.appendChild(textRow);

  let itemsOn = true; // zoom in on a group when it's clicked
  try { itemsOn = localStorage.getItem("openthink.bubbles") !== "0"; } catch (_) { /* ignore */ }
  let previewsOn = true; // the dots around every group (shown by default)
  try { previewsOn = localStorage.getItem("openthink.previews") !== "0"; } catch (_) { /* ignore */ }

  // "Show …" (not "Hide …"): on = every group's events, projects, actions and volunteer roles sit around it.
  const showRow = makeToggle("Show events, projects, actions, and volunteer roles", previewsOn, (v) => {
    window.dispatchEvent(new CustomEvent("openthink:setpreviews", { detail: { on: v } }));
  });
  const showSwitch = showRow.querySelector<HTMLElement>(".switch")!;
  // Past items: only offered while the items are shown (each group's details always list them under "Past").
  const pastRow = makeToggle("Show past events, projects and actions", showPast(), (v) => setShowPast(v));
  pastRow.classList.add("sub-row");
  pastRow.title = "Finished projects, events that have happened and actions whose deadline has passed. Each group's details always list them under Past.";

  // Unverified items (Dec 21): hidden by default like past ones, with the same kind of switch right under it.
  const unverifiedRow = currentMap.verifiedOnly
    ? makeToggle("Show unverified events, projects and actions", showUnverified(), (v) => setShowUnverified(v))
    : null;
  if (unverifiedRow) {
    unverifiedRow.classList.add("sub-row");
    unverifiedRow.title = "Items a group hasn't confirmed yet. Groups confirm them on their review page, and then they show by themselves.";
  }

  // These switches open the "Events, projects & actions" section (Oct 29), above which kinds to show.
  const { section: sizeSection, body: sizeBody } = makeSection("Events, projects & actions");
  sizeBody.append(showRow, pastRow, ...(unverifiedRow ? [unverifiedRow] : []));

  // 2. Which kinds to show (the legend's Show / Hide buttons drive the same switches).
  const kindBox = h("div", { class: "kind-toggles" });
  kindBox.appendChild(h("div", { class: "ctrl-hint sub" }, "Which to show around each group:"));
  const kindSwitches = new Map<KindKey, HTMLElement>();
  for (const [label, key] of KIND_ROWS) {
    const row = makeToggle(label, state.settings[key], (v) => setKind(key, v));
    kindSwitches.set(key, row.querySelector<HTMLElement>(".switch")!);
    kindBox.appendChild(row);
  }
  function setKind(key: KindKey, on: boolean) {
    state.settings[key] = on;
    cb.onSettingsChange({ [key]: on });
    saveState(state);
    kindSwitches.get(key)?.classList.toggle("on", on);
    window.dispatchEvent(new CustomEvent("openthink:kindmode", { detail: { key, on } }));
  }
  // The legend asks to show or hide a kind; showing one also brings the items back if they were all off.
  window.addEventListener("openthink:setkind", (e) => {
    const d = (e as CustomEvent).detail as { key: KindKey; on: boolean };
    if (!d || !kindSwitches.has(d.key)) return;
    setKind(d.key, d.on);
    if (d.on && !previewsOn) window.dispatchEvent(new CustomEvent("openthink:setpreviews", { detail: { on: true } }));
  });
  sizeBody.appendChild(kindBox);

  // 3. Clicking a group: zoom in and spread its events, projects & actions around it, or just open its details.
  const masterRow = makeToggle("Zoom in on a group when you click it", itemsOn, (v) => {
    window.dispatchEvent(new CustomEvent("openthink:setview", { detail: { bubbles: v } }));
  });
  const masterSwitch = masterRow.querySelector<HTMLElement>(".switch")!;
  sizeBody.appendChild(masterRow);
  sizeBody.appendChild(h("div", { class: "ctrl-hint" }, "Off: clicking a group only opens its details panel."));

  function syncItems() {
    masterSwitch.classList.toggle("on", itemsOn);
    showSwitch.classList.toggle("on", previewsOn);
    pastRow.hidden = !previewsOn;
    if (unverifiedRow) unverifiedRow.hidden = !previewsOn;
    kindBox.classList.toggle("disabled", !previewsOn);
    kindBox.querySelectorAll("button").forEach((i) => ((i as HTMLButtonElement).disabled = !previewsOn));
    window.dispatchEvent(new CustomEvent("openthink:previewsshown", { detail: { on: previewsOn } }));
  }
  syncItems();
  for (const [, key] of KIND_ROWS) window.dispatchEvent(new CustomEvent("openthink:kindmode", { detail: { key, on: state.settings[key] } }));
  window.addEventListener("openthink:viewmode", (e) => {
    itemsOn = !!(e as CustomEvent).detail?.bubbles;
    syncItems();
  });
  window.addEventListener("openthink:previewsmode", (e) => {
    previewsOn = !!(e as CustomEvent).detail?.on;
    syncItems();
  });
  parent.appendChild(sizeSection);

  // ---- Bubble sizes: everything that changes how big the circles are, in one place ----
  // Clearer wording (Oct 24): every slider says what moving it does, and both ends are explained.
  const { section: bubbleSection, body: bubbleBody } = makeSection("Bubble size weighting");
  bubbleBody.appendChild(h("div", { class: "ctrl-hint section-lead" }, "Change how big the circles on the map are, and what makes one bigger than another."));
  // One group (Oct 29): each slider makes groups with more of one thing visibly bigger.
  const sliderBox = h("div", { class: "weight-sliders" });
  sliderBox.appendChild(h("div", { class: "ctrl-label weight-head" }, "Bigger bubbles for groups with more…"));
  sliderBox.appendChild(h("div", { class: "ctrl-hint" }, "Slide right to make the groups with more of each one stand out. All the way left: it doesn't change the size."));
  sliderBox.appendChild(
    makeSlider("Members", state.settings.weightConnections, (v) => {
      state.settings.weightConnections = v;
      cb.onSettingsChange({ weightConnections: v });
      saveState(state);
    }, { hint: "Coalitions with more member groups." }),
  );
  for (const [label, key] of [["Events", "weightEvents"], ["Projects", "weightProjects"], ["Actions & volunteer roles", "weightActions"]] as const) {
    sliderBox.appendChild(
      makeSlider(label, state.settings[key], (v) => {
        state.settings[key] = v;
        cb.onSettingsChange({ [key]: v });
        saveState(state);
      }, { min: 0, max: 3, step: 0.1 }),
    );
  }
  bubbleBody.appendChild(sliderBox);
  // The opened group's size (Oct 26), then "All bubbles" last (Oct 29).
  bubbleBody.appendChild(h("div", { class: "ctrl-subhead" }, "When you open a group"));
  for (const [k, label, min, max, step, hint] of FOCUS_SLIDERS) bubbleBody.appendChild(focusSlider(k, label, min, max, step, hint));
  bubbleBody.appendChild(
    makeSlider("All bubbles", state.settings.nodeSize, (v) => {
      state.settings.nodeSize = v;
      cb.onSettingsChange({ nodeSize: v });
      saveState(state);
    }, { min: 0.4, max: 2.5, step: 0.05, hint: "Smaller ← → bigger. Every coalition and organization at once." }),
  );
  // Order (Oct 24): "Events, projects & actions", then Bubble size weighting, then Coalition forces.
  parent.insertBefore(bubbleSection, sizeSection.nextSibling);

  // ---- Advanced display settings (closed by default; added to the panel last) ----
  const { section: advSection, body: advBody } = makeSection("Advanced display settings", false);
  advSection.classList.add("advanced");
  const advExtras = h("div", { class: "adv-extras" });
  advBody.appendChild(advExtras);
  const subHead = (t: string) => h("div", { class: "adv-subhead" }, t);

  // ---- Coalition forces: their own section, right under Bubble size weighting ----
  // One section for everything that spreads the map out or draws it together (Oct 29): the general pulls and pushes
  // (from Advanced), the coalition ones, and the spacing in a group's zoomed-in view. Named so anyone can tell.
  const { section: coalSection, body: coalBody } = makeSection("How spread out the map is", false);
  coalBody.appendChild(h("div", { class: "ctrl-hint section-lead" }, "Groups gently push and pull on each other, like magnets. These sliders change how close together or spread out they sit."));
  coalBody.appendChild(
    makeSlider("Pull toward the middle", state.settings.centerForce, (v) => {
      state.settings.centerForce = v;
      cb.onSettingsChange({ centerForce: v });
      saveState(state);
    }, { hint: "Loose ← → tight: how strongly everything gathers in the centre of the map." }),
  );
  coalBody.appendChild(
    makeSlider("Space between organizations", state.settings.repelForce, (v) => {
      state.settings.repelForce = v;
      cb.onSettingsChange({ repelForce: v });
      saveState(state);
    }, { hint: "Closer ← → further apart: how much room organizations keep from each other." }),
  );
  coalBody.appendChild(
    makeSlider("Space between coalitions", state.settings.coalitionRepel, (v) => {
      state.settings.coalitionRepel = v;
      cb.onSettingsChange({ coalitionRepel: v });
      saveState(state);
    }, { hint: "Closer ← → further apart: how much room the big coalition bubbles keep from each other and everything else." }),
  );
  coalBody.appendChild(
    makeSlider("How tightly members cluster", state.settings.linkForce, (v) => {
      state.settings.linkForce = v;
      cb.onSettingsChange({ linkForce: v });
      saveState(state);
    }, { hint: "Loose ← → tight: how strongly each organization is drawn to the coalitions it belongs to." }),
  );
  coalBody.appendChild(
    makeSlider("How far members sit from their coalition", state.settings.linkDistance, (v) => {
      state.settings.linkDistance = v;
      cb.onSettingsChange({ linkDistance: v });
      saveState(state);
    }, { hint: "Closer ← → further: the distance between a coalition and its member groups." }),
  );
  // the zoomed-in view after you click a group (Oct 26 sliders, moved here Oct 29)
  coalBody.appendChild(h("div", { class: "ctrl-subhead" }, "When you open a group"));
  for (const [k, label, min, max, step, hint] of FOCUS_SPACING) coalBody.appendChild(focusSlider(k, label, min, max, step, hint));
  parent.insertBefore(coalSection, bubbleSection.nextSibling); // right under Bubble size weighting

  // ---- Group types ----
  const { section: groupsSection, body: groupsBody } = makeSection("Group Types");

  function renderGroups() {
    clear(groupsBody);
    for (const g of state.groups) {
      const row = h("div", { class: `group-row ${g.active ? "active" : ""}` });
      // Color picker (native input[type=color] for now)
      const colorInput = h("input", {
        type: "color",
        value: g.color,
        class: "color-input",
        title: "Pick color",
      }) as HTMLInputElement;
      colorInput.addEventListener("input", () => {
        g.color = colorInput.value;
        // Live update if active
        if (g.active) notifyGroupsChanged();
        else saveState(state);
      });
      const labelEl = h("div", { class: "group-label" }, g.label);
      const swatch = h("div", {
        class: "group-swatch",
        style: `background:${g.color}`,
      });
      // Toggle pill
      const toggle = h("button", {
        class: `switch sm ${g.active ? "on" : ""}`,
        type: "button",
        role: "switch",
        "aria-label": `Show group: ${g.label}`,
      });
      toggle.appendChild(h("span", { class: "knob" }));
      syncChecked(toggle);
      toggle.addEventListener("click", () => {
        g.active = !g.active;
        row.classList.toggle("active", g.active);
        toggle.classList.toggle("on", g.active);
        notifyGroupsChanged();
      });
      // Clicking the swatch opens the color picker
      swatch.addEventListener("click", () => colorInput.click());
      row.appendChild(swatch);
      row.appendChild(labelEl);
      row.appendChild(toggle);
      row.appendChild(colorInput);
      groupsBody.appendChild(row);
    }
  }
  renderGroups();

  // ---- Display (inside Advanced) ----
  const displayBody = h("div", { class: "adv-group" });
  advBody.appendChild(subHead("Display"));
  advBody.appendChild(displayBody);
  displayBody.appendChild(
    makeSlider("Line thickness", state.settings.linkThickness, (v) => {
      state.settings.linkThickness = v;
      cb.onSettingsChange({ linkThickness: v });
      saveState(state);
    }, { min: 0.5, max: 5, step: 0.1, hint: "The lines between coalitions and their members." }),
  );

  const animateBtn = h(
    "button",
    { class: "animate-btn", type: "button", title: "Shake the map so everything settles again" },
    "Re-settle the map",
  );
  animateBtn.addEventListener("click", () => cb.onAnimate());
  displayBody.appendChild(animateBtn);

  const resetBtn = h(
    "button",
    { class: "reset-btn", type: "button" },
    "Reset to defaults",
  );
  resetBtn.addEventListener("click", () => {
    state.settings = { ...DEFAULT_GRAPH_SETTINGS };
    for (const g of state.groups) g.active = true;
    cb.onSettingsChange(state.settings);
    notifyGroupsChanged();
    saveState(state);
    // Rebuild the panel with new values
    // (Easiest: reload entire controls section)
    location.reload();
  });
  displayBody.appendChild(resetBtn);

  parent.appendChild(advSection);

  // Suppress unused-import warning for typeLabel (kept for future use in group labels)
  void typeLabel;

  return {
    initialState() {
      return state;
    },
    activeRules() {
      return activeRulesFromSpecs(state.groups);
    },
    focusPanel() {
      const KEY = "openthink.sizes.closed";
      const BOX = "openthink.sizes.box";
      // Starts folded (Nov 13: it opened by itself over the map on phones); opening it is remembered on this device.
      let closed = true;
      try { closed = localStorage.getItem(KEY) !== "0"; } catch { /* ignore */ }
      const body = h("div", { class: "fsp-body", id: "fsp-body" });
      body.appendChild(h("div", { class: "fsp-sub" }, "Sizes"));
      for (const [k, label, min, max, step, hint] of FOCUS_SLIDERS) body.appendChild(focusSlider(k, label, min, max, step, hint));
      body.appendChild(h("div", { class: "fsp-sub" }, "Spacing"));
      for (const [k, label, min, max, step, hint] of FOCUS_SPACING) body.appendChild(focusSlider(k, label, min, max, step, hint));
      const reset = h("button", { type: "button", class: "fsp-reset" }, "Back to defaults");
      reset.addEventListener("click", () => {
        const d: Partial<Record<FocusKey, number>> = {};
        for (const [k] of [...FOCUS_SLIDERS, ...FOCUS_SPACING]) {
          state.settings[k] = DEFAULT_GRAPH_SETTINGS[k];
          d[k] = DEFAULT_GRAPH_SETTINGS[k];
          for (const i of focusInputs.get(k) || []) i.value = String(DEFAULT_GRAPH_SETTINGS[k]);
        }
        cb.onSettingsChange(d);
        saveState(state);
      });
      body.appendChild(reset);
      const grip = h("span", { class: "fsp-grip", "aria-hidden": "true" });
      grip.innerHTML = '<svg viewBox="0 0 10 16" width="10" height="16" fill="currentColor"><circle cx="2" cy="3" r="1.5"/><circle cx="8" cy="3" r="1.5"/><circle cx="2" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="2" cy="13" r="1.5"/><circle cx="8" cy="13" r="1.5"/></svg>';
      const toggle = h("button", { type: "button", class: "fsp-head", "aria-expanded": String(!closed), "aria-controls": "fsp-body", title: "Tap to open or close; drag to move" },
        grip, h("span", { class: "fsp-title" }, "Sizes and spacing"), h("span", { class: "fsp-chev", "aria-hidden": "true" }, "\u25be"));
      const sizer = h("span", { class: "fsp-resize", "aria-hidden": "true", title: "Drag to resize" });
      const panel = h("div", { class: `focus-sizes${closed ? " closed" : ""}`, role: "region", "aria-label": "Sizes and spacing in this view" }, toggle, body, sizer);

      // Move it by its title bar and resize it by its corner (Nov 13), with a mouse or a finger. Where it was put, and
      // its size, are remembered on this device; it is always kept inside the map.
      // Positions are worked out from the numbers set here, never read back from the page: in low-power mode every
      // style change eases over a millisecond, so a read right after a write still sees the old place.
      const host = () => panel.parentElement;
      let size: { w?: number; h?: number } = {};
      const place = (l: number, t: number) => {
        const p = host()?.getBoundingClientRect();
        if (!p || p.width < 50) return;
        if (size.w !== undefined) { size.w = Math.max(200, Math.min(size.w, p.width - 8)); panel.style.width = `${Math.round(size.w)}px`; }
        if (size.h !== undefined) { size.h = Math.max(120, Math.min(size.h, p.height - 8)); panel.style.height = `${Math.round(size.h)}px`; }
        const w = size.w ?? panel.offsetWidth;
        const h = Math.min(panel.classList.contains("closed") ? panel.offsetHeight : size.h ?? panel.offsetHeight, p.height - 8);
        Object.assign(panel.style, {
          left: `${Math.round(Math.max(4, Math.min(l, p.width - w - 4)))}px`,
          top: `${Math.round(Math.max(4, Math.min(t, p.height - h - 4)))}px`,
          right: "auto", bottom: "auto",
        });
      };
      const where = () => { // the panel's place in the map, from the stylesheet's corner position the first time
        if (panel.style.left) return { l: parseFloat(panel.style.left), t: parseFloat(panel.style.top) };
        const p = host()!.getBoundingClientRect(), r = panel.getBoundingClientRect();
        return { l: r.left - p.left, t: r.top - p.top };
      };
      const keepInside = () => { if (panel.style.left && panel.offsetParent !== null) { const w = where(); place(w.l, w.t); } };
      const save = () => { try { localStorage.setItem(BOX, JSON.stringify({ l: panel.style.left, t: panel.style.top, w: size.w, h: size.h })); } catch { /* ignore */ } };
      try {
        const b = JSON.parse(localStorage.getItem(BOX) || "null") as { l?: string; t?: string; w?: number; h?: number } | null;
        if (typeof b?.w === "number") { size.w = b.w; panel.style.width = `${b.w}px`; }
        if (typeof b?.h === "number") { size.h = b.h; panel.style.height = `${b.h}px`; }
        if (b?.l && b.t) Object.assign(panel.style, { left: b.l, top: b.t, right: "auto", bottom: "auto" });
      } catch { /* ignore */ }
      new ResizeObserver(() => keepInside()).observe(panel); // also runs when the panel appears
      window.addEventListener("resize", () => keepInside());

      let suppressClick = false;
      const track = (handle: HTMLElement, onMove: (dx: number, dy: number, from: { l: number; t: number; w: number; h: number }) => void, needs = 6) => {
        let start: { x: number; y: number; id: number; from: { l: number; t: number; w: number; h: number }; moving: boolean } | null = null;
        handle.addEventListener("pointerdown", (e) => {
          if (e.button !== 0) return;
          start = { x: e.clientX, y: e.clientY, id: e.pointerId, from: { ...where(), w: size.w ?? panel.offsetWidth, h: size.h ?? panel.offsetHeight }, moving: false };
        });
        handle.addEventListener("pointermove", (e) => {
          if (!start || e.pointerId !== start.id) return;
          const dx = e.clientX - start.x, dy = e.clientY - start.y;
          if (!start.moving) {
            if (Math.hypot(dx, dy) < needs) return;
            start.moving = true;
            handle.setPointerCapture(e.pointerId);
            panel.classList.add("moving");
          }
          e.preventDefault();
          onMove(dx, dy, start.from);
        });
        const end = () => {
          if (start?.moving) { panel.classList.remove("moving"); save(); if (handle === toggle) suppressClick = true; }
          start = null;
        };
        handle.addEventListener("pointerup", end);
        handle.addEventListener("pointercancel", end);
      };
      track(toggle, (dx, dy, f) => place(f.l + dx, f.t + dy));
      track(sizer, (dx, dy, f) => { size = { w: f.w + dx, h: f.h + dy }; place(f.l, f.t); }, 1);

      toggle.addEventListener("click", (e) => {
        if (suppressClick) { suppressClick = false; e.preventDefault(); return; } // that was a drag, not a tap
        closed = !panel.classList.toggle("closed") ? false : true;
        toggle.setAttribute("aria-expanded", String(!closed));
        try { localStorage.setItem(KEY, closed ? "1" : "0"); } catch { /* ignore */ }
        requestAnimationFrame(() => keepInside());
      });
      // stop map drags/zooms starting on the panel
      for (const ev of ["pointerdown", "wheel", "dblclick", "touchstart"]) panel.addEventListener(ev, (e) => e.stopPropagation());
      return panel;
    },
    advancedContainer() {
      return advExtras;
    },
  };
}
