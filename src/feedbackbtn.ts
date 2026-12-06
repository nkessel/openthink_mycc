// Chat bubble, always on the map (Nov 23, board 94; Nov 29: a plain support-chat bubble, no "Feedback" label). It opens
// "Write to the map team" (Dec 2, Option A: team faces, a signed people-only note), which goes straight to the Feedback tab of the sheet (apps-script/SignIn.gs, mapFeedback_)
// and emails the team an alert. No sign-in, no Google Form. Real people answer, so the note says replies take 1-3 days.
// Drag it anywhere: it snaps to the nearest side and remembers the spot on this device.
// Dec 3 (Nathan): it covered the + button on smaller screens. It now starts on the right edge, well above the + button
// (not next to it), sits beside the details panel while that is open, steps out of the way of the + button wherever
// it is dragged, and hides while the + menu is open.
import { h } from "./dom";
import { api } from "./auth";
import { FORMS } from "./forms.config";

const STORE = "openthink.feedbackPos"; // { side: "left" | "right", y: fraction of the screen height }
type Pos = { side: "left" | "right"; y: number };
const ICON = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>`;

let openPanel: ((from?: string, topic?: Topic) => void) | null = null;
/** A topic tag above an empty box (Dec 3, Access 2A): the team still sees what it's about, with nothing to delete. */
export type Topic = { name: string; ask: string };
/** Opens the chat (from the + menu, the note's "let us know" link, or the Accessibility panel's link). */
export function openFeedback(from = "", topic?: Topic): boolean {
  if (!openPanel) return false;
  openPanel(from, topic);
  return true;
}

export function createFeedbackButton(where: () => string): void {
  const btn = h("button", { type: "button", class: "fbk", "aria-haspopup": "dialog", "aria-expanded": "false", title: "Write to the map team", "aria-label": "Write to the map team" }) as HTMLButtonElement;
  btn.innerHTML = ICON;
  // Dec 6 (Nathan): "let's take out the chat bubble for now, in favor of a contact us section" (Contact us in the top
  // bar). The note to the team still opens from the + menu, the note at the bottom and the Accessibility panel.
  btn.hidden = true;
  document.body.appendChild(btn);

  let pos: Pos | null = null;
  try { pos = JSON.parse(localStorage.getItem(STORE) || "null"); } catch { /* private window */ }
  /** The details panel on the right, while it is open beside the map (on phones it covers the whole screen). */
  const drawerWidth = () => {
    const d = document.querySelector(".drawer.open") as HTMLElement | null;
    if (!d) return 0;
    const w = d.getBoundingClientRect().width;
    return w < innerWidth - 40 ? w : 0;
  };
  /** Keep clear of the + button and its glow: if the two would touch, move up above it. */
  const clearOfFab = () => {
    const fab = document.querySelector(".fab")?.getBoundingClientRect();
    if (!fab || !fab.width) return;
    const r = btn.getBoundingClientRect(), pad = 18;
    const touches = r.left < fab.right + pad && r.right > fab.left - pad && r.top < fab.bottom + pad && r.bottom > fab.top - pad;
    if (!touches) return;
    btn.style.bottom = "";
    btn.style.top = `${Math.max(70, fab.top - pad - r.height)}px`;
  };
  const place = () => {
    const bh = btn.offsetHeight, H = innerHeight, m = 12;
    btn.style.left = btn.style.top = btn.style.right = btn.style.bottom = "";
    const side = pos?.side ?? "right";
    // first visit: on the right edge, a bit above the middle of the screen
    const y = Math.min(Math.max((pos ? pos.y : 0.42) * H, 70), H - bh - m);
    btn.style.top = `${y}px`;
    btn.style[side] = `${m + (side === "right" ? drawerWidth() : 0)}px`;
    clearOfFab();
  };
  requestAnimationFrame(() => { place(); btn.classList.add("in"); });
  addEventListener("resize", () => { place(); if (!panel.hidden) aim(); });
  // the + button settles after the map loads, and the details panel opens and closes: follow both
  for (const t of [600, 1800, 4000]) setTimeout(place, t);
  const watch = new MutationObserver(() => {
    const menuOpen = !!document.querySelector(".fab-wrap.open");
    btn.classList.toggle("tucked", menuOpen);
    if (!drag) { btn.classList.add("snapping"); place(); setTimeout(() => btn.classList.remove("snapping"), 260); }
  });
  const watchAll = () => document.querySelectorAll(".drawer, .fab-wrap").forEach((el) => watch.observe(el, { attributes: true, attributeFilter: ["class"] }));
  watchAll();
  setTimeout(watchAll, 1800); // the map's own parts may arrive after this button

  // ---- dragging (a press that moves more than a few pixels is a drag, not a click)
  let drag: { x: number; y: number; ox: number; oy: number; moved: boolean } | null = null;
  btn.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const r = btn.getBoundingClientRect();
    drag = { x: e.clientX, y: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, moved: false };
    btn.setPointerCapture(e.pointerId);
  });
  btn.addEventListener("pointermove", (e) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    if (!drag.moved) { drag.moved = true; btn.classList.add("dragging"); close(); }
    btn.style.right = btn.style.bottom = "";
    btn.style.left = `${Math.min(Math.max(e.clientX - drag.ox, 0), innerWidth - btn.offsetWidth)}px`;
    btn.style.top = `${Math.min(Math.max(e.clientY - drag.oy, 0), innerHeight - btn.offsetHeight)}px`;
  });
  const drop = () => {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    btn.classList.remove("dragging");
    if (!moved) return;
    const r = btn.getBoundingClientRect();
    pos = { side: r.left + r.width / 2 < innerWidth / 2 ? "left" : "right", y: r.top / innerHeight };
    try { localStorage.setItem(STORE, JSON.stringify(pos)); } catch { /* not kept: fine */ }
    btn.classList.add("snapping");
    place();
    setTimeout(() => btn.classList.remove("snapping"), 260);
    btn.dataset.dragged = "1";
  };
  btn.addEventListener("pointerup", drop);
  btn.addEventListener("pointercancel", drop);
  btn.addEventListener("click", () => {
    if (btn.dataset.dragged) { delete btn.dataset.dragged; return; }
    if (panel.hidden) show(); else close();
  });

  // ---- the panel (Dec 2, Option A): the team's faces and names, a signed note saying people read every message
  // (no bots, no AI), your message, then a plain "Sent" receipt. No avatar and no automatic reply bubble.
  const TITLE = "Write to the map team";
  const faces = h("div", { class: "faces", "aria-hidden": "true" },
    h("span", { class: "face n" }, "N"), h("span", { class: "face a" }, "A"), h("span", { class: "face t" }, "T"));
  const ASK = "Write your message…";
  const msg = h("textarea", { rows: "3", placeholder: ASK, "aria-label": "Your message" }) as HTMLTextAreaElement;
  const tag = h("span", { class: "fbk-topic", hidden: "" });
  const email = h("input", { type: "email", placeholder: "Your email (we'll reply there)", autocomplete: "email", "aria-label": "Your email (we'll reply there)" }) as HTMLInputElement;
  const trap = h("input", { type: "text", name: "website", tabindex: "-1", autocomplete: "off", class: "fbk-trap", "aria-hidden": "true" }) as HTMLInputElement;
  const status = h("p", { class: "fbk-status", role: "status", "aria-live": "polite" });
  const send = h("button", { type: "button", class: "fbk-send" }, "Send to the team") as HTMLButtonElement;
  const x = h("button", { type: "button", class: "fbk-x", "aria-label": "Close" }, "✕");
  const head = h("div", { class: "fbk-head" }, faces,
    h("div", {}, h("h3", {}, TITLE), h("p", { class: "fbk-sub" }, "Nathan, Aissata and Turibius")), x);
  const intro = h("div", { class: "a-intro" },
    h("span", { class: "human" }, "● Read by people. No bots, no AI."),
    h("p", {}, "Hi! We're the volunteers who build this map. Every message is read and answered by one of us, by hand."),
    h("p", {}, "We're a small team, so it can take 1 to 3 days to hear back."),
    h("span", { class: "sig" }, "— Nathan, Aissata and Turibius"));
  const log = h("div", { class: "fbk-log" }, intro);
  const form = h("div", { class: "fbk-form" }, tag, msg, email, trap, status, h("div", { class: "fbk-row" }, send));
  const panel = h("div", { class: "fbk-panel", role: "dialog", "aria-label": TITLE, hidden: "" }, head, log, form);
  document.body.appendChild(panel);
  function addSent(text: string, replyTo: string) {
    const mine = h("div", { class: "fbk-msg me" }, h("div", { class: "fbk-bubble" }, text));
    const receipt = h("p", { class: "receipt" }, h("b", {}, "Sent ✓"),
      replyTo ? ` One of us will read this and reply to ${replyTo}, usually within 1 to 3 days.`
        : " Add your email below if you'd like a reply.");
    log.append(mine, receipt);
    log.scrollTop = log.scrollHeight;
  }
  let from = "";
  let topic: Topic | undefined;

  function aim() {
    const r = btn.getBoundingClientRect(), W = innerWidth, H = innerHeight, m = 12;
    const pw = Math.min(360, W - 2 * m), ph = panel.offsetHeight || 420;
    if (!r.width) {
      // No bubble on the map (Dec 6): opened from the + menu, the note or Accessibility, it sits in the middle.
      panel.style.left = `${Math.round((W - pw) / 2)}px`;
      panel.style.top = `${Math.round(Math.max(m, (H - ph) / 2))}px`;
      panel.style.transformOrigin = "50% 50%";
      return;
    }
    const left = Math.min(Math.max(r.left + r.width / 2 < W / 2 ? r.left : r.right - pw, m), W - pw - m);
    const above = r.top - ph - 10 > m;
    panel.style.left = `${left}px`;
    panel.style.top = `${above ? r.top - ph - 10 : Math.min(r.bottom + 10, H - ph - m)}px`;
    panel.style.transformOrigin = `${r.left + r.width / 2 - left}px ${above ? "100%" : "0"}`;
  }
  function show(f = "", t?: Topic) {
    from = f;
    topic = t;
    tag.hidden = !t;
    tag.textContent = t ? `About: ${t.name}` : "";
    msg.placeholder = t ? t.ask : ASK;
    status.textContent = "";
    panel.hidden = false; panel.classList.remove("closing");
    aim();
    btn.setAttribute("aria-expanded", "true");
    msg.focus();
  }
  function close() {
    if (panel.hidden || panel.classList.contains("closing")) return;
    btn.setAttribute("aria-expanded", "false");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { panel.hidden = true; return; }
    panel.classList.add("closing");
    setTimeout(() => { panel.hidden = true; panel.classList.remove("closing"); }, 170);
  }
  openPanel = show;
  window.addEventListener("openthink:feedback", (e) => {
    const d = (e as CustomEvent).detail || {};
    // opened from a link elsewhere: the chat sits by its bubble, so ignore the click that opened it
    setTimeout(() => show(String(d.from || ""), d.topic), 0);
  });
  x.addEventListener("click", close);
  panel.addEventListener("keydown", (e) => { if (e.key === "Escape") { close(); btn.focus(); } });
  document.addEventListener("pointerdown", (e) => { if (!panel.hidden && !panel.contains(e.target as Node) && !btn.contains(e.target as Node)) close(); });

  // Enter sends, Shift+Enter makes a new line (as in other chats)
  msg.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send.click(); } });
  send.addEventListener("click", async () => {
    const text = msg.value.trim();
    if (!text) { status.textContent = "Please type a message first."; msg.focus(); return; }
    send.disabled = true;
    status.textContent = "Sending…";
    const page = [topic ? `About: ${topic.name}` : "", where(), from].filter(Boolean).join(" · ");
    const r = await api({ action: "feedback", message: text, email: email.value.trim(), website: trap.value, page });
    send.disabled = false;
    if (r.ok) {
      status.textContent = "";
      addSent(text, email.value.trim());
      msg.value = "";
      msg.focus();
      return;
    }
    if (/reload the page/i.test(r.error || "") && FORMS.feedback.url) {
      // the sheet script hasn't been updated with the Feedback button yet: use the feedback form, note copied
      try { await navigator.clipboard.writeText(text); } catch { /* no clipboard */ }
      status.textContent = "Opening the feedback form; your message is copied, so you can paste it there.";
      window.open(FORMS.feedback.url, "_blank", "noopener");
      return;
    }
    status.textContent = r.error || "That didn't work. Please try again.";
  });
}
