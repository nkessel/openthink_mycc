import { defineConfig, type Plugin } from "vite";
import { execSync } from "node:child_process";
import { resolve, basename } from "node:path";
import { GA_MEASUREMENT_ID, ANALYTICS_HOSTS, ANALYTICS_KEEP_PARAMS, ANALYTICS_SKIP_PAGES } from "./src/analytics.config";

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
  plugins: [versionFile(), analytics()],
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
