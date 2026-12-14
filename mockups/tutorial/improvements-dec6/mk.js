/* Mockup only (Dec 6): the review panel for the Menu, Tutorial and Labels decisions. Not part of the map. */
(function () {
  var START_HASH = location.hash; // the map clears the address's #part as it starts, so keep it
  window.__mkStartHash = START_HASH;
  var st = { menu2: "B", menu3: "A", tut1: "B", tut2: "B", tut3: "A", labels1: "A", labels2: "B", labels3: "B", labels4: "C" };
  var LABEL = { A: "Tutorial", B: "Take the tour", C: "How to use the map" };
  var phone = function () { return window.matchMedia("(max-width: 720px)").matches; };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === "text") e.textContent = attrs[k]; else if (k === "html") e.innerHTML = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }

  // ---------------------------------------------------------------- the panel
  function opt(name, val, code, desc) {
    var input = el("input", { type: "radio", name: name, value: val });
    if (st[name] === val) input.checked = true;
    input.addEventListener("change", function () { st[name] = val; apply(); });
    return el("label", { class: "mk-opt" }, [input, el("code", { text: code }), el("span", { text: desc })]);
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

  var panel, pill;
  function build() {
    var scroll = el("div", { class: "mk-scroll" }, [
      el("p", { class: "mk-intro", text: "The open decisions, on a copy of today's map built from its real code. Pick an option to see it on the map. Nothing here is live, and nothing is sent. Logos don't load in this copy." }),
      el("p", { class: "mk-small", html: '<span class="mk-done">✓ Settled:</span> the Login, Legend and Guide picks in the 12/6 notes, Legend 3 (your “blue legend button”), Menu 1C “Help &amp; about” (live), and Labels 1A, 2B, 3B (with your change) and 4C. Still open: Menu 2 and 3, Tutorial 1 to 3, Profile 1 to 3 and Stars 1 and 2 below.' }),

      el("section", { class: "mk-topic" }, [
        el("h2", { text: "Menu" }),
        el("p", { class: "mk-quote", text: "“can you also show me what it would be like to not have the explainers in the map view dropdown and to include the Tutorial after contact us?”" }),
        dec("mk-menu-2", "Menu 2: the explainers under each page", [
          opt("menu2", "A", "Menu 2A", "As now: a second line under each page saying what it is."),
          opt("menu2", "B", "Menu 2B", "No second lines: just the page names. On computers they still show when you rest the pointer on a page."),
        ], "My pick: Menu 2B. The menu gets about half as tall, so it fits on a phone without scrolling, and the Tutorial explains the pages.",
          [tryBtn("Open the menu", openMenu), el("p", { class: "mk-small", text: "The dropdown shows when the window is narrow. On a computer, narrow the window to see it." })]),
        dec("mk-menu-3", "Menu 3: the Tutorial's name", [
          opt("menu3", "A", "Menu 3A", "“Tutorial”"),
          opt("menu3", "B", "Menu 3B", "“Take the tour”"),
          opt("menu3", "C", "Menu 3C", "“How to use the map”")
        ], "My pick: Menu 3A. It's your word, and the shortest, so the top bar folds later on narrow screens.",
          [el("p", { class: "mk-small", text: "All three sit after Contact us, under Help & about in the dropdown, and in the top bar on wide screens." })])
      ]),

      el("section", { class: "mk-topic" }, [
        el("h2", { text: "Tutorial" }),
        el("p", { class: "mk-small", html: '<span class="mk-done">Dec 14:</span> the tutorial now has its own mockup, built on today\u2019s map, with your Dec 14 changes and Tutorial 1 to 3 still open: <a href="https://claude.ai/artifact/SVfv3umaPJRYZgcyuD3mhK" target="_blank" rel="noopener">Tutorial mockup</a>.' }),
        el("p", { class: "mk-quote", text: "“I'd love to replace the static user guide with an interactive tutorial/walkthrough”" }),
        dec("mk-tut-1", "Tutorial 1: how it works", [
          opt("tut1", "A", "Tutorial 1A", "Show and tell: the map dims except one part, a card explains it, and Next moves on."),
          opt("tut1", "B", "Tutorial 1B", "Try it: some cards ask you to do the step (click a group, open the legend) and move on once you do. Next is always there for anyone who'd rather just read.")
        ], "My pick: Tutorial 1B. People learn the map by using it, and nobody gets stuck.",
          [tryBtn("Start the tutorial", function () { tour.start(); })]),
        dec("mk-tut-2", "Tutorial 2: when it's offered", [
          opt("tut2", "A", "Tutorial 2A", "Only from the menu."),
          opt("tut2", "B", "Tutorial 2B", "A small “New here?” card on someone's first visit, with Start and ×. Always in the menu too."),
          opt("tut2", "C", "Tutorial 2C", "It starts by itself on someone's first visit. Always in the menu too.")
        ], "My pick: Tutorial 2B. Newcomers find it, and people who came for one group aren't held up.",
          [tryBtn("Show a first visit", firstVisit)]),
        dec("mk-tut-3", "Tutorial 3: the written guide", [
          opt("tut3", "A", "Tutorial 3A", "The tutorial replaces it: the guide page goes, and its links open the tutorial."),
          opt("tut3", "B", "Tutorial 3B", "Keep the guide as a page to read, linked from the tutorial's last card.")
        ], "My pick: Tutorial 3A. It's what you asked for, and there's one thing to keep up to date.",
          [el("p", { class: "mk-small", html: 'The written guide (<a href="https://claude.ai/artifact/RHWRVKVtdnmt39r1Bfki7V" target="_blank" rel="noopener">Guide draft: How to use the map</a>) isn\u2019t on the map yet, so Tutorial 3A removes nothing people use today. Its \u201CHow to use\u201D link from Guide 2A would become the Tutorial item. The \u201CStart a map for your region\u201D guide stays as it is.' })]),
        el("div", { class: "mk-small" }, [
          el("strong", { text: "The steps, in order:" }),
          el("ol", { class: "mk-list" }, STEPS.map(function (s) { return el("li", { text: s.title }); }))
        ])
      ]),

      // Dec 6: Labels 1-4 (Dec 5) are back. They were still open and should never have been taken out.
      el("section", { class: "mk-topic" }, [
        el("h2", { text: "Names on the map" }),
        el("p", { class: "mk-quote", text: "\u201CAny ideas for making it more readable here?\u201D" }),
        el("p", { class: "mk-small", html: '<span class="mk-done">\u2713 Settled Dec 6:</span> your picks Labels 1A, 2B, 3B and 4C, with your change to 3B: \u201Cthe full name shows when there\u2019s room from zooming in enough\u201D. The map below shows them. The other options stay here to compare.' }),
        dec("mk-labels-1", "Labels 1: a backing behind names", [
          opt("labels1", "A", "Labels 1A", "As now: names sit straight on the map, over lines and logos."),
          opt("labels1", "B", "Labels 1B", "A soft dark pill behind each name, on top of lines and logos, so it always reads.")
        ], "\u2713 Your pick: Labels 1A."),
        dec("mk-labels-2", "Labels 2: when names crowd", [
          opt("labels2", "A", "Labels 2A", "As now: every name shows, even where they overlap."),
          opt("labels2", "B", "Labels 2B", "Where two names would overlap, the bigger group keeps its name (coalitions first). The other name shows as you zoom in.")
        ], "\u2713 Your pick: Labels 2B."),
        dec("mk-labels-3", "Labels 3: long names on phones", [
          opt("labels3", "A", "Labels 3A", "As now: the full name, in lines of about 24 letters."),
          opt("labels3", "B", "Labels 3B", "Two short lines of about 14 letters, the rest trimmed with \u201C\u2026\u201D. The full name comes back once you zoom in enough for it to fit."),
          opt("labels3", "C", "Labels 3C", "One short line, trimmed with \u201C\u2026\u201D."),
          opt("labels3", "D", "Labels 3D", "The group's short name from the map's data (like BCAN or CWA) where it has one: all 8 coalitions and 92 of the 150 groups. The rest get two short lines.")
        ], "\u2713 Your pick: Labels 3B, and the full name shows once you zoom in enough for it to fit.", [
          el("p", { class: "mk-small", text: "A group you tap shows its full name. On a computer, narrow the window to phone width to see this one." })]),
        dec("mk-labels-4", "Labels 4: room between groups on phones", [
          opt("labels4", "A", "Labels 4A", "As now."),
          opt("labels4", "B", "Labels 4B", "Groups spread further apart on phones, so names have room. The map gets bigger, so there's more to pan."),
          opt("labels4", "C", "Labels 4C", "In between: groups get a little more room on phones than now, about half of Labels 4B's.")
        ], "\u2713 Your pick: Labels 4C.", [
          el("p", { class: "mk-small", text: "On a computer, narrow the window to phone width to see this one." }),
          tryBtn("See it on the map", function () { setOpen(false); })])
      ])
    ]);

    var hide = el("button", { type: "button", class: "mk-x", text: "Hide" });
    hide.addEventListener("click", function () { setOpen(false); });
    panel = el("aside", { id: "mk", "aria-label": "Review notes" }, [
      el("div", { class: "mk-top" }, [el("span", { class: "mk-title", text: "Menu, Tutorial, Labels, Profile and Stars: review notes" }), hide]),
      scroll
    ]);
    pill = el("button", { type: "button", id: "mk-pill", text: "Review notes" });
    pill.hidden = true;
    pill.addEventListener("click", function () { setOpen(true); });
    panel.addEventListener("click", function (e) { e.stopPropagation(); });
    document.body.append(panel, pill);
    setOpen(true);
    apply();
    if (/^#mk-/.test(START_HASH)) goTo(START_HASH);
    window.addEventListener("hashchange", function () { if (/^#mk-/.test(location.hash)) goTo(location.hash); });
  }
  function setOpen(open) {
    panel.classList.toggle("shut", !open);
    pill.hidden = open || tour.on;
    document.body.classList.toggle("mk-open", open);
  }
  function goTo(hash) {
    var d = document.getElementById(hash.slice(1));
    if (!d) return;
    setOpen(true);
    setTimeout(function () {
      d.scrollIntoView({ block: "start", behavior: "smooth" });
      d.classList.add("flash");
      setTimeout(function () { d.classList.remove("flash"); }, 1600);
    }, 350);
  }

  // ---------------------------------------------------------------- Menu
  function openMenu() {
    var btn = $(".tab-menu-btn");
    if (!btn || !$(".topbar.fold")) { alertSmall("Narrow the window to phone width to see the dropdown."); return; }
    if (phone()) setOpen(false);
    if (btn.getAttribute("aria-expanded") !== "true") btn.click();
  }
  function alertSmall(text) {
    var n = el("div", { class: "mk-offer", role: "status" }, [el("span", { text: text })]);
    document.body.appendChild(n);
    setTimeout(function () { n.remove(); }, 3200);
  }
  function tutorialItem() {
    var item = $(".tab-tutorial");
    if (!item) {
      var contact = $(".tab-contact");
      if (!contact) return;
      item = el("button", { type: "button", class: "tab tab-tutorial", title: "A quick walk through the map" },
        [el("span", { class: "tab-label" }), el("span", { class: "tab-hint", text: "A quick walk through the map" })]);
      item.addEventListener("click", function () {
        var btn = $(".tab-menu-btn");
        if (btn && btn.getAttribute("aria-expanded") === "true") btn.click();
        tour.start();
      });
      contact.after(item);
    }
    $(".tab-label", item).textContent = LABEL[st.menu3];
    window.dispatchEvent(new Event("resize"));
  }

  // ---------------------------------------------------------------- Tutorial
  function graphBox() {
    var best = null, area = 0;
    document.querySelectorAll("svg").forEach(function (s) {
      var r = s.getBoundingClientRect(); if (r.width * r.height > area) { area = r.width * r.height; best = s; }
    });
    if (!best) return null;
    var r = best.getBoundingClientRect(), d = $(".drawer.open");
    var right = d ? Math.min(r.right, d.getBoundingClientRect().left) : r.right;
    var top = Math.max(r.top, ($(".topbar") || best).getBoundingClientRect().bottom);
    return { left: r.left + 40, top: top + 60, width: right - r.left - 80, height: r.bottom - top - 140 };
  }
  var menuTarget = function () { return $(".topbar.fold") ? $(".tab-menu-btn") : $("#top-tabs"); };
  var STEPS = [
    { title: "Welcome", text: "This map shows climate groups across Massachusetts and how they work together. The tour takes about a minute." },
    { title: "Groups and coalitions", box: graphBox, text: "Each circle is a group. The big colored circles are coalitions, and the lines join each coalition to its member groups." },
    { title: "Open a group", box: graphBox, pass: true, text: "Click any group to see who they are and what they're working on.", doit: "Click a group", done: function () { return !!$(".drawer.open"); } },
    { title: "A group's details", target: function () { return $(".drawer.open"); }, text: "Here's the group's info, with its events, projects and coalitions. Close it with × when you're done.", doit: "Close it with ×", pass: true, done: function () { return !$(".drawer.open"); } },
    { title: "Map legend", target: function () { return $(".map-legend"); }, pass: true, text: "The legend says what the colors and the small dots mean.", doit: "Open the Map legend", done: function () { return !!$(".map-legend.open"); } },
    { title: "Search", target: function () { var i = $('input[placeholder^="Search the map"]'); return i && (i.closest(".search-wrap") || i); }, text: "Find any group, event or project by typing its name." },
    { title: "The menu", target: menuTarget, text: "The other maps, the lists of events, projects and actions, and Help & about are all here." },
    { title: "Add something", target: function () { return $(".fab"); }, text: "Use + to add an event, project or action for your group, or to suggest an edit." },
    { title: "You're set", text: function () { return "Take the tour again any time from “" + LABEL[st.menu3] + "” in the menu, under Help & about." + (st.tut3 === "B" ? " Prefer reading? The full guide is here: How to use the map." : ""); } }
  ];
  var tour = { on: false, i: 0, spot: null, card: null, timer: 0 };
  tour.start = function () {
    $(".mk-offer") && $(".mk-offer").remove();
    if (tour.on) tour.end();
    tour.on = true; tour.i = 0;
    setOpen(false); pill.hidden = true;
    tour.spot = el("div", { class: "mk-spot none" });
    document.body.appendChild(tour.spot);
    tour.show();
    tour.timer = setInterval(tour.tick, 250);
    window.addEventListener("resize", tour.place);
    document.addEventListener("keydown", tour.key);
  };
  tour.key = function (e) { if (e.key === "Escape" && tour.on) { e.stopPropagation(); tour.end(); } };
  tour.end = function () {
    clearInterval(tour.timer);
    window.removeEventListener("resize", tour.place);
    document.removeEventListener("keydown", tour.key);
    tour.spot && tour.spot.remove(); tour.card && tour.card.remove();
    tour.on = false; pill.hidden = false;
  };
  tour.step = function () { return STEPS[tour.i]; };
  tour.rect = function () {
    var s = tour.step();
    if (s.box) return s.box();
    var t = s.target && s.target();
    if (!t) return null;
    var r = t.getBoundingClientRect();
    return r.width ? { left: r.left - 6, top: r.top - 6, width: r.width + 12, height: r.height + 12 } : null;
  };
  tour.show = function () {
    var s = tour.step(), last = tour.i === STEPS.length - 1, trying = st.tut1 === "B" && s.doit;
    tour.card && tour.card.remove();
    var dots = el("div", { class: "mk-dots" }, STEPS.map(function (_, k) { return el("b", { class: k === tour.i ? "on" : "" }); }));
    var x = el("button", { type: "button", class: "mk-card-x", "aria-label": "Close the tutorial", text: "×" });
    x.addEventListener("click", tour.end);
    var back = el("button", { type: "button", class: "mk-b", text: "Back" });
    back.addEventListener("click", function () { tour.go(tour.i - 1); });
    var next = el("button", { type: "button", class: "mk-b main", text: last ? "Done" : tour.i === 0 ? "Start" : "Next" });
    next.addEventListener("click", function () { last ? tour.end() : tour.go(tour.i + 1); });
    tour.card = el("div", { class: "mk-card", role: "dialog", "aria-label": "Tutorial" }, [
      el("div", { class: "mk-card-top" }, [el("span", { text: "Tutorial · " + (tour.i + 1) + " of " + STEPS.length }), x]),
      el("h4", { text: s.title }),
      el("p", { text: typeof s.text === "function" ? s.text() : s.text }),
      trying ? el("div", { class: "mk-doit" }, [el("i"), document.createTextNode(s.doit)]) : null,
      el("div", { class: "mk-card-btns" }, [dots, el("span", {}, [tour.i > 0 ? back : null, next])])
    ]);
    tour.next = next;
    document.body.appendChild(tour.card);
    tour.place();
  };
  tour.go = function (i) {
    if (i < 0 || i >= STEPS.length) return;
    tour.i = i; tour.show();
  };
  tour.tick = function () {
    if (!tour.on) return;
    var s = tour.step();
    if (st.tut1 === "B" && s.doit && s.done && s.done() && !tour.card.dataset.done) {
      tour.card.dataset.done = "1";
      var d = $(".mk-doit", tour.card);
      if (d) d.replaceWith(el("div", { class: "mk-done-msg", text: "✓ Nice." }));
      setTimeout(function () { if (tour.on && tour.step() === s) tour.go(tour.i + 1); }, 700);
    }
    tour.place();
  };
  tour.place = function () {
    if (!tour.on) return;
    var r = tour.rect(), s = tour.step(), spot = tour.spot, card = tour.card;
    spot.classList.toggle("none", !r);
    spot.classList.toggle("pass", !!(r && s.pass));
    if (r) { spot.style.left = r.left + "px"; spot.style.top = r.top + "px"; spot.style.width = r.width + "px"; spot.style.height = r.height + "px"; }
    else { spot.style.left = ""; spot.style.top = ""; spot.style.width = ""; spot.style.height = ""; }
    if (phone()) return; // CSS puts the card at the bottom on phones
    var cw = card.offsetWidth, ch = card.offsetHeight, W = innerWidth, H = innerHeight, left, top;
    if (!r) { left = (W - cw) / 2; top = (H - ch) / 2; }
    else if (r.top + r.height + ch + 16 < H) { left = r.left + r.width / 2 - cw / 2; top = r.top + r.height + 12; }
    else if (r.top - ch - 16 > 0) { left = r.left + r.width / 2 - cw / 2; top = r.top - ch - 12; }
    else if (r.left - cw - 16 > 0) { left = r.left - cw - 12; top = r.top + r.height / 2 - ch / 2; }
    else { left = W - cw - 16; top = H - ch - 16; }
    if (r && r.width > W * 0.6 && r.height > H * 0.5) { left = r.left + 12; top = r.top + r.height - ch - 12; } // the big map area: card in its corner
    card.style.left = Math.max(12, Math.min(W - cw - 12, left)) + "px";
    card.style.top = Math.max(64, Math.min(H - ch - 12, top)) + "px";
  };

  function firstVisit() {
    $(".mk-offer") && $(".mk-offer").remove();
    if (phone()) setOpen(false);
    if (st.tut2 === "A") { alertSmall("With Tutorial 2A, a first visit looks the same as any visit."); return; }
    if (st.tut2 === "C") { tour.start(); return; }
    var go = el("button", { type: "button", class: "go", text: "Start" });
    var no = el("button", { type: "button", class: "no", "aria-label": "No thanks", text: "×" });
    var offer = el("div", { class: "mk-offer", role: "status" }, [el("span", { text: "New here? Take the 1-minute tutorial." }), go, no]);
    go.addEventListener("click", function () { tour.start(); });
    no.addEventListener("click", function () { offer.remove(); });
    document.body.appendChild(offer);
  }

  // ---------------------------------------------------------------- Labels: names readable on phones
  var SVGNS = "http://www.w3.org/2000/svg";
  function wrapWords(text, max) {
    var out = [], cur = "";
    text.split(/\s+/).filter(Boolean).forEach(function (w) {
      if (cur && (cur + " " + w).length > max) { out.push(cur); cur = w; } else cur = cur ? cur + " " + w : w;
    });
    if (cur) out.push(cur);
    return out;
  }
  function cut(lines, n, max) {
    if (lines.length <= n) return lines;
    var keep = lines.slice(0, n), last = keep[n - 1];
    keep[n - 1] = (last.length > max - 1 ? last.slice(0, max - 1) : last) + "\u2026";
    return keep;
  }
  function nameFor(d, full) {
    var name = d.name || "";
    if (full || !phone() || st.labels3 === "A") return wrapWords(name, 24);
    if (st.labels3 === "C") { var one = wrapWords(name, 16); return one.length > 1 ? [one[0] + "\u2026"] : one; }
    if (st.labels3 === "D" && d.abbrev) return [d.abbrev];
    return cut(wrapWords(name, 14), 2, 14);
  }
  function setLines(t, lines) {
    var key = lines.join("\n");
    if (t.dataset.mkKey === key) return;
    t.dataset.mkKey = key;
    while (t.firstChild) t.removeChild(t.firstChild);
    lines.forEach(function (l, i) {
      var ts = document.createElementNS(SVGNS, "tspan");
      ts.setAttribute("x", "0"); ts.setAttribute("dy", i ? "1.15em" : "0"); ts.textContent = l;
      t.appendChild(ts);
    });
  }
  var spreadNow = 0;
  // Dec 6 (Nathan, picking Labels 3B): "but the full name shows when there's room from zooming in enough".
  // Names keep their on-screen size while zooming spreads the bubbles apart, so a short name grows back to the
  // full name once the full name would touch no other bubble or name.
  var fullSize = {};
  function overlaps(a, b) { return a.left < b.right + 2 && a.right > b.left - 2 && a.top < b.bottom + 2 && a.bottom > b.top - 2; }
  function labelsTick() {
    var want = !phone() ? 0 : st.labels4 === "B" ? 28 : st.labels4 === "C" ? 13 : 0;
    if (want !== spreadNow && typeof window.__mkSpread === "function") { spreadNow = want; window.__mkSpread(want); }
    var layer = $("svg g.nodes"); if (!layer) return;
    var lp = !!document.querySelector(".large-print");
    var svgBox = layer.ownerSVGElement.getBoundingClientRect();
    var all = [];
    layer.querySelectorAll(":scope > g.node-coalition, :scope > g.node-org").forEach(function (g) {
      var d = g.__data__, t = g.querySelector(":scope > text.node-name"); if (!d || !t) return;
      var focused = g.classList.contains("selected") || g.classList.contains("focused") || g.classList.contains("member-ring");
      var lines = nameFor(d, focused);
      setLines(t, lines);
      var cs = getComputedStyle(t), op = parseFloat(t.style.opacity || cs.opacity || "1");
      var shown = !lp && cs.display !== "none" && op > 0.05;
      var ring = g.querySelector(":scope > circle.ring");
      all.push({ g: g, t: t, d: d, cs: cs, op: op, shown: shown, focused: focused, lines: lines, ring: ring,
        pri: (focused ? 1e6 : 0) + (d.kind === "coalition" ? 1e5 : 0) + (ring ? ring.r.baseVal.value : 0) });
    });
    // Labels 3B: grow short names back to full names where there's room
    if (phone() && st.labels3 === "B") {
      var onScreen = all.filter(function (x) {
        if (!x.shown) return false;
        var r = x.t.getBoundingClientRect();
        x.r = r;
        return r.width && r.right > svgBox.left && r.left < svgBox.right && r.bottom > svgBox.top && r.top < svgBox.bottom;
      });
      onScreen.forEach(function (x) { x.ringR = x.ring ? x.ring.getBoundingClientRect() : null; });
      onScreen.slice().sort(function (a, b) { return b.pri - a.pri; }).forEach(function (x) {
        var full = wrapWords(x.d.name || "", 24);
        if (x.focused || full.join("\n") === x.lines.join("\n")) return;
        var key = (x.d.name || "") + "|" + x.cs.fontSize, sz = fullSize[key];
        if (!sz) {
          setLines(x.t, full); var fr = x.t.getBoundingClientRect(); setLines(x.t, x.lines);
          sz = fullSize[key] = { w: fr.width, h: fr.height };
        }
        var cx = (x.r.left + x.r.right) / 2;
        var R = { left: cx - sz.w / 2, right: cx + sz.w / 2, top: x.r.top, bottom: x.r.top + sz.h };
        var blocked = onScreen.some(function (o) {
          return o !== x && ((o.ringR && overlaps(R, o.ringR)) || overlaps(R, o.r));
        });
        if (!blocked) { setLines(x.t, full); x.r = R; }
      });
    }
    var cands = [];
    all.forEach(function (x) {
      var g = x.g, t = x.t, cs = x.cs, op = x.op, shown = x.shown;
      var back = g.querySelector(":scope > rect.mk-back");
      if (st.labels1 === "B" && shown) {
        if (!back) { back = document.createElementNS(SVGNS, "rect"); back.setAttribute("class", "mk-back"); g.insertBefore(back, t); }
        var bb = t.getBBox(), fs = parseFloat(cs.fontSize) || 10, px = fs * 0.4, py = fs * 0.12;
        back.setAttribute("x", bb.x - px); back.setAttribute("y", bb.y - py);
        back.setAttribute("width", bb.width + 2 * px); back.setAttribute("height", bb.height + 2 * py);
        back.setAttribute("rx", fs * 0.35);
        back.style.opacity = String(op); back.style.display = "";
      } else if (back) back.style.display = "none";
      if (st.labels2 === "B" && shown) {
        var r = t.getBoundingClientRect();
        if (r.width && r.right > svgBox.left && r.left < svgBox.right && r.bottom > svgBox.top && r.top < svgBox.bottom) {
          cands.push({ g: g, r: r, pri: x.pri });
          return;
        }
      }
      g.classList.remove("mk-cull");
    });
    cands.sort(function (a, b) { return b.pri - a.pri; });
    var placed = [];
    cands.forEach(function (c) {
      var r = c.r, hit = c.pri < 1e6 && placed.some(function (q) { return overlaps(r, q); });
      c.g.classList.toggle("mk-cull", hit);
      if (!hit) placed.push(r);
    });
    namesOnTop(layer, lp);
  }
  // Dec 6 (Nathan, on Labels 1B "The labels are behind some logos"): "Yes" the pill sits on top of logos.
  // Names and their pills are copied into one layer drawn after every bubble, so no logo covers them.
  var TEXT_STYLE = ["font-size", "font-weight", "font-family", "font-style", "letter-spacing", "fill", "stroke", "stroke-width", "stroke-linejoin", "paint-order", "text-anchor", "dominant-baseline"];
  var mirrors = [];
  function namesOnTop(layer, lp) {
    var root = layer.parentNode, top = root.querySelector(":scope > g.mk-names");
    var on = st.labels1 === "B" && !lp;
    layer.classList.toggle("mk-ontop", on);
    if (!on) { if (top) top.remove(); mirrors = []; return; }
    if (!top) { top = document.createElementNS(SVGNS, "g"); top.setAttribute("class", "mk-names"); }
    if (top.previousSibling !== layer) root.insertBefore(top, layer.nextSibling);
    var list = [];
    layer.querySelectorAll(":scope > g.node-coalition, :scope > g.node-org").forEach(function (g) {
      var t = g.querySelector(":scope > text.node-name"), back = g.querySelector(":scope > rect.mk-back");
      if (!t || !back || back.style.display === "none" || g.classList.contains("mk-cull")) return;
      var m = document.createElementNS(SVGNS, "g"), b = back.cloneNode(false), c = t.cloneNode(true), cs = getComputedStyle(t);
      TEXT_STYLE.forEach(function (k) { c.style.setProperty(k, cs.getPropertyValue(k)); });
      c.style.visibility = "visible"; c.style.display = ""; c.style.opacity = back.style.opacity;
      b.style.visibility = "visible";
      m.appendChild(b); m.appendChild(c);
      m.setAttribute("transform", g.getAttribute("transform") || "");
      list.push({ g: g, m: m });
    });
    while (top.firstChild) top.firstChild.remove();
    list.forEach(function (x) { top.appendChild(x.m); });
    mirrors = list;
  }
  (function follow() {
    for (var i = 0; i < mirrors.length; i++) {
      var tr = mirrors[i].g.getAttribute("transform") || "";
      if (mirrors[i].m.getAttribute("transform") !== tr) mirrors[i].m.setAttribute("transform", tr);
    }
    requestAnimationFrame(follow);
  })();
  setInterval(labelsTick, 120);
  window.addEventListener("resize", labelsTick);

  function apply() {
    document.body.classList.toggle("mk-nohint", st.menu2 === "B");
    tutorialItem();
    labelsTick();
  }

  var tries = 0;
  (function wait() {
    if ($(".tab-contact") && document.querySelector("svg")) { build(); return; }
    if (++tries < 200) setTimeout(wait, 100);
  })();
})();
