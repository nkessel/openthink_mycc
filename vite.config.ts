import { defineConfig, type Plugin } from "vite";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve, basename } from "node:path";
import { createHash } from "node:crypto";
import MAP from "./map.config";
import { GA_MEASUREMENT_ID, ANALYTICS_HOSTS, ANALYTICS_KEEP_PARAMS, ANALYTICS_SKIP_PAGES } from "./src/analytics.config";
import { resolveRegion } from "./src/map-config";

const REGION = resolveRegion(MAP);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Each build writes dist/version.json: the release tag (e.g. v1.2.0, or the commit when there is no tag yet),
 *  the commit and when it was built, so anyone can tell which version is live (<site>/version.json). */
function versionFile(): Plugin {
  const git = (cmd: string) => {
    try {
      return execSync(`git ${cmd}`, { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    } catch {
      return "";
    }
  };
  return {
    name: "version-json",
    apply: "build",
    generateBundle() {
      const commit = process.env.GITHUB_SHA || git("rev-parse HEAD");
      const tag = (process.env.GITHUB_REF_TYPE === "tag" && process.env.GITHUB_REF_NAME) || git("describe --tags --always");
      this.emitFile({
        type: "asset",
        fileName: "version.json",
        source: JSON.stringify({ version: tag || commit.slice(0, 7) || "dev", commit, built_at: new Date().toISOString() }, null, 2) + "\n",
      });
    },
  };
}

/**
 * map.config.ts → the page: the title and land acknowledgement go into index.html, and each build writes
 *  - region.json: the region settings the sheet script reads (apps-script/Code.gs → "Connect to the map"), and the
 *    repo it was built from (for setup.html's edit links);
 *  - apps-script.txt: Code.gs + Confirm.gs + SignIn.gs as one file, to paste into the sheet's Apps Script (always the version
 *    that matches this build).
 */
function mapConfig(): Plugin {
  return {
    name: "map-config",
    transformIndexHtml(html) {
      // Every page (index, about, privacy, confirm, make-your-own) gets the map's own name, region and links.
      const contact = REGION.contactEmail
        ? `<a href="mailto:${esc(REGION.contactEmail)}">${esc(REGION.contactEmail)}</a>`
        : `<a href="./about#contact">the contact form on our About page</a>`;
      return html
        .replace(/%MAP_TITLE%/g, esc(REGION.title))
        .replace(/%REGION_NAME%/g, esc(REGION.stateName || "the region"))
        .replace(/%DATA_URL%/g, esc(REGION.dataUrl))
        .replace(/%CONTACT_HTML%/g, contact)
        .replace("%LAND_ACKNOWLEDGEMENT%", REGION.landHtml);
    },
    generateBundle() {
      const repo = process.env.GITHUB_REPOSITORY || "";
      const branch = process.env.GITHUB_REF_TYPE === "branch" ? process.env.GITHUB_REF_NAME || "" : "";
      const region = {
        title: REGION.title,
        short: REGION.short,
        stateName: REGION.stateName,
        stateCode: REGION.stateCode,
        timeZone: REGION.timeZone,
        bounds: REGION.checkBounds,
        center: { lat: REGION.fallback.lat, lng: REGION.fallback.lng },
        town: REGION.fallback.town,
        exampleTowns: REGION.exampleTowns,
        exampleOrgs: REGION.exampleOrgs,
        googleClientId: REGION.googleClientId,
        dataUrl: REGION.dataUrl,
        hasLandAcknowledgement: !!REGION.landHtml && !/\[write your land acknowledgement/i.test(REGION.landHtml),
        repo,
        branch,
      };
      const script = ["apps-script/Code.gs", "apps-script/Confirm.gs", "apps-script/SignIn.gs"]
        .map((f) => `// ===== ${f} =====\n` + readFileSync(f, "utf8"))
        .join("\n\n");
      const scriptHash = createHash("sha256").update(script).digest("hex").slice(0, 12);
      this.emitFile({ type: "asset", fileName: "region.json", source: JSON.stringify({ ...region, scriptHash }, null, 2) + "\n" });
      this.emitFile({ type: "asset", fileName: "apps-script.txt", source: script.replace("var SCRIPT_HASH = 'dev';", `var SCRIPT_HASH = '${scriptHash}';`) });
    },
  };
}

/** Adds Google Analytics to each built page once GA_MEASUREMENT_ID is set (see src/analytics.config.ts).
 *  The tag loads only on the live site and sends page addresses without private query values. */
function analytics(): Plugin {
  const id = GA_MEASUREMENT_ID.trim();
  return {
    name: "google-analytics",
    apply: "build",
    transformIndexHtml(html, ctx) {
      if (!/^G-[A-Z0-9]+$/.test(id)) return html;
      if (ANALYTICS_SKIP_PAGES.includes(basename(ctx.filename))) return html;
      const code = `(function(){var h=${JSON.stringify(ANALYTICS_HOSTS)};if(h.indexOf(location.hostname)<0)return;` +
        `var keep=${JSON.stringify(ANALYTICS_KEEP_PARAMS)},q=new URLSearchParams(location.search),o=new URLSearchParams();` +
        `keep.forEach(function(k){var v=q.get(k);if(v!==null)o.set(k,v)});var s=o.toString();` +
        `window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag("js",new Date());` +
        `gtag("config",${JSON.stringify(id)},{page_location:location.origin+location.pathname+(s?"?"+s:""),` +
        `allow_google_signals:false,allow_ad_personalization_signals:false});` +
        `var t=document.createElement("script");t.async=true;t.src="https://www.googletagmanager.com/gtag/js?id="+${JSON.stringify(id)};` +
        `document.head.appendChild(t)})();`;
      return [{ tag: "script", children: code, injectTo: "head-prepend" }];
    },
  };
}

export default defineConfig({
  // Relative base so the built site works on GitHub Pages (served from /<repo>/)
  base: "./",
  plugins: [versionFile(), mapConfig(), analytics()],
  build: {
    rollupOptions: {
      input: { main: resolve(__dirname, "index.html"), confirm: resolve(__dirname, "confirm.html"), about: resolve(__dirname, "about.html"), privacy: resolve(__dirname, "privacy.html"), make: resolve(__dirname, "make-your-own.html") },
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
});
