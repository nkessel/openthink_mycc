/**
 * Dec 6: crash notes for the iPhone group-tap crash, which can't be reproduced off an iPhone.
 * Off unless the page is opened once with ?debug=1 (?debug=0 turns it off). While on, it keeps the last steps the
 * map took in this browser's storage, so if the page crashes and reloads, a small box shows what it was doing.
 * Nothing is sent anywhere.
 */
const FLAG = "mapDebug";
const LOG = "mapDebugLog";
let on = false;
let buf: string[] = [];

function save() {
  try { localStorage.setItem(LOG, JSON.stringify(buf.slice(-80))); } catch { /* storage full or blocked */ }
}

export function note(ev: string, data?: Record<string, unknown>) {
  if (!on) return;
  const t = (performance.now() / 1000).toFixed(1);
  const els = document.getElementsByTagName("*").length;
  const imgs = document.getElementsByTagName("image").length;
  buf.push(`${t}s ${ev}${data ? " " + JSON.stringify(data) : ""} els=${els} imgs=${imgs}`);
  if (buf.length > 120) buf = buf.slice(-80);
  save();
}

export function initCrashNotes() {
  const q = new URLSearchParams(location.search).get("debug");
  try {
    if (q === "1") localStorage.setItem(FLAG, "1");
    if (q === "0") { localStorage.removeItem(FLAG); localStorage.removeItem(LOG); }
    on = localStorage.getItem(FLAG) === "1";
  } catch { on = false; }
  if (!on) return;
  let prev: string[] = [];
  try { prev = JSON.parse(localStorage.getItem(LOG) || "[]"); } catch { prev = []; }
  const ended = prev.length && /page closed/.test(prev[prev.length - 1]);
  buf = [];
  note("page opened", { w: innerWidth, h: innerHeight, dpr: devicePixelRatio, ua: navigator.userAgent.slice(0, 90) });
  addEventListener("pagehide", () => note("page closed"));
  setInterval(() => note("tick"), 1000);
  const show = () => {
    const box = document.createElement("div");
    box.className = "crash-notes";
    const head = document.createElement("div");
    head.textContent = prev.length && !ended ? "The last visit stopped suddenly. Its last steps:" : "Crash notes are on. Nothing is sent anywhere.";
    const pre = document.createElement("pre");
    pre.textContent = prev.filter((l) => !/ tick /.test(l) || prev.indexOf(l) > prev.length - 6).slice(-25).join("\n");
    const x = document.createElement("button");
    x.type = "button";
    x.textContent = "Hide";
    x.addEventListener("click", () => box.remove());
    box.append(head, pre, x);
    document.body.appendChild(box);
  };
  if (document.body) show(); else addEventListener("DOMContentLoaded", show);
}
