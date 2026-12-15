// Sign-in for the on-map forms (Nov 5): "Sign in with Google" or a login link by email ("Confirm with email",
// for Yahoo, Hotmail, …). Either way the sheet script (apps-script/SignIn.gs) gives back a session token that
// works for 30 days; it is kept in this browser only. Signed in, the + menu's forms are sent straight to the
// map (src/quickform.ts) instead of through the Google Form. The script still checks every submission against
// the Editors tab, so the token alone can't change anything a person doesn't manage.
import { LIVE_DATA_URL } from "./data.config";
import { GOOGLE_CLIENT_ID } from "./signin.config";
import { h } from "./dom";
import { count as countUse } from "./usage";

export interface Session { token: string; email: string; expires: number; how: string }
export type Answers = Record<string, string | string[]>;
type Reply = Record<string, any>;

const KEY = "mycc-session";
const listeners = new Set<() => void>();
let current: Session | null = load();

function load(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null");
    if (s && typeof s.token === "string" && typeof s.email === "string" && s.expires > Date.now()) return s;
    localStorage.removeItem(KEY);
  } catch { /* storage blocked */ }
  return null;
}
function save(s: Session | null) {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch { /* storage blocked: signed in for this page only */ }
}

/** The current session, or null (signed out or expired). */
export function session(): Session | null {
  if (current && current.expires <= Date.now()) setSession(null);
  return current;
}
function setSession(s: Session | null) {
  current = s;
  save(s);
  listeners.forEach((fn) => fn());
}
export function onSessionChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function signOut(): void {
  setSession(null);
  try { window.google?.accounts.id.disableAutoSelect(); } catch { /* not loaded */ }
}
// Another tab signed in or out
window.addEventListener("storage", (e) => {
  if (e.key === KEY) { current = load(); listeners.forEach((fn) => fn()); }
});

/** A reply that carries a session (Google sign-in, Log in): keep it. */
function keep(r: Reply): void {
  if (r.ok && r.session) setSession({ token: r.session, email: r.email, expires: Date.parse(r.expires), how: r.how });
}

/** POST to the sheet's web app, the same way the confirmation page does (no cookies, text/plain: no preflight). */
export async function api(body: Reply): Promise<Reply> {
  try {
    const res = await fetch(LIVE_DATA_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body), credentials: "omit", redirect: "follow" });
    return await res.json();
  } catch {
    return { ok: false, error: "Couldn't reach the map's server. Check your connection and try again." };
  }
}

/** Sends the filled-in form as the signed-in person. On an expired session, signs out (the answers stay put). */
export async function submitSignedIn(kind: string, answers: Answers): Promise<Reply> {
  const s = session();
  if (!s) return { ok: false, signedOut: true, error: "Please sign in first." };
  const r = await api({ action: "submitForm", session: s.token, kind, answers });
  if (r.signedOut) setSession(null);
  return r;
}

/** "Confirm with email": asks for a login link (with the form waiting for it, when there is one). */
export function requestLoginLink(email: string, kind?: string, answers?: Answers): Promise<Reply> {
  countUse("Sign in started", { how: "email", form: kind ?? "none" });
  return api(kind ? { action: "emailLink", email, kind, answers } : { action: "emailLink", email });
}

// ---------------------------------------------------------------- Google Identity Services

interface GoogleId {
  initialize(o: Record<string, unknown>): void;
  renderButton(el: HTMLElement, o: Record<string, unknown>): void;
  disableAutoSelect(): void;
}
declare global { interface Window { google?: { accounts: { id: GoogleId } } } }

export const googleEnabled = (): boolean => !!GOOGLE_CLIENT_ID;
let gis: Promise<GoogleId> | null = null;
let onGoogle: ((r: Reply) => void) | null = null;
let onGoogleStart: (() => void) | null = null;
function loadGoogle(): Promise<GoogleId> {
  gis ??= new Promise<GoogleId>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => {
      const id = window.google?.accounts.id;
      if (!id) return reject(new Error("no Google"));
      id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        auto_select: false,
        callback: async (resp: { credential?: string }) => {
          // Dec 6 (Nathan): "there's a ~1s delay between clicking my account in the popup and it registering on
          // the site. there should be a little animation while loading"
          if (resp.credential) { onGoogleStart?.(); countUse("Sign in started", { how: "google" }); }
          const r = resp.credential ? await api({ action: "google", credential: resp.credential }) : { ok: false, error: "Google sign-in was cancelled." };
          if (r.ok) countUse("Signed in", { how: "google" });
          keep(r);
          onGoogle?.(r);
        },
      });
      resolve(id);
    };
    s.onerror = () => { gis = null; reject(new Error("Google sign-in couldn't load")); };
    document.head.appendChild(s);
  });
  return gis;
}

/** Puts Google's own "Sign in with Google" button in `box`. `done` gets the script's reply after sign-in;
 * `start` runs as soon as the person picks their account in Google's popup, while the script checks it. */
export function googleButton(box: HTMLElement, done: (r: Reply) => void, start?: () => void): void {
  if (!googleEnabled()) return;
  // Dec 6: Google's button draws in stages (a plain button, then its own frame, then "Sign in as …"), which
  // read as a glitch when the panel opened. A same-sized placeholder holds the spot and the real button fades
  // in once its frame has loaded and settled.
  box.classList.add("acct-gwait");
  const holder = h("div", { class: "acct-gholder" });
  box.replaceChildren(h("div", { class: "acct-gskel", "aria-hidden": "true" }), holder);
  let shown = false;
  const show = () => { if (!shown) { shown = true; box.classList.add("acct-gready"); } };
  loadGoogle()
    .then((id) => {
      id.renderButton(holder, { type: "standard", theme: "filled_black", size: "large", shape: "pill", text: "signin_with", width: 260 });
      const watch = () => {
        const frame = holder.querySelector("iframe");
        if (!frame) return false;
        frame.addEventListener("load", () => setTimeout(show, 350), { once: true });
        return true;
      };
      if (!watch()) {
        const mo = new MutationObserver(() => { if (watch()) mo.disconnect(); });
        mo.observe(holder, { childList: true, subtree: true });
      }
      setTimeout(show, 2500); // never wait longer than this
      // Google's button is an iframe, so clicks inside it aren't seen here: the button the pointer last
      // entered (or the last one drawn) gets the reply.
      const mine = () => { onGoogle = done; onGoogleStart = start ?? null; };
      mine();
      box.addEventListener("pointerenter", mine);
      box.addEventListener("focusin", mine);
    })
    .catch(() => { box.classList.remove("acct-gwait"); box.replaceChildren(h("span", { class: "acct-note" }, "Google sign-in couldn't load. Use your email instead.")); });
}

/** Loads Google's sign-in script early (when the pointer nears the account button), so its button is ready sooner. */
export function warmGoogle(): void {
  if (googleEnabled()) loadGoogle().catch(() => { /* shown when the panel opens */ });
}

/** Dec 6, Login 2C (team pick): the heads-up line shown before signing in. */
export const HEADS_UP = "Heads up: signing in can be slow, since the map runs on free tools.";
/** Dec 6, Login 1C (team pick): what's happening, with a moving bar while it works. */
export function waitBox(text: string): HTMLElement {
  return h("div", { class: "acct-wait" }, h("div", { class: "acct-wait-row" }, text), h("div", { class: "acct-bar", "aria-hidden": "true" }, h("b", {})));
}
/** Dec 6, Login 3B (team pick). The count goes down as the days pass. */
function stayText(s: Session): string {
  const n = Math.max(1, Math.ceil((s.expires - Date.now()) / 864e5));
  return `You'll stay signed in on this device for ${n} more ${n === 1 ? "day" : "days"}.`;
}
const reducedMotion = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// ---------------------------------------------------------------- top right: "Sign in" / signed-in email

/** The top bar's account button and its panel (Google, or a login link by email; Sign out when signed in). */
export function accountButton(): HTMLElement {
  const wrap = h("div", { class: "acct-wrap" });
  const btn = h("button", { type: "button", class: "acct-btn", "aria-haspopup": "dialog", "aria-expanded": "false" }) as HTMLButtonElement;
  const panel = h("div", { class: "acct-panel", role: "dialog", "aria-label": "Sign in" });
  panel.hidden = true;
  wrap.append(btn, panel);
  btn.addEventListener("pointerenter", warmGoogle, { once: true });
  btn.addEventListener("focus", warmGoogle, { once: true });

  // Dec 6: the panel fades and slides in and out instead of popping. The signed-out panel is built once and
  // kept, so Google's button doesn't redraw every time the panel opens.
  let built: "in" | "out" | null = null;
  let justIn = false;
  let hideTimer = 0;
  const isOpen = () => panel.classList.contains("open");
  const setOpen = (open: boolean) => {
    if (open === isOpen()) return;
    btn.setAttribute("aria-expanded", String(open));
    clearTimeout(hideTimer);
    if (open) {
      renderPanel();
      panel.hidden = false;
      void panel.offsetWidth; // start the transition from the closed look
      panel.classList.add("open");
    } else {
      panel.classList.remove("open");
      if (reducedMotion()) panel.hidden = true;
      else hideTimer = window.setTimeout(() => { if (!isOpen()) panel.hidden = true; }, 200);
    }
  };
  const close = (focus = true) => { setOpen(false); if (focus) btn.focus(); };
  btn.addEventListener("click", (e) => { e.stopPropagation(); if (!isOpen() && !session()) countUse("Sign in opened"); setOpen(!isOpen()); });
  document.addEventListener("click", (e) => { if (!wrap.contains(e.target as Node)) setOpen(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen()) close(); });

  function renderButton() {
    const s = session();
    btn.classList.toggle("on", !!s);
    btn.title = s ? `Signed in as ${s.email}` : "Point people: sign in to send the + forms straight to the map";
    btn.replaceChildren(
      h("span", { class: "acct-avatar", "aria-hidden": "true" }, s ? s.email[0].toUpperCase() : "👤"),
      h("span", { class: "acct-word" }, s ? s.email : "Sign in"),
    );
    btn.setAttribute("aria-label", s ? `Signed in as ${s.email}` : "Sign in");
  }

  function renderPanel() {
    const s = session();
    if (s) {
      // Dec 6 (Nathan): "no need to have the two buttons after, since it's just a little popup. instead we can
      // have an 'x' in the top right corner of the popup and some small close button for closing it as well."
      // Sign out stays a small red link (Dec 2: "sign out should be just a small text link (maybe even red)").
      const x = h("button", { type: "button", class: "acct-x", "aria-label": "Close" }, "\u00d7");
      x.addEventListener("click", () => close());
      const shut = h("button", { type: "button", class: "acct-close" }, "Close");
      shut.addEventListener("click", () => close());
      const out = h("button", { type: "button", class: "acct-out" }, "Sign out");
      out.addEventListener("click", () => { signOut(); close(); });
      panel.setAttribute("aria-label", "Signed in");
      panel.replaceChildren(
        x,
        h("div", { class: `acct-head acct-done${justIn ? " acct-pop" : ""}` }, h("span", { class: "acct-ok", "aria-hidden": "true" }, "\u2713"), "You're signed in"),
        h("p", { class: "acct-email" }, s.email),
        h("p", { class: "acct-note" }, stayText(s)),
        h("div", { class: "acct-actions" }, out, shut),
      );
      built = "in";
      justIn = false;
      return;
    }
    if (built === "out") return;
    built = "out";
    const msg = h("p", { class: "acct-msg", role: "status" });
    const gbox = h("div", { class: "acct-google" });
    googleButton(gbox, (r) => {
      gbox.classList.remove("acct-busy");
      if (!r.ok) msg.textContent = r.error || "Google sign-in didn't work."; // on success the panel shows "You're signed in"
    }, () => {
      gbox.classList.add("acct-busy");
      msg.replaceChildren(waitBox("Signing you in\u2026"));
      justIn = true;
    });
    panel.setAttribute("aria-label", "Sign in");
    panel.replaceChildren(
      h("div", { class: "acct-head" }, "Sign in"),
      // Dec 10 (board L): say who sign-in is for, and that nobody else needs it.
      h("p", { class: "acct-note" }, "For ", h("b", {}, "point people"), " (the people who keep a group’s info up to date): once signed in, your changes go straight onto the map."),
      h("p", { class: "acct-note" }, h("b", {}, "Not a point person?"), " You don’t need to sign in. Use the ", h("b", {}, "+"), " button; the map team reviews what you send."),
      h("p", { class: "acct-heads" }, HEADS_UP),
      ...(googleEnabled() ? [gbox] : []),
      emailBox(msg, () => undefined),
      msg,
      // Dec 2: Google's sign-in setup asks for a privacy policy link where people sign in.
      // Dec 4: linked as /privacy (no .html), like /about; privacy.html still works and stays the address in Google's sign-in setup.
      h("p", { class: "acct-note acct-privacy" }, h("a", { href: "./privacy", target: "_blank", rel: "noopener" }, "Privacy policy")),
    );
  }

  renderButton();
  onSessionChange(() => {
    const was = btn.classList.contains("on");
    renderButton();
    // Dec 6 (Nathan): "a little animation to confirm that I am signed in"
    if (!was && session() && !reducedMotion()) {
      btn.classList.add("acct-just");
      setTimeout(() => btn.classList.remove("acct-just"), 1200);
    }
    if (!session()) built = null; // signed out: the Sign in panel is built afresh next time
    if (isOpen()) renderPanel();
  });
  return wrap;
}

/** Email field + Send button. With a form (`form()` returns its kind and answers), the form waits for the link. */
export function emailBox(msg: HTMLElement, form: () => { kind: string; answers: Answers } | undefined, onSent?: (email: string, r: Reply) => void,
  words: { label?: string; button?: string } = {}): HTMLElement {
  // Dec 6 (Nathan): "don't give these outdated examples. no need for example email providers"
  const label = words.label ?? (googleEnabled() ? "Or get a login link by email" : "Get a login link by email");
  const input = h("input", { type: "email", class: "acct-input", placeholder: "you@example.org", autocomplete: "email", "aria-label": "Your email" }) as HTMLInputElement;
  const send = h("button", { type: "button", class: "acct-send" }, words.button ?? "Send") as HTMLButtonElement;
  const go = async () => {
    const email = input.value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) { msg.textContent = "Please enter your email address."; input.focus(); return; }
    send.disabled = true;
    msg.replaceChildren(waitBox("Sending\u2026"));
    const f = form();
    const r = await requestLoginLink(email, f?.kind, f?.answers);
    send.disabled = false;
    msg.textContent = r.ok ? r.message : r.error || "That didn't work. Please try again.";
    if (r.ok) onSent?.(email, r);
  };
  send.addEventListener("click", go);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); go(); } });
  return h("div", { class: "acct-emailbox" }, h("span", { class: "acct-label" }, label), h("div", { class: "acct-row" }, input, send));
}

// ---------------------------------------------------------------- the page a login link opens

/**
 * A login link (…/?login=token) opens the map. Nothing happens until the person presses "Log in", so email
 * scanners that open links on their own (Outlook, some Yahoo filters) can't use it up.
 */
export function handleLoginLink(): void {
  const params = new URLSearchParams(location.search);
  const token = params.get("login");
  if (token === null) return;
  params.delete("login");
  const rest = params.toString();
  history.replaceState(history.state, "", `${location.pathname}${rest ? `?${rest}` : ""}${location.hash}`);

  const text = h("p", { class: "qf-note login-text" }, "Press Log in to finish signing in. If you filled in a form, it's sent to the map at the same time.");
  const heads = h("p", { class: "acct-heads" }, HEADS_UP);
  const btn = h("button", { type: "button", class: "qf-go" }, "Log in") as HTMLButtonElement;
  const cancel = h("button", { type: "button", class: "qf-cancel" }, "Cancel");
  const dialog = h("div", { class: "qf login-dialog", role: "dialog", "aria-modal": "true", "aria-label": "Log in" },
    h("div", { class: "qf-head" }, h("h2", {}, "Log in to the map")), text, heads, h("div", { class: "qf-foot" }, cancel, btn));
  const shade = h("div", { class: "qf-shade login-shade" }, dialog);
  const close = () => shade.remove();
  const done = (message: string) => {
    text.textContent = message;
    btn.remove();
    cancel.textContent = "Close";
    cancel.focus();
  };
  cancel.addEventListener("click", close);
  shade.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Escape") close(); });
  btn.addEventListener("click", async () => {
    btn.disabled = true;
    heads.remove();
    text.replaceChildren(waitBox("Logging you in\u2026"));
    const r = await api({ action: "login", token });
    if (!r.ok) return done(r.error || "That didn't work. Please ask for a new link.");
    keep(r);
    countUse("Signed in", { how: "email" });
    if (r.result) countUse("Form sent", { how: "email link" });
    done(`You're signed in as ${r.email} on this device for 30 days.${r.result?.message ? ` ${r.result.message}` : ""}`);
  });
  document.body.appendChild(shade);
  btn.focus();
}
