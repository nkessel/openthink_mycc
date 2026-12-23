// Unverified items (Dec 21, Nathan: "hide the non-verified items like we hide the old items-- default hidden with an
// option to show on toggle"). On maps with `verifiedOnly` (map.config.ts), events, projects and actions a group
// hasn't verified are left out by default; Map settings → "Show unverified events, projects and actions" brings them
// back. Remembered in this browser, like "Show past…". Groups still verify items on their review page.
const KEY = "openthink.showUnverified";

export function showUnverified(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

/** Save the choice and reload with the small quick card (the same one the Social justice layer uses). */
export function setShowUnverified(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
    sessionStorage.setItem("openthink.quickboot", "1");
    sessionStorage.setItem(
      "openthink.refreshline",
      on ? "Adding unverified events, projects and actions\u2026" : "Hiding unverified events, projects and actions\u2026",
    );
  } catch {
    /* ignore */
  }
  location.reload();
}
