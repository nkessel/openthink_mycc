import { defineConfig, type Plugin } from "vite";
import { execSync } from "node:child_process";
import { resolve } from "node:path";
import { UMAMI_DOMAIN, UMAMI_WEBSITE_ID } from "./src/usage.config";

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
  plugins: [versionFile(), usage()],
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
