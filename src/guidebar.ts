// Dec 6 (Nathan picked Make 1C): the Make your own map guide (make-your-own.html) gets the site's top bar, like the
// About page, and the map's dark colors. Also runs the guide's reading options (Large print, More spacing).
import "./styles.css";
import { createTopbar, type TopTab } from "./topbar";

const host = document.getElementById("site-top");
if (host) {
  createTopbar(host, {
    onTabChange: (tab: TopTab) => { location.href = tab === "map" ? "./" : `./#${tab}`; },
    onHome: () => { location.href = "./"; },
  }, "page");
}

const page = document.getElementById("gpage");
function readingOption(id: string, cls: string, key: string): void {
  const b = document.getElementById(id);
  if (!b || !page) return;
  let on = false;
  try { on = localStorage.getItem(key) === "1"; } catch { /* private mode */ }
  const set = (v: boolean) => {
    on = v;
    b.setAttribute("aria-pressed", String(v));
    page.classList.toggle(cls, v);
    try { localStorage.setItem(key, v ? "1" : "0"); } catch { /* private mode */ }
  };
  set(on);
  b.addEventListener("click", () => set(!on));
}
readingOption("t-large", "large", "guide.large");
readingOption("t-space", "spacious", "guide.space");
