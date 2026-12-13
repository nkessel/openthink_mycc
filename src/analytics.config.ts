// Visitor statistics with Google Analytics 4 (added to every page at build time by vite.config.ts).
//
// GA_MEASUREMENT_ID: the Measurement ID of the map's GA4 web data stream (Google Analytics → Admin → Data streams
// → the ma.climateorgmap.earth stream, "G-" followed by letters and digits). It is public, not a secret.
// While it's empty, no page loads Google Analytics. Pasting the ID here and merging is the whole switch.
//
// What's sent, and what isn't (keep privacy.html in step):
// - Only on the live site (ANALYTICS_HOSTS), never on localhost or a copy of the map on another domain.
// - Never on confirm.html: its links carry each group's private token.
// - Page addresses go to Google without their query string, except the harmless keys in ANALYTICS_KEEP_PARAMS,
//   so login links (?login=…) and other tokens never reach Google.
// - Google's advertising features (Google signals, ad personalization) are turned off.
export const GA_MEASUREMENT_ID = "";

export const ANALYTICS_HOSTS = ["ma.climateorgmap.earth"];
export const ANALYTICS_KEEP_PARAMS = ["map", "group", "topics"];
/** Pages that never load analytics (their file names). */
export const ANALYTICS_SKIP_PAGES = ["confirm.html"];
