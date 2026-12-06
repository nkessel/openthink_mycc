// Dec 6 (Nathan): "let's also make the about page have the same header as the rest of the site."
// The About page (about.html) is its own page, so it builds the map's top bar here: the pages open the map at that
// page (./#events…), the title goes back to the map, and About shows as the current page.
import "./styles.css";
import { createTopbar, type TopTab } from "./topbar";

const host = document.getElementById("site-top");
if (host) {
  createTopbar(host, {
    onTabChange: (tab: TopTab) => { location.href = tab === "map" ? "./" : `./#${tab}`; },
    onHome: () => { location.href = "./"; },
  }, "about");
}
