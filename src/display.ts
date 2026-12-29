import { trackDispose } from "./remount";
// Two whole-site display modes, remembered in this browser:
//  - Large print: bigger text and buttons, fewer things on screen (no item dots around groups, no legend, no
//    Topics page), for anyone who finds the full map too busy or too small to read.
//  - Low-power: no decorative animation and the Topics page in its Simple style, for older phones and tablets.
//    Turned on automatically on devices that report very little memory or very few processor cores.
// Both work by a class on <html> (styles.css) plus a few checks elsewhere (perf.ts, index.html's loading screen).

const LP = "openthink.lowpower";
const LG = "openthink.largeprint";

function stored(key: string): boolean | null {
  try {
    const v = localStorage.getItem(key);
    return v === "1" ? true : v === "0" ? false : null;
  } catch {
    return null;
  }
}
function store(key: string, on: boolean) {
  try {
    localStorage.setItem(key, on ? "1" : "0");
  } catch {
    /* ignore */
  }
}

/** A device that reports at most 2 GB of memory or 2 processor cores starts in low-power mode. */
export function weakDevice(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return (nav.deviceMemory !== undefined && nav.deviceMemory <= 2) || (navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency <= 2);
}

const root = document.documentElement;
const subs = new Set<() => void>();
export function onDisplayChange(f: () => void) {
  subs.add(f);
  trackDispose(() => subs.delete(f)); // a copy of the map replaced by newer data stops listening (src/remount.ts)
}

export const lowPower = () => root.classList.contains("low-power");
export const largePrint = () => root.classList.contains("large-print");

export function setLowPower(on: boolean, remember = true) {
  root.classList.toggle("low-power", on);
  if (remember) store(LP, on);
  subs.forEach((f) => f());
}
export function setLargePrint(on: boolean) {
  root.classList.toggle("large-print", on);
  store(LG, on);
  subs.forEach((f) => f());
}

/** Apply the saved choices (or the automatic low-power guess) before anything is drawn. */
export function initDisplay() {
  root.classList.toggle("low-power", stored(LP) ?? weakDevice());
  root.classList.toggle("large-print", stored(LG) ?? false);
}

function switchRow(label: string, hint: string, get: () => boolean, set: (v: boolean) => void): HTMLElement {
  const row = document.createElement("div");
  row.className = "control";
  const top = document.createElement("div");
  top.className = "toggle-row";
  const l = document.createElement("label");
  l.className = "ctrl-label";
  l.textContent = label;
  const sw = document.createElement("button");
  sw.type = "button";
  sw.className = "switch";
  sw.setAttribute("role", "switch");
  sw.setAttribute("aria-label", label);
  sw.innerHTML = '<span class="knob"></span>';
  const sync = () => {
    sw.classList.toggle("on", get());
    sw.setAttribute("aria-checked", String(get()));
  };
  sync();
  onDisplayChange(sync);
  sw.addEventListener("click", () => set(!get()));
  l.addEventListener("click", () => set(!get())); // the words switch it too, not just the small switch
  top.append(l, sw);
  const h = document.createElement("div");
  h.className = "ctrl-hint";
  h.textContent = hint;
  row.append(top, h);
  return row;
}

/** The two switches for Map settings → Advanced display settings. */
export function displayControls(): HTMLElement {
  const box = document.createElement("div");
  box.append(
    switchRow("Large print", "Bigger text, fewer things on screen, simpler pages.", largePrint, setLargePrint),
    switchRow("Reduce motion", weakDevice() ? "On by default for this device: less movement and animation, lighter pages." : "Less movement and animation, and lighter pages for older phones and tablets.", lowPower, (v) => setLowPower(v)),
  );
  return box;
}

/** The "Aa Large print" button in the top bar: large print on or off in one tap. */
export function largePrintButton(): HTMLElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "lp-btn";
  const sync = () => {
    b.setAttribute("aria-pressed", String(largePrint()));
    b.title = largePrint() ? "Large print is on — tap for the full map" : "Large print: bigger text, fewer things on screen";
    b.innerHTML = `<span class="lp-aa" aria-hidden="true">Aa</span><span class="lp-word">${largePrint() ? "Large print: on" : "Large print"}</span>`;
  };
  sync();
  onDisplayChange(sync);
  b.addEventListener("click", () => setLargePrint(!largePrint()));
  return b;
}

/**
 * The "Accessibility" button in the top bar (Oct 24: Large print moved behind it). Opens a small panel with the
 * essential settings: Large print and Reduce motion (low-power mode). More can be added here as we iterate.
 */
export function accessibilityButton(): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "a11y-wrap";
  const b = document.createElement("button");
  b.type = "button";
  b.className = "a11y-btn";
  b.setAttribute("aria-haspopup", "dialog");
  b.setAttribute("aria-expanded", "false");
  b.setAttribute("aria-label", "Accessibility settings");
  b.title = "Accessibility: large print, reduce motion";
  // Compact (Oct 28): the universal-access figure, with the word only where there's room; a dot when a setting is on.
  b.innerHTML = '<svg class="a11y-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="6.6" r="1.7" fill="currentColor"/><path d="M6.5 9.4l5.5 1.2 5.5-1.2M12 10.6v3.6m0 0l-2.6 4.6m2.6-4.6l2.6 4.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="a11y-word">Accessibility</span><span class="a11y-dot" aria-hidden="true"></span>';
  const panel = document.createElement("div");
  panel.className = "a11y-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Accessibility settings");
  panel.hidden = true;
  const head = document.createElement("div");
  head.className = "a11y-head";
  const title = document.createElement("span");
  title.textContent = "Accessibility";
  const x = document.createElement("button");
  x.type = "button";
  x.className = "a11y-x";
  x.setAttribute("aria-label", "Close");
  x.textContent = "\u00d7";
  head.append(title, x);
  panel.append(
    head,
    switchRow("Large print", "Bigger text and buttons, fewer things on screen, simpler pages.", largePrint, setLargePrint),
    switchRow("Reduce motion", weakDevice() ? "On by default for this device: less movement and animation, lighter pages." : "Less movement and animation, and lighter pages for older phones and tablets.", lowPower, (v) => setLowPower(v)),
  );
  // Dec 3 (Nathan, Access 1A and 2A): his words, capitalized, the whole phrase one link. It opens "Write to the map
  // team" (feedbackbtn.ts) marked as being about accessibility, with an empty box.
  const more = document.createElement("button");
  more.type = "button";
  more.className = "a11y-more";
  more.textContent = "Want to see more accessibility options here?  Let us know";
  more.addEventListener("click", (e) => {
    e.stopPropagation();
    set(false);
    window.dispatchEvent(new CustomEvent("openthink:feedback", {
      detail: { from: "Accessibility panel", topic: { name: "Accessibility", ask: "Which option would help you?" } },
    }));
  });
  panel.append(more);
  // The top bar scrolls sideways on small screens (overflow: auto), which clips anything popping out of it, so the
  // panel lives on <body> and is placed under the button each time it opens (Oct 24 bug: it opened invisibly).
  const place = () => {
    const r = b.getBoundingClientRect();
    panel.style.top = `${Math.round(r.bottom + 8)}px`;
    // Under the button, but always fully on screen (Nov 12 bug: on a phone the button sits mid-bar, so a panel
    // lined up with its right edge ran off the left side).
    const w = panel.offsetWidth || 300;
    const right = Math.min(Math.round(window.innerWidth - r.right), window.innerWidth - w - 8);
    panel.style.right = `${Math.max(8, right)}px`;
    panel.style.maxHeight = `${Math.max(120, window.innerHeight - Math.round(r.bottom) - 16)}px`;
  };
  const set = (open: boolean) => {
    panel.hidden = !open; // shown first, so place() can measure it
    if (open) place();
    b.setAttribute("aria-expanded", String(open));
  };
  window.addEventListener("resize", () => { if (!panel.hidden) place(); });
  b.addEventListener("click", (e) => { e.stopPropagation(); set(b.getAttribute("aria-expanded") !== "true"); });
  x.addEventListener("click", () => { set(false); b.focus(); });
  document.addEventListener("click", (e) => { if (!panel.hidden && !wrap.contains(e.target as Node) && !panel.contains(e.target as Node)) set(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { set(false); b.focus(); } });
  const sync = () => {
    const on = largePrint() || lowPower();
    b.classList.toggle("on", on);
    b.title = on ? `Accessibility: ${[largePrint() && "large print", lowPower() && "reduce motion"].filter(Boolean).join(", ")} on` : "Accessibility: large print, reduce motion";
  };
  sync();
  onDisplayChange(sync);
  wrap.append(b);
  document.body.appendChild(panel);
  return wrap;
}
