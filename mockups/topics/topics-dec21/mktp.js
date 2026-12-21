/* Mockup only (Dec 21): a simpler Topics page, and the review panel that switches its options. Not part of the map.
   The map under it is built from today's code by make.sh. Today's Topics page (Streams, Command room) is still there:
   it's Topics 1A, and "More views" in the new page opens it. Data: public/topics.json (topics named by groups) and
   public/topics-wiki.json (Wikipedia topics), with the groups' own tags added the same way the live page does. */
import { SOLUTION_ICONS } from "./src/topicIcons.js";
import { withLiveTags } from "./src/topiclive.js";
import { TOPIC_LISTS } from "./src/topiclist.js";
import { smallLogo } from "./src/weblogos.js";

const START_HASH = window.__mkStartHash || location.hash;
const SAVE = "mk-topics-dec21";
const PICKS = { t1: "B", t2: "B", t3: "B", t4: "B", t5: "B" };
const CODE = { t1: "Topics 1", t2: "Topics 2", t3: "Topics 3", t4: "Topics 4", t5: "Topics 5" };
// Topics 3: the two lists' names. 3A is today's names.
const NAMES = {
  A: { wiki: "Wikipedia topics", groups: "Topics named by groups" },
  B: { wiki: "Standard topics", groups: "Groups' own words" },
  C: { wiki: "Shared topics", groups: "Local topics" },
  D: { wiki: "Big-picture topics", groups: "On-the-ground topics" },
};
// Topics 2B: the one plain line under the switch
const LINE = {
  wiki: "13 well-known topics with names from Wikipedia, the same on every map, so work can be compared.",
  groups: "Topics taken from how the groups describe their own events, projects and missions.",
};
let saved = {};
try { saved = JSON.parse(localStorage.getItem(SAVE) || "{}") || {}; } catch { saved = {}; }
const st = Object.assign({}, PICKS, saved.st || {});
function keep(part, val) { saved[part] = val; try { localStorage.setItem(SAVE, JSON.stringify(saved)); } catch {} }

const $ = (s, r = document) => r.querySelector(s);
const phone = () => matchMedia("(max-width: 720px)").matches;
function el(tag, attrs, kids) {
  const e = document.createElement(tag);
  for (const k in attrs || {}) {
    if (k === "text") e.textContent = attrs[k];
    else if (k === "html") e.innerHTML = attrs[k];
    else if (attrs[k] != null) e.setAttribute(k, attrs[k]);
  }
  for (const c of kids || []) if (c != null && c !== false) e.append(typeof c === "string" ? document.createTextNode(c) : c);
  return e;
}
function icon(parent, color) {
  const paths = SOLUTION_ICONS[parent] || SOLUTION_ICONS.broad;
  const svg = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths.map((d) => `<path d="${d}"/>`).join("")}</svg>`;
  return el("span", { class: "mktp-icon", style: `--c:${color}`, html: svg });
}
function hue(i, n) { // the same colours as today's Topics page: one per main topic, around the wheel from blue
  const h = ((i * 360) / n + 200) % 360;
  return `hsl(${h.toFixed(0)} 55% 60%)`;
}

/* ---------- data: both topic lists, counted by group ---------- */
const lists = {}; // id -> { topics: [{id,label,parent,color,groups:[{id,name}],subs:[{id,label,groups}]}] }
async function load(which) {
  if (lists[which]) return lists[which];
  const cb = window.__mkTopicsCb;
  const info = TOPIC_LISTS.find((l) => l.id === which);
  let f = await (await fetch("./" + info.file)).json();
  if (cb && cb.data) f = await withLiveTags(f, cb.data(), ["ma"], which === "wiki");
  const recs = f.records.filter((r) => r.map === "ma");
  const groupsOf = new Map(); // sub-topic id -> Map(host -> name)
  for (const r of recs) for (const t of r.topics) {
    if (!groupsOf.has(t)) groupsOf.set(t, new Map());
    groupsOf.get(t).set(r.host, r.host_name);
  }
  const present = f.parents.filter((p) => p.children.some((c) => groupsOf.has(c.id)));
  const topics = present.map((p, i) => {
    const all = new Map();
    const subs = p.children.map((c) => {
      const g = groupsOf.get(c.id) || new Map();
      for (const [id, name] of g) all.set(id, name);
      return { id: c.id, label: c.label.replace(/ \(general\)$/, ""), groups: [...g].map(([id, name]) => ({ id, name })) };
    }).filter((s) => s.groups.length).sort((a, b) => b.groups.length - a.groups.length);
    return {
      id: p.id, label: p.label, parent: which === "groups" ? p.id : "broad", color: hue(i, present.length),
      groups: [...all].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name)), subs,
    };
  });
  // most groups first; "no specific topic" last
  topics.sort((a, b) => (a.id === "broad") - (b.id === "broad") || b.groups.length - a.groups.length);
  lists[which] = { topics };
  return lists[which];
}

/* ---------- the new Topics page ---------- */
let view, family, body, toolbarLine, switchBox, searchIn, sheet, shade, moreMenu, moreBar;
let q = "";
const name = (which) => NAMES[st.t3][which];
const other = (which) => (which === "wiki" ? "groups" : "wiki");

function logoBadge(g) {
  const cb = window.__mkTopicsCb;
  // the mockup carries the map's 64px logo copies only; any other logo shows the group's initials, as on the map
  const raw = cb && cb.logoOf ? smallLogo(cb.logoOf(g.id)) : null;
  const url = raw && raw.startsWith("data:") ? raw : null;
  return url
    ? el("span", { class: "coalition-badge logo mktp-logo", title: g.name }, [el("img", { src: url, alt: "" })])
    : el("span", { class: "coalition-badge mktp-logo mktp-initials", title: g.name, text: g.name.replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() });
}
function openGroup(id) {
  const cb = window.__mkTopicsCb;
  closeSheet();
  if (cb && cb.hasGroup && cb.hasGroup(id)) cb.onGroupClick(id);
}
function groupRow(g) {
  const b = el("button", { type: "button", class: "mktp-group" }, [logoBadge(g), el("span", { text: g.name })]);
  b.addEventListener("click", (e) => { e.stopPropagation(); openGroup(g.id); });
  return b;
}
function matches(t) {
  if (!q) return true;
  const s = q.toLowerCase();
  return t.label.toLowerCase().includes(s) || t.subs.some((x) => x.label.toLowerCase().includes(s)) || t.groups.some((g) => g.name.toLowerCase().includes(s));
}

// what a topic shows when opened: its sub-topics (tap one to narrow the groups) and its groups
function detail(t) {
  let sub = null;
  const groupsBox = el("div", { class: "mktp-groups" });
  const countLine = el("p", { class: "mktp-count" });
  const chips = el("div", { class: "mktp-subs" });
  function draw() {
    const gs = sub ? sub.groups.slice().sort((a, b) => a.name.localeCompare(b.name)) : t.groups;
    countLine.textContent = sub ? `${gs.length} ${gs.length === 1 ? "group works" : "groups work"} on ${sub.label}` : `${gs.length} groups work on this`;
    groupsBox.replaceChildren(...gs.map(groupRow));
    for (const c of chips.children) c.classList.toggle("active", c.dataset.id === (sub ? sub.id : ""));
  }
  const allChip = el("button", { type: "button", class: "chip", "data-id": "", text: "All" });
  allChip.addEventListener("click", (e) => { e.stopPropagation(); sub = null; draw(); });
  chips.append(allChip);
  for (const s of t.subs) {
    const c = el("button", { type: "button", class: "chip", "data-id": s.id }, [s.label + " ", el("span", { class: "mktp-n", text: String(s.groups.length) })]);
    c.addEventListener("click", (e) => { e.stopPropagation(); sub = sub === s ? null : s; draw(); });
    chips.append(c);
  }
  draw();
  return el("div", { class: "mktp-detail" }, [el("h4", { class: "mktp-h", text: "Within this topic" }), chips, countLine, groupsBox]);
}

function card(t) {
  const shown = t.subs.slice(0, 3).map((s) => s.label);
  const more = t.subs.length - shown.length;
  const logos = el("div", { class: "mktp-logos" }, t.groups.slice(0, 7).map(logoBadge));
  if (t.groups.length > 7) logos.append(el("span", { class: "pill", text: `+${t.groups.length - 7}` }));
  const c = el("div", { class: "list-card mktp-card", role: "button", tabindex: "0", "aria-expanded": "false" }, [
    el("div", { class: "head" }, [icon(t.parent, t.color), el("div", { class: "coalition-name", text: `${t.groups.length} groups` })]),
    el("div", { class: "name", text: t.label }),
    shown.length ? el("div", { class: "desc", text: shown.join(", ") + (more > 0 ? `, and ${more} more` : "") }) : null,
    logos,
  ]);
  const open = () => (st.t5 === "A" ? toggleInPlace(c, t) : openSheet(t));
  c.addEventListener("click", open);
  c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  return c;
}
function tile(t, max) {
  const big = t.groups.length >= max * 0.7 ? "xl" : t.groups.length >= max * 0.4 ? "l" : "";
  const c = el("div", { class: `mktp-tile ${big}`, role: "button", tabindex: "0", style: `--c:${t.color}` }, [
    icon(t.parent, t.color),
    el("div", { class: "mktp-tile-name", text: t.label }),
    el("div", { class: "mktp-tile-n", text: `${t.groups.length} groups` }),
  ]);
  const open = () => (st.t5 === "A" ? toggleInPlace(c, t) : openSheet(t));
  c.addEventListener("click", open);
  c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  return c;
}
// Topics 5A: the card opens where it is, across the whole row
function toggleInPlace(c, t) {
  const was = c.classList.contains("mktp-open");
  for (const o of body.querySelectorAll(".mktp-open")) { o.classList.remove("mktp-open"); o.setAttribute("aria-expanded", "false"); o.querySelector(".mktp-detail")?.remove(); }
  if (was) return;
  c.classList.add("mktp-open");
  c.setAttribute("aria-expanded", "true");
  const d = detail(t);
  c.append(d);
  d.animate([{ opacity: 0, transform: "translateY(-4px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(.2,.9,.3,1)" });
  setTimeout(() => c.scrollIntoView({ block: "nearest", behavior: "smooth" }), 30);
}
// Topics 5B: a panel from the right (a sheet from the bottom on phones), like a group's details
function openSheet(t) {
  sheet.querySelector(".mktp-sheet-title").replaceChildren(icon(t.parent, t.color), el("span", { text: t.label }));
  sheet.querySelector(".mktp-sheet-body").replaceChildren(detail(t));
  shade.hidden = false;
  requestAnimationFrame(() => { shade.classList.add("open"); sheet.classList.add("open"); });
  sheet.querySelector(".mktp-sheet-x").focus({ preventScroll: true });
}
function closeSheet() {
  if (!sheet || !sheet.classList.contains("open")) return;
  sheet.classList.remove("open");
  shade.classList.remove("open");
  setTimeout(() => { if (!sheet.classList.contains("open")) shade.hidden = true; }, 320);
}

function drawSwitch() {
  switchBox.replaceChildren();
  toolbarLine.replaceChildren();
  toolbarLine.hidden = true;
  if (st.t2 === "C") return; // one list only; the other is a link under the cards
  const seg = el("div", { class: "filters mktp-seg", role: "group", "aria-label": "Topic list" });
  for (const w of ["groups", "wiki"].sort((a, b) => (a === firstFamily() ? -1 : b === firstFamily() ? 1 : 0))) {
    const b = el("button", { type: "button", class: `chip ${w === family ? "active" : ""}`, "aria-pressed": String(w === family), text: name(w) });
    b.addEventListener("click", () => setFamily(w));
    seg.append(b);
    if (st.t2 === "A") { // today's ⓘ bubbles
      const info = TOPIC_LISTS.find((l) => l.id === w);
      const tip = el("span", { class: "mktp-tip", role: "tooltip" }, [el("strong", { text: name(w) }), ...info.about.map((p) => el("p", { text: p }))]);
      const i = el("button", { type: "button", class: "topics-info", "aria-label": `What is "${name(w)}"?` , text: "i" });
      const wrap = el("span", { class: "mktp-tipwrap" }, [i, tip]);
      i.addEventListener("click", (e) => { e.stopPropagation(); wrap.classList.toggle("open"); });
      i.addEventListener("blur", () => wrap.classList.remove("open"));
      seg.append(wrap);
    }
  }
  switchBox.append(seg);
  if (st.t2 === "B") { toolbarLine.hidden = false; toolbarLine.textContent = LINE[family]; }
}
async function draw() {
  drawSwitch();
  const data = await load(family);
  const ts = data.topics.filter(matches);
  body.className = `list-body mktp-body ${st.t1 === "C" ? "mktp-tiles" : ""}`;
  if (!ts.length) { body.replaceChildren(el("div", { class: "list-empty", text: "No topics match." })); return; }
  const max = Math.max(...ts.map((t) => t.groups.length));
  body.replaceChildren(...ts.map((t) => (st.t1 === "C" ? tile(t, max) : card(t))));
  if (st.t2 === "C") {
    const a = el("button", { type: "button", class: "mktp-otherlink", text: `See the same groups sorted by ${name(other(family))} →` });
    a.addEventListener("click", () => setFamily(other(family)));
    body.append(el("div", { class: "mktp-other" }, [a]));
  }
}
function firstFamily() { return st.t4 === "A" ? "wiki" : "groups"; }
function setFamily(w) { if (w === family) return; family = w; closeSheet(); draw(); body.scrollTop = 0; }

function buildView(host) {
  view = el("div", { class: "mktp-wrap" });
  const toolbar = el("div", { class: "list-toolbar mktp-toolbar" });
  toolbar.append(el("h2", { text: "Topics" }));
  searchIn = el("input", { class: "search", type: "search", placeholder: "Search topics or groups…", "aria-label": "Search topics or groups" });
  searchIn.addEventListener("input", () => { q = searchIn.value.trim(); draw(); });
  switchBox = el("div", { class: "mktp-switch" });
  // More views: today's two pictures, tucked away
  const moreBtn = el("button", { type: "button", class: "chip mktp-more", "aria-haspopup": "true", "aria-expanded": "false", text: "More views ▾" });
  moreMenu = el("div", { class: "mktp-menu", hidden: "" });
  for (const [v, label, hint] of [["streams", "Streams", "Groups flowing into topics"], ["battle", "Command room", "Problems and solutions, side by side"]]) {
    const b = el("button", { type: "button", class: "mktp-menu-item" }, [el("span", { text: label }), el("small", { text: hint })]);
    b.addEventListener("click", () => { moreMenu.hidden = true; showOld(v); });
    moreMenu.append(b);
  }
  moreBtn.addEventListener("click", (e) => { e.stopPropagation(); moreMenu.hidden = !moreMenu.hidden; moreBtn.setAttribute("aria-expanded", String(!moreMenu.hidden)); });
  document.addEventListener("click", () => { moreMenu.hidden = true; moreBtn.setAttribute("aria-expanded", "false"); });
  toolbar.append(searchIn, switchBox, el("span", { class: "mktp-morewrap" }, [moreBtn, moreMenu]));
  toolbarLine = el("p", { class: "mktp-line", hidden: "" });
  body = el("div", { class: "list-body mktp-body" });
  view.append(toolbar, toolbarLine, body);
  // the panel for Topics 5B
  shade = el("div", { class: "mktp-shade", hidden: "" });
  shade.addEventListener("click", closeSheet);
  const x = el("button", { type: "button", class: "mktp-sheet-x", "aria-label": "Close", text: "×" });
  x.addEventListener("click", closeSheet);
  sheet = el("aside", { class: "mktp-sheet", "aria-label": "Topic" }, [
    el("div", { class: "mktp-sheet-head" }, [el("div", { class: "mktp-sheet-title" }), x]),
    el("div", { class: "mktp-sheet-body" }),
  ]);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });
  // back from More views
  moreBar = el("div", { class: "mktp-back", hidden: "" });
  const back = el("button", { type: "button", class: "chip", text: "← Back to topics" });
  back.addEventListener("click", () => { host.classList.add("mktp-new"); moreBar.hidden = true; });
  moreBar.append(back);
  host.prepend(moreBar);
  host.append(view);
  document.body.append(shade, sheet);
}
function showOld(v) {
  const host = $(".topics-view");
  host.classList.remove("mktp-new");
  moreBar.hidden = false;
  const b = host.querySelector(`.topics-viewswitch button[data-v="${v}"]`);
  if (b) b.click();
}
// Topics 3 also renames the buttons on today's page (Topics 1A), so the names can be seen in both
function renameOld() {
  for (const b of document.querySelectorAll(".topics-listseg button[data-l]")) b.textContent = name(b.dataset.l);
}
function apply() {
  const host = $(".topics-view");
  if (!host) return;
  host.classList.toggle("mktp-new", st.t1 !== "A");
  if (moreBar) moreBar.hidden = true;
  renameOld();
  if (picksBox) picksBox.textContent = picksText();
  if (st.t1 !== "A") draw();
}

/* ---------- the review panel ---------- */
let panel, pill, picksBox;
function picksText() { return "Topics: " + Object.keys(CODE).map((k) => CODE[k] + st[k]).join(", "); }
function opt(key, val, desc) {
  const input = el("input", { type: "radio", name: key, value: val });
  if (st[key] === val) input.checked = true;
  input.addEventListener("change", () => {
    st[key] = val; keep("st", st);
    if (key === "t4") family = firstFamily();
    if (key === "t1" && val !== "A") showPage();
    closeSheet();
    apply();
  });
  return el("label", { class: "mk-opt" }, [input, el("code", { text: CODE[key] + val }), el("span", { text: desc })]);
}
function dec(id, title, opts, pick, extra) {
  const d = el("section", { class: "mk-dec", id }, [el("h3", { text: title })]);
  for (const o of opts) d.append(o);
  d.append(el("p", { class: "mk-pick", text: pick }));
  for (const x of extra || []) d.append(x);
  return d;
}
function small(t) { return el("p", { class: "mk-small", text: t }); }
function setOpen(open) {
  panel.classList.toggle("shut", !open);
  pill.hidden = open;
  document.body.classList.toggle("mk-open", open);
}
function goTo(hash) {
  const t = document.getElementById(hash.slice(1));
  if (!t) return;
  setOpen(true);
  setTimeout(() => {
    t.scrollIntoView({ block: "start", behavior: "smooth" });
    t.classList.remove("flash"); void t.offsetWidth; t.classList.add("flash");
    setTimeout(() => t.classList.remove("flash"), 1800);
  }, 60);
}
function showPage() { const t = $('.tab[data-tab="topics"]'); if (t && !t.classList.contains("active")) t.click(); }

function buildPanel() {
  const note = el("textarea", { class: "mk-note-in", id: "mk-note", placeholder: "Anything else? (optional)", "aria-label": "Anything else? (optional)" });
  note.value = saved.note || "";
  note.addEventListener("input", () => keep("note", note.value));
  picksBox = el("div", { class: "mk-picks", "aria-label": "Your picks" });
  const sendBtn = el("button", { type: "button", class: "mk-sendbtn", text: "Send my picks to Claude" });
  sendBtn.hidden = true;
  const copyBtn = el("button", { type: "button", class: "mk-try", text: "Copy my picks" });
  const sent = el("p", { class: "mk-sent", role: "status" });
  copyBtn.addEventListener("click", () => {
    const t = picksText() + (note.value.trim() ? "\n" + note.value.trim() : "");
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { sent.textContent = "Copied"; }, () => { sent.textContent = "Select the picks above and copy them."; });
  });
  if (window.claude && window.claude.use) {
    window.claude.use("room").then(async (room) => {
      const can = await (room && room.canSendToClaudeSession ? room.canSendToClaudeSession().catch(() => "off") : "off");
      sendBtn.hidden = can !== "available";
      const deliver = "userActivation" in MessageEvent.prototype ? "send" : "stage";
      sendBtn.onclick = () => {
        sent.textContent = "";
        room.sendToClaudeSession({ choice: picksText(), note: note.value.trim() }, { deliver })
          .then(() => { sent.textContent = "Check the channel."; })
          .catch(() => { sent.textContent = "This may not have reached Claude. Copy your picks instead."; });
      };
    }).catch(() => {});
  }
  const link = ([id, label]) => { const a = el("a", { href: "#" + id, text: label }); a.addEventListener("click", (e) => { e.preventDefault(); goTo("#" + id); }); return a; };

  const scroll = el("div", { class: "mk-scroll" }, [
    el("p", { class: "mk-intro", text: "A copy of today's map, built from its real code and data, open on the Topics page. Pick an option and the page changes. Tap a group's name to open it on the map, as today. Nothing here is live." }),
    el("nav", { class: "mk-nav mk-small", "aria-label": "Decisions" }, [
      el("div", { class: "mk-navrow mk-nav-decide" }, [el("span", { class: "mk-navlabel", text: "Needs your decision:" }), ...[["mk-topics-1", "Topics 1"], ["mk-topics-2", "Topics 2"], ["mk-topics-3", "Topics 3"], ["mk-topics-4", "Topics 4"], ["mk-topics-5", "Topics 5"]].map(link)]),
      el("div", { class: "mk-navrow" }, [link(["mk-send", "Send picks"])]),
    ]),

    el("section", { class: "mk-topic" }, [
      el("h2", { text: "The page" }),
      el("p", { class: "mk-quote", text: "“Can we make a simpler topics view?   That's more user friendly?”" }),
      dec("mk-topics-1", "Topics 1: what the Topics page shows first", [
        opt("t1", "A", "As now: the Streams picture, with Command room beside it, and Topics, Layout and Visual effects controls on the bar."),
        opt("t1", "B", "A list of topic cards, like the Organizations page: each topic with how many groups work on it, its main sub-topics and the groups' logos. Streams and Command room move under “More views”."),
        opt("t1", "C", "Topic tiles sized by how many groups work on each: the more groups, the bigger the tile. Streams and Command room move under “More views”."),
      ], "My pick: Topics 1B. It answers “who works on what?” at a glance and reads the same as the other lists."),
      el("p", { class: "mk-quote", text: "“simplify/clarify the two topic families”" }),
      dec("mk-topics-2", "Topics 2: how the two topic lists show", [
        opt("t2", "A", "As now: two buttons side by side, each with an ⓘ that explains it."),
        opt("t2", "B", "Two buttons, and one plain line under them that says what the chosen list is. No ⓘ."),
        opt("t2", "C", "One list only. A link under the cards says “See the same groups sorted by …” for the other."),
      ], "My pick: Topics 2B. Both lists stay one tap away, and the page says what you're looking at without a bubble to open."),
      dec("mk-topics-3", "Topics 3: the two lists' names", [
        opt("t3", "A", "“Wikipedia topics” and “Topics named by groups” (as now)."),
        opt("t3", "B", "“Standard topics” and “Groups' own words”."),
        opt("t3", "C", "“Shared topics” and “Local topics”."),
        opt("t3", "D", "“Big-picture topics” and “On-the-ground topics”."),
      ], "My pick: Topics 3B. Each name says where its topics come from, in everyday words.", [
        small("The names also change on today's page (Topics 1A), so you can see them in both."),
      ]),
      dec("mk-topics-4", "Topics 4: which list shows first", [
        opt("t4", "A", "Wikipedia topics, as now (13 main topics). Many of its sub-topics sit under several main topics: Compost is under 12 of the 13."),
        opt("t4", "B", "Topics named by groups (18 main topics). Each sub-topic sits under one main topic, in the groups' own words."),
      ], "My pick: Topics 4B. Its topics don't repeat, so each card reads clearly; the other list is one tap away.", [
        small("Today's page and the item cards start on Wikipedia topics (since Oct 24)."),
      ]),
      dec("mk-topics-5", "Topics 5: what tapping a topic does", [
        opt("t5", "A", "Opens in place: the card grows across the row to show its sub-topics and groups."),
        opt("t5", "B", "Opens a panel at the side (from the bottom on phones) with its sub-topics and groups, like a group's details."),
      ], "My pick: Topics 5B. The cards don't move when one opens, and it matches how a group's details open.", [
        small("Either way: tap a sub-topic to see only its groups, and tap a group to open it on the map."),
      ]),
    ]),

    el("section", { class: "mk-send", id: "mk-send" }, [
      el("h2", { text: "Your picks" }),
      el("p", { class: "mk-small", text: "These follow what you pick above. You can reply “Topics: OK” to take all my picks, or send or copy this:" }),
      picksBox, note, sendBtn, el("div", { class: "mk-row" }, [copyBtn]), sent,
    ]),
  ]);
  const hide = el("button", { type: "button", class: "mk-x", text: "Hide" });
  hide.addEventListener("click", () => setOpen(false));
  panel = el("aside", { id: "mk", "aria-label": "Review notes" }, [
    el("div", { class: "mk-top" }, [el("span", { class: "mk-title", text: "Topics: review notes" }), hide]),
    scroll,
  ]);
  pill = el("button", { type: "button", id: "mk-pill", text: "Review notes" });
  pill.hidden = true;
  pill.addEventListener("click", () => setOpen(true));
  panel.addEventListener("click", (e) => e.stopPropagation());
  document.body.append(panel, pill);
  setOpen(!phone() || /^#mk-/.test(START_HASH));
}

/* ---------- start: wait for the map, open Topics, add the new page ---------- */
family = firstFamily();
let waits = 0;
const w = setInterval(() => {
  const boot = document.getElementById("boot");
  const ready = $('.tab[data-tab="topics"]') && $(".nodes > g") && (!boot || boot.classList.contains("done"));
  if (!ready && ++waits < 150) return;
  clearInterval(w);
  try { localStorage.setItem("openthink.pagesHint", "1"); } catch {}
  showPage();
  let tries = 0;
  const v = setInterval(() => {
    const host = $(".topics-view");
    if (!(host && window.__mkTopicsCb) && ++tries < 100) return;
    clearInterval(v);
    if (host) buildView(host);
    buildPanel();
    apply();
    if (/^#mk-/.test(START_HASH)) goTo(START_HASH);
  }, 100);
}, 200);
