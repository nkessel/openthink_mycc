// Builds a copy of today's map from src/ for a mockup, with no install step:
// each src/*.ts file is turned into plain JS with TypeScript, imports get .js endings,
// JSON imports become small JS modules, CSS imports become <link> tags, and d3 and Leaflet
// load from cdn.jsdelivr.net (the only kind of outside script an artifact page may load).
// Usage (from the repo root): node mockups/tutorial/build-map.mjs <out folder>
// Needs the typescript package: from the repo's node_modules (after npm ci), or set TS_PATH
// to another copy, e.g. TS_PATH=/opt/node-tools/node_modules/typescript.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const out = path.resolve(process.argv[2] || "/tmp/tutorial-map");
const require = createRequire(import.meta.url);
let ts;
try { ts = require(process.env.TS_PATH || path.join(repo, "node_modules/typescript")); }
catch { ts = require("typescript"); }
const pkg = JSON.parse(fs.readFileSync(path.join(repo, "package.json"), "utf8"));
const ver = (n) => (pkg.dependencies[n] || "").replace(/^[^0-9]*/, "");
const D3 = `https://cdn.jsdelivr.net/npm/d3@${ver("d3")}/+esm`;
const LEAFLET = `https://cdn.jsdelivr.net/npm/leaflet@${ver("leaflet")}/+esm`;
const LEAFLET_CSS = `https://cdn.jsdelivr.net/npm/leaflet@${ver("leaflet")}/dist/leaflet.css`;

const srcDir = path.join(repo, "src");
fs.mkdirSync(path.join(out, "src"), { recursive: true });
const rootFiles = new Set(); // repo-root .ts files that src/ imports
const cssOf = {}, depsOf = {}; // per module: its CSS, and the modules it imports
let cur = "";
function fixSpec(spec) {
  if (spec === "leaflet/dist/leaflet.css") { cssOf[cur].push(LEAFLET_CSS); return null; }
  if (!spec.startsWith(".")) return spec; // d3, leaflet: the import map
  // a settings file at the repo root, such as "../map.config" (since Dec 2026): built next to src/ below
  if (spec.startsWith("../") && fs.existsSync(path.join(repo, spec.slice(3) + ".ts"))) { rootFiles.add(spec.slice(3)); return spec + ".js"; }
  if (spec.endsWith(".css")) { cssOf[cur].push("./src/" + spec.slice(2)); return null; }
  if (fs.existsSync(path.join(srcDir, spec + ".ts"))) depsOf[cur].push(spec.slice(2));
  if (spec.endsWith(".json")) return spec + ".js";
  if (fs.existsSync(path.join(srcDir, spec + ".ts"))) return spec + ".js";
  return spec;
}
for (const f of fs.readdirSync(srcDir)) {
  const full = path.join(srcDir, f);
  if (f.endsWith(".ts") && !f.endsWith(".d.ts")) {
    cur = f.replace(/\.ts$/, ""); cssOf[cur] = []; depsOf[cur] = [];
    let js = ts.transpileModule(fs.readFileSync(full, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020, verbatimModuleSyntax: false },
      fileName: f,
    }).outputText;
    js = js.replace(/import\.meta\.env\.BASE_URL/g, '"./"');
    // static imports: import x from "./a"; import "./a.css"; export … from "./a"
    js = js.replace(/^(\s*(?:import|export)\b[^;]*?\bfrom\s*|\s*import\s*)(["'])([^"']+)\2;?/gm, (m, head, q, spec) => {
      const s = fixSpec(spec);
      return s === null ? "" : `${head}${q}${s}${q};`;
    });
    js = js.replace(/\bimport\((["'])(\.[^"']+)\1\)/g, (m, q, spec) => `import(${q}${fixSpec(spec)}${q})`);
    fs.writeFileSync(path.join(out, "src", f.replace(/\.ts$/, ".js")), js);
  } else if (f.endsWith(".json")) {
    fs.writeFileSync(path.join(out, "src", f + ".js"), "export default " + fs.readFileSync(full, "utf8") + ";\n");
  } else if (f.endsWith(".css")) {
    fs.copyFileSync(full, path.join(out, "src", f));
  }
}
for (const f of rootFiles) {
  const js = ts.transpileModule(fs.readFileSync(path.join(repo, f + ".ts"), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020, verbatimModuleSyntax: false }, fileName: f + ".ts",
  }).outputText;
  fs.writeFileSync(path.join(out, f + ".js"), js);
}
// only the CSS of modules the map page reaches from main.ts (confirm.css belongs to the review page)
const css = new Set(), seen = new Set();
(function walk(m) { if (seen.has(m)) return; seen.add(m); cssOf[m].forEach((c) => css.add(c)); depsOf[m].forEach(walk); })("main");
// the page: the repo's index.html with the import map, the CSS and main.js
let html = fs.readFileSync(path.join(repo, "index.html"), "utf8");
const links = [...css].map((h) => `<link rel="stylesheet" href="${h}">`).join("\n    ");
// Leaflet's ES build has no default export, and the map's code says `import L from "leaflet"` (Vite allows that),
// so "leaflet" points at a small module that gives it one.
fs.writeFileSync(path.join(out, "src", "leaflet-shim.js"), `import * as L from "${LEAFLET}";\nexport default (L.default || L);\nexport * from "${LEAFLET}";\n`);
const map = `<script type="importmap">${JSON.stringify({ imports: { d3: D3, leaflet: "./src/leaflet-shim.js" } })}</script>`;
html = html.replace(/<script type="module" src="\/src\/main\.ts"><\/script>/, `<script type="module" src="./src/main.js"></script>`);
html = html.replace("</head>", `    ${map}\n    ${links}\n  </head>`);
// placeholders Vite fills from map.config.ts (vite.config.ts): the title and the land acknowledgement
if (fs.existsSync(path.join(out, "map.config.js"))) {
  const cfg = (await import(path.join(out, "map.config.js"))).default;
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  html = html.replace(/%MAP_TITLE%/g, esc(cfg.title || "")).replace("%LAND_ACKNOWLEDGEMENT%", cfg.landAcknowledgement || "");
}
fs.writeFileSync(path.join(out, "index.html"), html);
// the data the map fetches
for (const f of ["data.json", "thoughts.json", "topics.json", "topics-wiki.json", "topics-wiki-catalog.json"]) fs.copyFileSync(path.join(repo, "public", f), path.join(out, f));
for (const d of ["geo", "maps", "money", "sectors"]) fs.cpSync(path.join(repo, "public", d), path.join(out, d), { recursive: true });
fs.writeFileSync(path.join(out, "version.json"), JSON.stringify({ version: "mockup", built_at: new Date().toISOString() }) + "\n");
console.log(`Built the map in ${out}; CSS: ${[...css].join(", ")}`);
