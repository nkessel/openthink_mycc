import { defineConfig, type Plugin } from "vite";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { UMAMI_DOMAIN, UMAMI_WEBSITE_ID } from "./src/usage.config";
import { createHash } from "node:crypto";
import MAP from "./map.config";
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

/** Adds the Umami counting script (src/usage.config.ts) to each built page once its Website ID is set.
 *  Skips confirm.html, whose links carry each group's private token. The tag counts only on the live domain,
 *  and leaves out query strings (login links) and #tabs (the map counts tab changes itself, by name). */
function usage(): Plugin {
  const ok = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(UMAMI_WEBSITE_ID);
  return {
    name: "umami-usage",
    apply: "build",
    transformIndexHtml(html, ctx) {
      if (!ok || /confirm\.html$/.test(ctx.filename)) return html;
      return [{
        tag: "script",
        injectTo: "head",
        attrs: {
          defer: true,
          src: "https://cloud.umami.is/script.js",
          "data-website-id": UMAMI_WEBSITE_ID,
          "data-domains": UMAMI_DOMAIN,
          "data-exclude-search": "true",
          "data-exclude-hash": "true",
        },
      }];
    },
  };
}

export default defineConfig({
  // Relative base so the built site works on GitHub Pages (served from /<repo>/)
  base: "./",
  plugins: [versionFile(), mapConfig(), usage()],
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
