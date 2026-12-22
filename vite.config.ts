import { defineConfig, type Plugin } from "vite";
import { execSync } from "node:child_process";
import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import MAP from "./map.config";
import { resolveRegion } from "./src/map-config";

const REGION = resolveRegion(MAP);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The land acknowledgement's own address, <site>/acknowledgement (Dec 22, Nathan: "Ack 4B with its own address").
 *  GitHub Pages serves acknowledgement.html there; it is the map page itself, which opens on the acknowledgement while
 *  the map loads underneath (index.html's land-page script). */
function ackPage(): Plugin {
  let out = "dist";
  return {
    name: "ack-page",
    apply: "build",
    configResolved(c) {
      out = resolve(c.root, c.build.outDir);
    },
    closeBundle() {
      const page = resolve(out, "index.html");
      if (existsSync(page)) copyFileSync(page, resolve(out, "acknowledgement.html"));
    },
  };
}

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
        .replace("%LAND_ACKNOWLEDGEMENT%", REGION.landHtml)
        // Loading screen: the short version with a button to the full page, or the full text when there is no short one.
        .replace(
          "%LAND_BOOT%",
          REGION.landShortHtml
            ? `${REGION.landShortHtml}\n<p><button type="button" class="land-more" data-open-land>Read the full acknowledgement and dedication &rarr;</button></p>`
            : REGION.landHtml,
        );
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

export default defineConfig({
  // Relative base so the built site works on GitHub Pages (served from /<repo>/)
  base: "./",
  plugins: [versionFile(), mapConfig(), ackPage()],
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
