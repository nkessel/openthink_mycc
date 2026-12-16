/* Mockup only (Dec 14): the Tutorial mockup's review panel and the tutorial it switches. Not part of the map.
   The map under it is built from today's code (see ../README.md). The one change to the map is in make.sh: when the
   tutorial opens a group, its zoom is multiplied by window.__mkFrameK (Tutorial 7). */
(function () {
  var START_HASH = location.hash; // the map clears the address's #part as it starts, so keep it
  var SAVE = "mk-tutorial-dec14";
  var PICKS = { tut1: "B", tut2: "B", tut3: "A", tut4: "C", tut5: "B", tut6: "A", tut7: "B" };
  var CODE = { tut1: "Tutorial 1", tut2: "Tutorial 2", tut3: "Tutorial 3", tut4: "Tutorial 4", tut5: "Tutorial 5", tut6: "Tutorial 6", tut7: "Tutorial 7" };
  var FRAME = { A: 1, B: 0.8, C: 0.65 };
  var GROUP = "climate_action_now_western_ma"; // "the can org" from Nathan's Dec 14 note
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(SAVE) || "{}") || {}; } catch (e) { saved = {}; }
  var st = Object.assign({}, PICKS, saved.st || {});
  function keep(part, val) { saved[part] = val; try { localStorage.setItem(SAVE, JSON.stringify(saved)); } catch (e) {} }
  // Dec 7 (Nathan): "the tooltip by the navigation button should be part of the tutorial and not show up automatically."
  // So here the phone's first-visit pages hint is off, and the tutorial's "Other pages" step says it instead.
  try { localStorage.setItem("openthink.pagesHint", "1"); } catch (e) {}

  var $ = function (s) { return document.querySelector(s); };
  var phone = function () { return window.matchMedia("(max-width: 720px)").matches; };
  var calm = function () { return document.documentElement.classList.contains("calm-map") || window.matchMedia("(prefers-reduced-motion: reduce)").matches; };
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === "text") e.textContent = attrs[k]; else if (k === "html") e.innerHTML = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }

  /* ---------- the map: find, open and close things the way a person would ---------- */
  function nodeEl(id) {
    var gs = document.querySelectorAll(".nodes > g");
    for (var i = 0; i < gs.length; i++) if (gs[i].__data__ && gs[i].__data__.id === id) return gs[i];
    return null;
  }
  function groupName() { var g = nodeEl(GROUP); return (g && g.__data__ && g.__data__.name) || "Climate Action Now"; }
  function isOpen() { return !!$(".graph-wrap.focusing"); }
  function openGroup() {
    if (isOpen()) return;
    var g = nodeEl(GROUP);
    if (g) g.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
  }
  function closeDrawer() { var b = $(".drawer.open .close"); if (b) b.click(); }
  function closeGroup() { closeDrawer(); var b = $(".focus-back"); if (b && isOpen()) b.click(); }
  function closeMenu() { var b = $(".tab-menu-btn"); if (b && b.getAttribute("aria-expanded") === "true") b.click(); }
  function unionRect(els) {
    var r = null;
    els.forEach(function (e) {
      if (!e) return;
      var b = e.getBoundingClientRect();
      if (!b.width && !b.height) return;
      r = r ? { left: Math.min(r.left, b.left), top: Math.min(r.top, b.top), right: Math.max(r.right, b.right), bottom: Math.max(r.bottom, b.bottom) } : { left: b.left, top: b.top, right: b.right, bottom: b.bottom };
    });
    return r && { left: r.left, top: r.top, width: r.right - r.left, height: r.bottom - r.top };
  }
  function ringOf(g) { return g && (g.querySelector("circle.ring") || g); }
  function rectOf(e) { return e ? e.getBoundingClientRect() : null; }
  function openNode() { return $(".nodes > g.focused") || nodeEl(GROUP); }
  // The coalition nearest the middle of the screen, for the "Groups and coalitions" step.
  function aCoalition() {
    var best = null, bd = Infinity, cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    document.querySelectorAll(".nodes > g.node-coalition").forEach(function (g) {
      var b = ringOf(g).getBoundingClientRect();
      if (b.width < 8) return;
      var d = Math.hypot(b.left + b.width / 2 - cx, b.top + b.height / 2 - cy);
      if (d < bd) { bd = d; best = g; }
    });
    return best;
  }
  // The opened group with its items around it: a circle drawn just outside its items, so the ring stays thin and tight.
  function groupCircle() {
    var g = openNode();
    if (!g) return null;
    var c = ringOf(g).getBoundingClientRect();
    var r = unionRect([ringOf(g)].concat([].slice.call(document.querySelectorAll(".focus-group .bubble"))));
    if (!r) return null;
    var cx = c.left + c.width / 2, cy = c.top + c.height / 2;
    var rad = Math.max(Math.abs(r.left - cx), Math.abs(r.left + r.width - cx), Math.abs(r.top - cy), Math.abs(r.top + r.height - cy));
    return { left: cx - rad, top: cy - rad, width: 2 * rad, height: 2 * rad, round: true };
  }
  function menuTarget() { var b = $(".tab-menu-btn"); return b && b.offsetParent ? b : $("#top-tabs"); }

  /* ---------- steps ---------- */
  // see: what the card says when the tutorial does the step itself (Tutorial 1A).
  // try: what it says when the person does it (Tutorial 1B), with doit (the thing to tap) and done (moves on once true).
  var STEPS = {
    welcome: { title: "Welcome", see: "This map shows climate groups across Massachusetts and how they work together. This takes about a minute.", try: "This map shows climate groups across Massachusetts and how they work together. Try each part as we go. It takes about a minute." },
    groups: { title: "Groups and coalitions", round: true, target: function () { return ringOf(aCoalition()); },
      see: "Each circle is a group. The big colored circles are coalitions, and the lines join each coalition to its member groups.",
      try: "Each circle is a group. The big colored circles are coalitions, like this one, and the lines join each coalition to its member groups." },
    open: { title: "Open a group", round: true,
      target: function () { return isOpen() ? groupCircle() : ringOf(nodeEl(GROUP)); },
      before: function (mode) { closeMenu(); if (mode === "see") setTimeout(openGroup, 450); },
      see: function () { return "Watch: opening " + groupName() + ". Opening a group zooms in on it and its work."; },
      try: function () { return "Tap " + groupName() + " (it's pulsing) or any other group to open it."; },
      doit: "Tap a group", done: isOpen, act: openGroup },
    inside: { title: "Inside a group", round: true, target: groupCircle,
      before: function () { if (!isOpen()) setTimeout(openGroup, 300); },
      see: "The small circles around a group are its events, projects, actions and volunteer roles. The bar at the top counts each kind.",
      try: "The small circles around a group are its events, projects, actions and volunteer roles. Tap one to see what it is." },
    details: { title: "A group's details",
      target: function () { return $(".drawer.open") || $(".focus-more"); },
      before: function (mode) { if (!isOpen()) setTimeout(openGroup, 300); if (mode === "see") setTimeout(function () { if (!$(".drawer.open")) { var b = $(".focus-bar"); if (b) b.click(); } }, 900); },
      see: "A group's details have its website, contacts, events and projects, and the coalitions it's in.",
      try: function () { return $(".drawer.open") ? "A group's details have its website, contacts, events and projects, and the coalitions it's in." : "Tap “Details” for the group's website, contacts and coalitions."; },
      doit: "Tap “Details”", done: function () { return !!$(".drawer.open"); }, act: function () { var b = $(".focus-bar"); if (b) b.click(); } },
    legend: { title: "Map legend", target: function () { return $(".map-legend"); },
      before: function (mode) { closeGroup(); if (mode === "see") setTimeout(function () { if (!$(".map-legend.open")) { var h = $(".map-legend-head"); if (h) h.click(); } }, 500); },
      see: "The legend says what the colors and the small dots mean.",
      try: "The legend says what the colors and the small dots mean. Open it to see.",
      doit: "Open the Map legend", done: function () { return !!$(".map-legend.open"); }, act: function () { var h = $(".map-legend-head"); if (h) h.click(); } },
    search: { title: "Search", target: function () { var i = $('input[placeholder^="Search the map"]'); return i && (i.parentElement || i); },
      before: function () { closeGroup(); },
      see: "Find any group, event or project by typing its name.", try: "Find any group, event or project by typing its name." },
    menu: { title: "Other pages", target: menuTarget,
      before: function (mode) { closeGroup(); if (mode === "see") setTimeout(function () { var b = $(".tab-menu-btn"); if (b && b.offsetParent && b.getAttribute("aria-expanded") !== "true") b.click(); }, 500); },
      after: closeMenu,
      // On a phone this is the pages hint's own wording (src/topbar.ts), which Nathan moved into the tutorial on Dec 7.
      see: function () { return phone() ? "Here are the other pages: a geographic map, topics, and lists of events and projects." : "Switch pages here: a geographic map, topics, and lists of events and projects."; },
      try: function () { return phone() ? "Tap here for other pages: a geographic map, topics, and lists of events and projects." : "Switch pages here: a geographic map, topics, and lists of events and projects."; },
      doit: function () { var b = $(".tab-menu-btn"); return b && b.offsetParent ? "Tap the page name" : null; },
      done: function () { var b = $(".tab-menu-btn"); return !!(b && b.getAttribute("aria-expanded") === "true"); },
      act: function () { var b = $(".tab-menu-btn"); if (b && b.offsetParent) b.click(); } },
    add: { title: "Add something", target: function () { return $(".fab"); }, before: function () { closeGroup(); },
      see: "Use + to add an event, project or action for your group, or to suggest an edit.",
      try: "Use + to add an event, project or action for your group, or to suggest an edit." },
    end: { title: "You're set",
      see: function () { return "Take the tutorial again any time from “Tutorial” in the menu." + (st.tut3 === "B" ? " Prefer reading? The full guide is linked there too." : ""); } }
  };
  STEPS.end.try = STEPS.end.see;
  var ORDER = { A: ["welcome", "groups", "open", "inside", "legend", "menu", "end"],
                B: ["welcome", "groups", "open", "inside", "details", "legend", "search", "menu", "add", "end"] };
  var TASKS = [
    { id: "group", label: "Explore a group", steps: ["open", "inside", "details"] },
    { id: "colors", label: "Understand the colors and dots", steps: ["groups", "legend"] },
    { id: "find", label: "Find a group or event", steps: ["search"] },
    { id: "pages", label: "Get to the other maps and lists", steps: ["menu"] },
    { id: "add", label: "Add your group's event or project", steps: ["add"] }
  ];
  function txt(v) { return typeof v === "function" ? v() : v; }

  /* ---------- the tutorial ---------- */
  var tour = { on: false, list: [], i: 0, task: null, doneTasks: {}, seen: {} };
  var spot, card, dot, blocker, timer = 0, lastRect = null;
  function mode() { return st.tut1 === "A" ? "see" : "try"; }
  function fancy() { return st.tut5 === "B"; }

  function start(opts) {
    opts = opts || {};
    end(true);
    setOpen(false);
    tour.on = true; tour.task = null; tour.seen = {};
    window.__mkFrameK = FRAME[st.tut7] || 1;
    document.body.classList.add("mkt-on");
    document.body.classList.toggle("mkt-fancy", fancy());
    document.body.classList.toggle("mkt-see", mode() === "see");
    spot = el("div", { class: "mkt-spot", "aria-hidden": "true" });
    dot = el("div", { class: "mkt-dot", "aria-hidden": "true" });
    blocker = el("div", { class: "mkt-block", "aria-hidden": "true" });
    card = el("div", { class: "mkt-card", role: "dialog", "aria-label": "Tutorial" });
    ["click", "pointerdown", "mousedown", "touchstart"].forEach(function (t) { card.addEventListener(t, function (e) { e.stopPropagation(); }); });
    document.body.append(blocker, spot, dot, card);
    timer = window.setInterval(tick, 200);
    if (fancy() && saved.at > 0 && !opts.fresh && st.tut4 !== "B") showResume();
    else if (st.tut4 === "A") run(ORDER[st.tut6], 0);
    else showList();
  }
  // Tutorial 5B: someone who left partway through is offered the rest.
  function showResume() {
    var at = Math.min(saved.at, ORDER[st.tut6].length - 1);
    card.innerHTML = "";
    card.className = "mkt-card";
    var x = el("button", { type: "button", class: "mkt-x", "aria-label": "End the tutorial", title: "End the tutorial", text: "×" });
    x.onclick = function () { end(); };
    var again = el("button", { type: "button", class: "mkt-back", text: "Start over" });
    again.onclick = function () { keep("at", 0); if (st.tut4 === "A") run(ORDER[st.tut6], 0); else showList(); };
    var on = el("button", { type: "button", class: "mkt-next", text: "Pick up where I left off" });
    on.onclick = function () { run(ORDER[st.tut6], at); };
    card.append(el("div", { class: "mkt-head" }, [el("span", { class: "mkt-kicker", text: "Tutorial" }), x]),
      el("h4", { text: "Welcome back" }),
      el("p", { class: "mkt-text", text: "You stopped at “" + STEPS[ORDER[st.tut6][at]].title + "”." }),
      el("div", { class: "mkt-foot" }, [el("div", { class: "mkt-left" }, [again]), on]));
    placeCard(null);
  }
  function end(quiet) {
    if (!tour.on) return;
    var s = cur();
    if (s && s.after) s.after();
    tour.on = false;
    window.clearInterval(timer);
    window.__mkFrameK = 1;
    [spot, dot, card, blocker].forEach(function (x) { if (x) x.remove(); });
    spot = dot = card = blocker = null; lastRect = null;
    document.body.classList.remove("mkt-on", "mkt-fancy", "mkt-see");
    if (!quiet) setOpen(true);
  }
  function cur() { return tour.list && tour.list[tour.i] ? STEPS[tour.list[tour.i]] : null; }
  function run(list, at) { tour.list = list; go(at || 0); }
  function go(i) {
    var old = cur();
    if (old && old.after) old.after();
    if (i < 0) i = 0;
    if (i >= tour.list.length) {
      if (tour.task === "again") { tour.task = null; run(ORDER[st.tut6], ORDER[st.tut6].length - 1); return; }
      if (tour.task) { tour.doneTasks[tour.task] = true; tour.task = null; showList(); return; }
      end(); return;
    }
    tour.i = i;
    if (!tour.task && fancy()) keep("at", tour.list[i] === "end" ? 0 : i);
    tour.doneShown = false;
    var s = cur();
    if (s.before) s.before(mode());
    draw();
    tick();
  }
  function next() { go(tour.i + 1); }
  function showList() {
    tour.list = []; tour.i = 0; lastRect = null;
    card.innerHTML = "";
    card.className = "mkt-card mkt-list-card";
    var x = el("button", { type: "button", class: "mkt-x", "aria-label": "End the tutorial", title: "End the tutorial", text: "×" });
    x.onclick = function () { end(); };
    card.append(el("div", { class: "mkt-head" }, [el("span", { class: "mkt-kicker", text: "Tutorial" }), x]),
      el("h4", { text: "What would you like to do?" }));
    if (st.tut4 === "C") {
      var all = el("button", { type: "button", class: "mkt-all", text: "Show me everything (1 minute)" });
      all.onclick = function () { tour.task = null; run(ORDER[st.tut6], 0); };
      card.appendChild(all);
    }
    var ul = el("div", { class: "mkt-tasks" });
    TASKS.forEach(function (t) {
      var b = el("button", { type: "button", class: "mkt-task" + (tour.doneTasks[t.id] ? " done" : "") }, [
        el("span", { class: "mkt-tick", "aria-hidden": "true", text: tour.doneTasks[t.id] ? "✓" : "" }),
        el("span", { text: t.label }), el("span", { class: "mkt-go", "aria-hidden": "true", text: "›" })]);
      b.onclick = function () { tour.task = t.id; run(t.steps, 0); };
      ul.appendChild(b);
    });
    card.appendChild(ul);
    var foot = el("div", { class: "mkt-foot" });
    var done = el("button", { type: "button", class: "mkt-next", text: "Done" });
    done.onclick = function () { end(); };
    foot.append(el("span", { class: "mkt-small", text: "Tap any to try it. You can come back to this list." }), done);
    card.appendChild(foot);
    spot.style.opacity = "0"; dot.style.opacity = "0";
    placeCard(null);
  }
  function draw() {
    var s = cur(), m = mode();
    var n = tour.list.length, i = tour.i;
    var isEnd = tour.list[i] === "end";
    card.innerHTML = "";
    card.className = "mkt-card";
    var x = el("button", { type: "button", class: "mkt-x", "aria-label": "End the tutorial", title: "End the tutorial", text: "×" });
    x.onclick = function () { end(); };
    var task = TASKS.filter(function (t) { return t.id === tour.task; })[0];
    var kicker = task ? task.label : "Tutorial";
    var count = tour.task ? (n > 1 ? (i + 1) + " of " + n : "") : (isEnd ? "" : "Step " + (i + 1) + " of " + (n - 1));
    card.appendChild(el("div", { class: "mkt-head" }, [el("span", { class: "mkt-kicker", text: kicker + (count ? " · " + count : "") }), x]));
    if (fancy() && !isEnd) {
      var bar = el("div", { class: "mkt-progress", "aria-hidden": "true" }, [el("span")]);
      bar.firstChild.style.width = Math.round(((i + 1) / Math.max(1, tour.task ? n : n - 1)) * 100) + "%";
      card.appendChild(bar);
    }
    card.appendChild(el("h4", { text: s.title }));
    card.appendChild(el("p", { class: "mkt-text", text: txt(s[m]) }));
    var doit = m === "try" ? txt(s.doit) : null;
    if (doit && !(s.done && s.done())) card.appendChild(el("p", { class: "mkt-doit" }, [el("span", { class: "mkt-ping", "aria-hidden": "true" }), doit]));
    if (isEnd && fancy()) {
      var got = ORDER[st.tut6].filter(function (k) { return k !== "welcome" && k !== "end"; });
      card.appendChild(el("p", { class: "mkt-small", text: "You saw:" }));
      var ul = el("div", { class: "mkt-sum" });
      got.forEach(function (k) {
        var b = el("button", { type: "button", class: "mkt-sumitem" }, [el("span", { class: "mkt-tick", text: "✓" }), STEPS[k].title, el("span", { class: "mkt-again", text: "Show again" })]);
        b.onclick = function () { tour.task = "again"; run([k], 0); };
        ul.appendChild(b);
      });
      card.appendChild(ul);
    }
    var foot = el("div", { class: "mkt-foot" });
    var left = el("div", { class: "mkt-left" });
    if (i > 0) { var back = el("button", { type: "button", class: "mkt-back", text: "Back" }); back.onclick = function () { go(i - 1); }; left.appendChild(back); }
    if (!isEnd) { var skip = el("button", { type: "button", class: "mkt-skip", text: "Skip this step" }); skip.onclick = next; left.appendChild(skip); }
    var main;
    if (isEnd) main = el("button", { type: "button", class: "mkt-next", text: "Done" });
    else if (doit && !(s.done && s.done())) main = el("button", { type: "button", class: "mkt-next mkt-quiet", text: "Do it for me" });
    else main = el("button", { type: "button", class: "mkt-next", text: i === n - 1 ? (tour.task === "again" ? "Back" : tour.task ? "Back to the list" : "Done") : "Next" });
    main.onclick = function () {
      if (doit && s.act && !(s.done && s.done())) { s.act(); setTimeout(next, 900); return; }
      next();
    };
    foot.append(left, main);
    card.appendChild(foot);
    card.dataset.doit = doit ? "1" : "";
    tour.drawnDone = !!(s.done && s.done());
  }
  // Every 200ms: follow the target as the map moves, and move on once a "try it" step is done.
  function tick() {
    if (!tour.on || !tour.list.length) return;
    var s = cur(), m = mode();
    if (!s) return;
    var t = s.target ? s.target() : null;
    var r = !t ? null : t.getBoundingClientRect ? t.getBoundingClientRect() : t;
    if (r && (!r.width || !r.height)) r = null;
    var round = r && (s.round || t.round);
    placeSpot(r, round);
    placeDot(m === "try" && card.dataset.doit && !(s.done && s.done()) ? (tour.list[tour.i] === "open" && !isOpen() ? rectOf(ringOf(nodeEl(GROUP))) : r) : null);
    placeCard(r);
    if (m === "try" && txt(s.doit) && s.done && s.done() && !tour.doneShown) {
      tour.doneShown = true;
      if (fancy()) {
        var ok = el("p", { class: "mkt-ok" }, [el("span", { class: "mkt-check", "aria-hidden": "true", text: "✓" }), "Nice, that's it."]);
        var d = card.querySelector(".mkt-doit"); if (d) d.replaceWith(ok);
        setTimeout(function () { if (tour.on && cur() === s) next(); }, calm() ? 400 : 1100);
      } else next();
    }
  }
  function placeSpot(r, round) {
    if (!spot) return;
    if (!r) { spot.style.opacity = "0"; return; }
    var pad = round ? 4 : 6;
    spot.style.opacity = "1";
    spot.style.left = Math.round(r.left - pad) + "px";
    spot.style.top = Math.round(r.top - pad) + "px";
    spot.style.width = Math.round(r.width + 2 * pad) + "px";
    spot.style.height = Math.round(r.height + 2 * pad) + "px";
    spot.style.borderRadius = round ? "50%" : (fancy() ? "14px" : "10px");
  }
  function placeDot(r) {
    if (!dot) return;
    if (!r) { dot.style.opacity = "0"; return; }
    dot.style.opacity = "1";
    dot.style.left = Math.round(r.left + r.width / 2) + "px";
    dot.style.top = Math.round(r.top + Math.min(r.height / 2, 22)) + "px";
  }
  function placeCard(r) {
    if (!card) return;
    var W = window.innerWidth, H = window.innerHeight, cw = card.offsetWidth, ch = card.offsetHeight, gap = 14;
    var x, y, side = "";
    if (phone()) {
      x = 10; // full width, at the top or bottom, whichever is away from the part being shown
      var mid = r ? r.top + r.height / 2 : H;
      y = mid > H * 0.5 ? Math.max(10, (($(".topbar") || { getBoundingClientRect: function () { return { bottom: 56 }; } }).getBoundingClientRect().bottom) + 8) : H - ch - 12;
      side = mid > H * 0.5 ? "top" : "bottom";
    } else if (!r) {
      x = (W - cw) / 2; y = Math.max(80, (H - ch) / 2 - 40);
    } else {
      var cx = r.left + r.width / 2;
      if (r.top + r.height + gap + ch < H - 10) { y = r.top + r.height + gap; side = "below"; }
      else if (r.top - gap - ch > 10) { y = r.top - gap - ch; side = "above"; }
      else if (r.left + r.width + gap + cw < W - 10) { x = r.left + r.width + gap; y = r.top + r.height / 2 - ch / 2; side = "right"; }
      else { x = r.left - gap - cw; y = r.top + r.height / 2 - ch / 2; side = "left"; }
      if (side === "below" || side === "above") x = cx - cw / 2;
      x = Math.min(Math.max(10, x), W - cw - 10);
      y = Math.min(Math.max(10, y), H - ch - 10);
      if (fancy()) {
        card.style.setProperty("--ax", Math.round(Math.min(Math.max(18, cx - x), cw - 18)) + "px");
        card.style.setProperty("--ay", Math.round(Math.min(Math.max(18, r.top + r.height / 2 - y), ch - 18)) + "px");
      }
    }
    card.dataset.side = side;
    card.style.left = Math.round(x) + "px";
    card.style.top = Math.round(y) + "px";
  }
  document.addEventListener("keydown", function (e) {
    if (!tour.on || !fancy()) return;
    if (e.key === "Escape") { end(); e.stopPropagation(); }
    else if (e.key === "ArrowRight" && tour.list.length) next();
    else if (e.key === "ArrowLeft" && tour.list.length) go(tour.i - 1);
  }, true);

  /* ---------- first visit (Tutorial 2) and the menu's "Tutorial" item ---------- */
  function firstVisit() {
    if (st.tut2 === "A") { flashMenuItem(); return; }
    if (st.tut2 === "C") { start({ fresh: true }); return; }
    var old = $(".mkt-offer"); if (old) old.remove();
    setOpen(false);
    var go1 = el("button", { type: "button", class: "mkt-next", text: "Start" });
    var x = el("button", { type: "button", class: "mkt-x", "aria-label": "Close", text: "×" });
    var offer = el("div", { class: "mkt-offer", role: "status" }, [el("span", { text: "New here? Take the 1-minute tutorial." }), go1, x]);
    go1.onclick = function () { offer.remove(); start({ fresh: true }); };
    x.onclick = function () { offer.remove(); setOpen(true); };
    document.body.appendChild(offer);
  }
  function flashMenuItem() {
    setOpen(false);
    var b = $(".tab-menu-btn");
    if (b && b.offsetParent && b.getAttribute("aria-expanded") !== "true") b.click();
    var t = $(".tab-tutorial");
    if (t) { t.classList.remove("mk-flash"); void t.offsetWidth; t.classList.add("mk-flash"); }
    setTimeout(function () { setOpen(true); }, 2400);
  }
  function tutorialItem() {
    var contact = $(".tab-contact");
    if (!contact || $(".tab-tutorial")) return;
    var a = el("a", { class: "tab tab-tutorial", href: "#", title: "A one-minute tour of the map" }, [
      el("span", { class: "tab-label", text: "Tutorial" }), el("span", { class: "tab-hint", text: "A one-minute tour of the map" })]);
    a.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); closeMenu(); start(); });
    contact.parentNode.insertBefore(a, contact.nextSibling);
  }

  /* ---------- the review panel ---------- */
  var panel, pill, picksBox;
  function picksText() { return "Tutorial: " + Object.keys(CODE).map(function (k) { return CODE[k] + st[k]; }).join(", "); }
  function opt(name, val, desc) {
    var input = el("input", { type: "radio", name: name, value: val });
    if (st[name] === val) input.checked = true;
    input.addEventListener("change", function () { st[name] = val; keep("st", st); keep("at", 0); apply(); });
    return el("label", { class: "mk-opt" }, [input, el("code", { text: CODE[name] + val }), el("span", { text: desc })]);
  }
  function dec(id, title, opts, pick, extra) {
    var d = el("section", { class: "mk-dec", id: id }, [el("h3", { text: title })]);
    opts.forEach(function (o) { d.appendChild(o); });
    d.appendChild(el("p", { class: "mk-pick", text: pick }));
    (extra || []).forEach(function (x) { d.appendChild(x); });
    return d;
  }
  function tryBtn(label, fn) {
    var b = el("button", { type: "button", class: "mk-try", text: label });
    b.addEventListener("click", function (e) { e.stopPropagation(); setTimeout(fn, 0); });
    return b;
  }
  function startBtn() { return tryBtn("Start the tutorial", function () { start(); }); }
  function quote(t) { return el("p", { class: "mk-quote", text: "“" + t + "”" }); }
  function setOpen(open) {
    if (!panel) return;
    panel.classList.toggle("shut", !open);
    pill.hidden = open;
    document.body.classList.toggle("mk-open", open);
  }
  function goTo(hash) {
    var t = document.getElementById(hash.slice(1));
    if (!t) return;
    setOpen(true);
    setTimeout(function () {
      t.scrollIntoView({ block: "start", behavior: "smooth" });
      t.classList.remove("flash"); void t.offsetWidth; t.classList.add("flash");
      setTimeout(function () { t.classList.remove("flash"); }, 1800);
    }, 60);
  }
  function apply() { if (picksBox) picksBox.textContent = picksText(); }

  function build() {
    var note = el("textarea", { class: "mk-note-in", placeholder: "Anything else? (optional)", "aria-label": "Anything else? (optional)" });
    note.value = saved.note || "";
    note.addEventListener("input", function () { keep("note", note.value); });
    picksBox = el("div", { class: "mk-picks", "aria-label": "Your picks" });
    var sendBtn = el("button", { type: "button", class: "mk-sendbtn", text: "Send my picks to Claude" });
    sendBtn.hidden = true;
    var copyBtn = el("button", { type: "button", class: "mk-try", text: "Copy my picks" });
    var sent = el("p", { class: "mk-sent", role: "status" });
    copyBtn.addEventListener("click", function () {
      var t = picksText() + (note.value.trim() ? "\n" + note.value.trim() : "");
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { sent.textContent = "Copied"; }, function () { sent.textContent = "Select the picks above and copy them."; });
    });
    if (window.claude && window.claude.use) {
      window.claude.use("room").then(async function (room) {
        var can = await (room && room.canSendToClaudeSession ? room.canSendToClaudeSession().catch(function () { return "off"; }) : "off");
        sendBtn.hidden = can !== "available";
        var deliver = "userActivation" in MessageEvent.prototype ? "send" : "stage";
        sendBtn.onclick = function () {
          sent.textContent = "";
          room.sendToClaudeSession({ choice: picksText(), note: note.value.trim() }, { deliver: deliver })
            .then(function () { sent.textContent = "Sent. Check the channel."; })
            .catch(function () { sent.textContent = "This may not have reached Claude. Copy your picks instead."; });
        };
      }).catch(function () {});
    }
    function link(x) { var a = el("a", { href: "#" + x[0], text: x[1] }); a.addEventListener("click", function (e) { e.preventDefault(); goTo("#" + x[0]); }); return a; }

    var scroll = el("div", { class: "mk-scroll" }, [
      el("p", { class: "mk-intro", text: "A copy of today's map, built from its real code, with the tutorial on top. Pick an option, then start the tutorial to see it. Nothing here is live." }),
      el("div", { class: "mk-row" }, [startBtn(), tryBtn("See a first visit", firstVisit)]),
      el("nav", { class: "mk-nav mk-small", "aria-label": "Decisions" }, [
        el("div", { class: "mk-navrow mk-nav-decide" }, [el("span", { class: "mk-navlabel", text: "New, needs your decision:" })].concat([["mk-tut-4", "Tutorial 4"], ["mk-tut-5", "Tutorial 5"], ["mk-tut-6", "Tutorial 6"], ["mk-tut-7", "Tutorial 7"]].map(link))),
        el("div", { class: "mk-navrow mk-nav-decide" }, [el("span", { class: "mk-navlabel", text: "From Dec 6, still open:" })].concat([["mk-tut-1", "Tutorial 1"], ["mk-tut-2", "Tutorial 2"], ["mk-tut-3", "Tutorial 3"]].map(link))),
        el("div", { class: "mk-navrow" }, [link(["mk-send", "Send picks"])])
      ]),
      el("p", { class: "mk-small", html: '<span class="mk-done">✓ Built in, from your Dec 14 notes:</span> every step has “Skip this step”, and × ends the tutorial. Opening a group keeps today\'s map, with a thin ring around it.' }),

      el("section", { class: "mk-topic" }, [
        el("h2", { text: "What it shows" }),
        quote("we should edit what get's highlighted, since some is definitely self-explanatory-- we should come up with ideas-- like giving the user a list of menu options /tasks for interaction, or going item by item."),
        dec("mk-tut-4", "Tutorial 4: a list to pick from, or item by item", [
          opt("tut4", "A", "Item by item: one step after another, from the welcome to “You're set”."),
          opt("tut4", "B", "A list to pick from: “What would you like to do?” with 5 tasks (explore a group, understand the colors and dots, find something, get to the other maps and lists, add your group's event). Each task shows only its own steps, then comes back to the list with a ✓."),
          opt("tut4", "C", "Both: the same list, with “Show me everything (1 minute)” at the top, which goes item by item.")
        ], "My pick: Tutorial 4C. People go straight to what they came for, and one tap still gives the whole tour.", [startBtn()]),
        dec("mk-tut-6", "Tutorial 6: what the item-by-item tour highlights", [
          opt("tut6", "A", "Just what isn't obvious, 5 steps: groups and coalitions, opening a group, inside a group, the Map legend, and the other pages."),
          opt("tut6", "B", "Everything, 8 steps: the 5 above, plus a group's details, Search and +.")
        ], "My pick: Tutorial 6A. A search box, a Details button and + explain themselves, so the tour stays short.", [
          el("p", { class: "mk-small", text: "With Tutorial 4B or 4C, every task stays in the list either way." }), startBtn()])
      ]),

      el("section", { class: "mk-topic" }, [
        el("h2", { text: "How it feels" }),
        quote("tutorial 1a and 1b are showing up the same."),
        dec("mk-tut-1", "Tutorial 1: watch, or try it yourself", [
          opt("tut1", "A", "Show and tell: the tutorial does each step itself (opens a group, opens the legend, opens the page menu) while you watch. The rest of the map is dimmed and can't be tapped, and Next moves on."),
          opt("tut1", "B", "Try it: you do each step. The map stays bright and usable, a pulsing dot marks the exact thing to tap, and the tutorial moves on once you've done it. “Do it for me” is there for anyone who'd rather watch.")
        ], "My pick: Tutorial 1B. People learn the map by using it, and nobody gets stuck.", [startBtn()]),
        quote("we should make a simple version and one that's really top-notch quality"),
        dec("mk-tut-5", "Tutorial 5: simple, or top-notch", [
          opt("tut5", "A", "Simple: a plain card beside the part it's about, “Step 3 of 6”, and Back, Skip this step and Next. The highlight jumps from part to part."),
          opt("tut5", "B", "Top-notch: the highlight glides and hugs each part's shape, the card points at it, a progress bar fills, a ✓ shows when you do a step, ← → and Esc work, it picks up where you left off, and it ends with what you saw and “Show again” for each part. It follows Reduce motion.")
        ], "My pick: Tutorial 5B. It's the first minute people spend with the map, so it's worth getting right.", [startBtn()])
      ]),

      el("section", { class: "mk-topic" }, [
        el("h2", { text: "Opening a group" }),
        quote("the can org zoomed in too much and had too big a border-- the proportions and spacing felt off for the org and planets"),
        dec("mk-tut-7", "Tutorial 7: how far it zooms when the tutorial opens a group", [
          opt("tut7", "A", "As far as when you click a group yourself on today's map."),
          opt("tut7", "B", "A little less: about 80% of that, so the nearby groups stay in view."),
          opt("tut7", "C", "Much less: about 65% of that.")
        ], "My pick: Tutorial 7B. You asked for less zoom, and the group's items are still easy to read.", [
          el("p", { class: "mk-small", text: "All three keep the group and its items in today's proportions, with a thin ring just outside its items. Try it with Tutorial 1A, which opens " + "the group for you." }),
          startBtn()])
      ]),

      el("section", { class: "mk-topic" }, [
        el("h2", { text: "Where it starts and ends (from Dec 6)" }),
        dec("mk-tut-2", "Tutorial 2: how people find it", [
          opt("tut2", "A", "Only from the menu."),
          opt("tut2", "B", "A small “New here?” card on someone's first visit, with Start and ×. Always in the menu too."),
          opt("tut2", "C", "It starts by itself on someone's first visit. Always in the menu too.")
        ], "My pick: Tutorial 2B. Newcomers find it, and people who came for one group aren't held up.", [tryBtn("See a first visit", firstVisit)]),
        dec("mk-tut-3", "Tutorial 3: the guide page", [
          opt("tut3", "A", "The tutorial replaces it: the guide page goes, and its links open the tutorial."),
          opt("tut3", "B", "Keep the guide as a page to read, linked from the tutorial's last card.")
        ], "My pick: Tutorial 3A. It's what you asked for, and there's one thing to keep up to date.", [
          el("p", { class: "mk-small", html: 'The guide draft: <a href="https://claude.ai/artifact/RHWRVKVtdnmt39r1Bfki7V" target="_blank" rel="noopener">Guide draft</a>. The menu item\'s name follows Menu 3 in the <a href="https://claude.ai/artifact/6esGEVUF4zLG1Jv4pfG1Ti" target="_blank" rel="noopener">Improvements mockup</a>.' })])
      ]),

      el("section", { class: "mk-send", id: "mk-send" }, [
        el("h2", { text: "Your picks" }),
        el("p", { class: "mk-small", text: "These follow what you pick above. You can reply “Tutorial: OK” to take all my picks, or send or copy this:" }),
        picksBox, note, sendBtn, el("div", { class: "mk-row" }, [copyBtn]), sent
      ])
    ]);

    var hide = el("button", { type: "button", class: "mk-x", text: "Hide" });
    hide.addEventListener("click", function () { setOpen(false); });
    panel = el("aside", { id: "mk", "aria-label": "Review notes" }, [
      el("div", { class: "mk-top" }, [el("span", { class: "mk-title", text: "Tutorial: review notes" }), hide]),
      scroll
    ]);
    pill = el("button", { type: "button", id: "mk-pill", text: "Review notes" });
    pill.hidden = true;
    pill.addEventListener("click", function () { end(true); setOpen(true); });
    panel.addEventListener("click", function (e) { e.stopPropagation(); });
    document.body.append(panel, pill);
    setOpen(true);
    apply();
    tutorialItem();
    if (/^#mk-/.test(START_HASH)) goTo(START_HASH);
  }
  var waits = 0;
  var w = window.setInterval(function () {
    var boot = document.getElementById("boot");
    var ready = $(".tab-contact") && $(".nodes > g") && (!boot || boot.classList.contains("done"));
    if (ready || ++waits > 150) { window.clearInterval(w); build(); }
  }, 200);
  window.addEventListener("resize", function () { if (tour.on) tick(); });
})();
