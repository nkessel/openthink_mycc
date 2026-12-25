/**
 * Counts what people do on the map (Umami Cloud; see usage.config.ts and docs/DESIGN.md, Dec 15 2026).
 * Only the names of steps and plain labels are sent (which page, which kind of form, whether a search found
 * anything), never what anyone types, their name, email or any group token.
 * The Umami script itself is added to each page by the build (vite.config.ts) only when the Website ID is set.
 */
type Data = Record<string, string | number | boolean>;
declare global { interface Window { umami?: { track(name: string, data?: Data): void } } }

const waiting: [string, Data | undefined][] = [];
let timer = 0;
let tries = 0;

function flush() {
  const u = window.umami;
  if (u) {
    for (const [n, d] of waiting.splice(0)) { try { u.track(n, d); } catch { /* ignore */ } }
    window.clearInterval(timer); timer = 0;
  } else if (++tries > 30) { // the script didn't load (blocked, offline or no ID): drop what waited
    waiting.length = 0;
    window.clearInterval(timer); timer = 0;
  }
}

/** Counts one step, e.g. count("Form sent", { form: "event" }). Does nothing until Umami is set up. */
export function count(name: string, data?: Data): void {
  if (!document.querySelector("script[data-website-id]")) return;
  waiting.push([name, data]);
  flush();
  if (waiting.length && !timer) { tries = 0; timer = window.setInterval(flush, 500); }
}

/** Dec 15 (Nathan picked Track 4A): a small note on the map for two weeks once counting starts, linked to the
 * privacy policy. Shown once per visitor; "OK" hides it for good. No email goes out about it. */
const NOTE_KEY = "openthink.usageNote";
const NOTE_UNTIL = "2027-01-06";
export function showUsageNote(): void {
  if (!document.querySelector("script[data-website-id]")) return;
  if (new Date() >= new Date(`${NOTE_UNTIL}T00:00:00`)) return;
  try { if (localStorage.getItem(NOTE_KEY) === "1") return; } catch { return; }
  const note = document.createElement("div");
  note.className = "usage-note";
  note.setAttribute("role", "status");
  const text = document.createElement("p");
  text.append("We now count visits and clicks to help make the map easier to use. No cookies, no personal information. ");
  const link = document.createElement("a");
  link.href = "./privacy";
  link.textContent = "Privacy policy";
  text.append(link);
  const ok = document.createElement("button");
  ok.type = "button";
  ok.className = "usage-note-ok";
  ok.textContent = "OK";
  ok.addEventListener("click", () => {
    try { localStorage.setItem(NOTE_KEY, "1"); } catch { /* private mode: shows again next visit */ }
    note.classList.add("leaving");
    setTimeout(() => note.remove(), 250);
  });
  note.append(text, ok);
  document.body.appendChild(note);
}
