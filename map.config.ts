// The MA map's settings: title, region, land acknowledgement, data and sign-in. The template
// (turibiusrozario-tutorials/template.climateorgmap.earth) uses the same file, so settings live in one place on both.
// src/map-config.ts fills in anything left out from the state's preset (src/us-states.ts). The sheet script still has
// its own REGION at the top of apps-script/Code.gs.
import type { MapConfig } from "./src/map-config";

export default {
  // Page title, loading screen, top bar. Named at the 10/15 meeting: "MA Climate Organization Map".
  title: "MA Climate Organization Map",
  // Only where even two lines of the full title will not fit (Oct 29, Nathan: "MA Climate Map").
  shortTitle: "MA Climate Map",
  state: "MA",

  // On the loading screen and under "Land acknowledgement" in the menu (HTML; paragraphs in <p>).
  landAcknowledgement: `
<p>This platform was designed in Natick, Cambridge, and Boston, MA&mdash;on the ancestral homelands of the Massachusett, Nipmuc and Wampanoag peoples.</p>
<p>It was made with the help of Claude (AI), which was built on land taken from the Ramaytush Ohlone (San Francisco), Duwamish and Suquamish (Seattle), and Lenape (New York) peoples. It runs on data centers in the stolen homelands of the Pokagon Potawatomi in Indiana and of many other peoples.</p>
<p>We acknowledge the harm woven into all of this, seen and unseen, and commit to its repair, beginning with the return of land to Indigenous peoples.</p>
<p>This platform is dedicated to the first peoples of these lands, to all those most harmed by colonial and extractive culture, to all of our ancestors, all of our future ancestors, and to the welfare and benefit of all life on Earth.</p>
<p class="land-links"><strong>Whose land are you on?</strong> <a href="https://native-land.ca" target="_blank" rel="noopener noreferrer">Native Land Digital</a><br>
  <strong>Give back:</strong> <a href="https://www.realrentduwamish.org" target="_blank" rel="noopener noreferrer">Real Rent Duwamish</a>,
  <a href="https://www.ramaytush.org/donate.html" target="_blank" rel="noopener noreferrer">Association of Ramaytush Ohlone</a>,
  <a href="https://thelenapecenter.com" target="_blank" rel="noopener noreferrer">Lenape Center</a><br>
  <strong>Learn more:</strong> <a href="https://www.pokagonband-nsn.gov" target="_blank" rel="noopener noreferrer">Pokagon Band of Potawatomi</a>
</p>
`,

  // Dec 22 (Nathan picked Ack 2C): the short version on the loading screen; the full text above opens from it.
  landShort: `This platform was designed on the ancestral homelands of the Massachusett, Nipmuc and Wampanoag peoples, and is dedicated to the welfare and benefit of all life on Earth.`,

  // The sheet's Apps Script web app (apps-script/SETUP.md, step 4). The site falls back to public/data.json.
  dataUrl: "https://script.google.com/macros/s/AKfycbwj2109KXf2Ndv-0ZCHp0a6MH3aVSejxkqofBOfOFHRSvMi61DXjkeIe25OlsHNbs5S/exec",

  // "Sign in with Google": OAuth client ID (public, not a secret; same value as the script property GOOGLE_CLIENT_ID).
  googleClientId: "838855407809-pk1fssg60u3bjgsi3m5el1ojojmm01ai.apps.googleusercontent.com",

  // Where the geographic map opens (a little tighter than the state preset) and the bundled geography (public/geo/ma-*).
  bounds: [
    [41.45, -73.55],
    [42.95, -69.85],
  ],
  geo: ["ma"],
  // Boston: where a group with no address yet (statewide, national, or unknown) is placed.
  fallback: { lat: 42.3601, lng: -71.0589, town: "Boston" },
  // The researched Vermont, Oregon and USA maps (?map=vt / or / us).
  extraMaps: true,
  // Dec 20 (Nathan): hide unverified items from the public map but keep them on groups' review pages, so groups can
  // still approve them there (an approved item is marked verified and shows on the map by itself).
  verifiedOnly: true,
} satisfies MapConfig;
