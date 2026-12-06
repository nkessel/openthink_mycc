/* Mockup only (Dec 6): the "Mapart" (About page sketch) and "Add" (Add to the map) options, on a copy of the real
   About page. Not part of the site. */
(function () {
  var START_HASH = location.hash;
  var PICKS = { mapart1: "A", mapart2: "A", add1: "A" };
  var st = Object.assign({}, PICKS);
  var CODE = { mapart1: "Mapart 1", mapart2: "Mapart 2", add1: "Add 1" };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var phone = function () { return window.matchMedia("(max-width: 720px)").matches; };
  var NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === "text") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }

  /* ---------- the sketch ---------- */
  var svg, hubs = [], kids = [], hublines = [];
  function num(e, a) { return parseFloat(e.getAttribute(a)); }
  function readSketch() {
    if (svg) return true;
    svg = document.querySelector(".hero .net");
    if (!svg) return false;
    var circles = [].slice.call(svg.querySelectorAll("circle"));
    circles.forEach(function (c) {
      c.style.transformBox = "fill-box"; c.style.transformOrigin = "center";
      var o = { el: c, x: num(c, "cx"), y: num(c, "cy"), dx: 0, dy: 0, vx: 0, vy: 0 };
      if (num(c, "r") > 5) hubs.push(o); else kids.push(o);
    });
    var near = function (list, x, y) { for (var i = 0; i < list.length; i++) if (Math.abs(list[i].x - x) < 0.2 && Math.abs(list[i].y - y) < 0.2) return list[i]; return null; };
    [].slice.call(svg.querySelectorAll("line")).forEach(function (l) {
      var a = { x: num(l, "x1"), y: num(l, "y1") }, b = { x: num(l, "x2"), y: num(l, "y2") };
      if (l.classList.contains("hubline")) { hublines.push({ el: l, a: near(hubs, a.x, a.y), b: near(hubs, b.x, b.y) }); return; }
      var k = near(kids, a.x, a.y), h = near(hubs, b.x, b.y);
      if (!k || !h) return;
      // drawn from the hub out to the dot, so it can grow outward (looks the same as before)
      l.setAttribute("x1", h.x); l.setAttribute("y1", h.y); l.setAttribute("x2", k.x); l.setAttribute("y2", k.y);
      k.line = l; k.hub = h;
    });
    svg.style.opacity = "1";
    return true;
  }

  var running = [];
  function stopAll() {
    running.forEach(function (a) { a.cancel(); }); running = [];
    if (svg) svg.getAnimations && svg.getAnimations().forEach(function (a) { a.cancel(); });
  }
  function anim(e, frames, opts) { var a = e.animate(frames, opts); running.push(a); return a; }

  // Mapart 1: when the page opens
  function playLoad() {
    stopAll();
    resetHover();
    if (reduce || st.mapart1 === "C") return;
    if (st.mapart1 === "B") {
      anim(svg, [{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "none" }], { duration: 700, easing: "cubic-bezier(.2,.9,.3,1)", fill: "backwards" });
      return;
    }
    // 1A: like the loading screen: the coalitions pop in, then their groups bud off them and the lines draw out
    hubs.forEach(function (h, i) {
      anim(h.el, [{ transform: "scale(0)" }, { transform: "scale(1.3)", offset: 0.7 }, { transform: "scale(1)" }],
        { duration: 460, delay: i * 90, easing: "ease-out", fill: "backwards" });
    });
    hublines.forEach(function (l) {
      anim(l.el, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 520, fill: "backwards" });
    });
    kids.forEach(function (k, j) {
      if (!k.hub) return;
      var d = 640 + (hubs.indexOf(k.hub) * 70) + (j % 7) * 40;
      k.line.setAttribute("pathLength", "1");
      anim(k.line, [{ strokeDasharray: "1 1", strokeDashoffset: 1 }, { strokeDasharray: "1 1", strokeDashoffset: 0 }],
        { duration: 520, delay: d, easing: "cubic-bezier(.2,.9,.3,1)", fill: "backwards" });
      anim(k.el, [{ transform: "translate(" + (k.hub.x - k.x) + "px," + (k.hub.y - k.y) + "px) scale(.3)", opacity: 0 },
        { transform: "translate(0,0) scale(1)", opacity: 1 }],
        { duration: 520, delay: d, easing: "cubic-bezier(.2,.9,.3,1)", fill: "backwards" });
    });
  }

  // Mapart 2: when the pointer is over it (a tap on phones)
  var focusHub = null, pointer = null, raf = 0, tapTimer = 0;
  function toSvg(e) {
    var m = svg.getScreenCTM(); if (!m) return null;
    var p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    return p.matrixTransform(m.inverse());
  }
  function resetHover() {
    focusHub = null; pointer = null;
    hubs.concat(kids).forEach(function (o) { o.el.style.opacity = ""; o.el.style.transform = ""; o.el.style.transition = ""; o.dx = o.dy = o.vx = o.vy = 0; place(o); });
    kids.forEach(function (k) { if (k.line) { k.line.style.stroke = ""; k.line.style.strokeOpacity = ""; k.line.style.strokeWidth = ""; } });
    hublines.forEach(function (l) { l.el.style.opacity = ""; });
    if (svg) { svg.style.transform = ""; svg.classList.remove("mk-tilt"); }
    cancelAnimationFrame(raf); raf = 0;
    syncLines();
  }
  function setFocus(h) {
    if (h === focusHub) return;
    focusHub = h;
    var grow = !reduce;
    hubs.forEach(function (o) {
      o.el.style.transition = "transform .25s ease, opacity .25s ease";
      o.el.style.opacity = !h || o === h ? "" : ".35";
      o.el.style.transform = grow && o === h ? "scale(1.3)" : "";
    });
    kids.forEach(function (k) {
      var mine = h && k.hub === h;
      k.el.style.transition = "transform .25s ease, opacity .25s ease";
      k.el.style.opacity = !h || mine ? "" : ".3";
      k.el.style.transform = grow && mine ? "scale(1.6)" : "";
      if (k.line) {
        k.line.style.stroke = mine ? getComputedStyle(h.el).fill : "";
        k.line.style.strokeOpacity = mine ? ".9" : !h ? "" : ".35";
        k.line.style.strokeWidth = mine ? "1.4" : "";
      }
    });
    hublines.forEach(function (l) { l.el.style.opacity = !h || l.a === h || l.b === h ? "" : ".3"; });
  }
  function place(o) { o.el.setAttribute("cx", (o.x + o.dx).toFixed(1)); o.el.setAttribute("cy", (o.y + o.dy).toFixed(1)); }
  function syncLines() {
    kids.forEach(function (k) {
      if (!k.line) return;
      k.line.setAttribute("x1", (k.hub.x + k.hub.dx).toFixed(1)); k.line.setAttribute("y1", (k.hub.y + k.hub.dy).toFixed(1));
      k.line.setAttribute("x2", (k.x + k.dx).toFixed(1)); k.line.setAttribute("y2", (k.y + k.dy).toFixed(1));
    });
    hublines.forEach(function (l) {
      if (!l.a || !l.b) return;
      l.el.setAttribute("x1", (l.a.x + l.a.dx).toFixed(1)); l.el.setAttribute("y1", (l.a.y + l.a.dy).toFixed(1));
      l.el.setAttribute("x2", (l.b.x + l.b.dx).toFixed(1)); l.el.setAttribute("y2", (l.b.y + l.b.dy).toFixed(1));
    });
  }
  // 2B: the dots near the pointer drift away from it, and spring back when it leaves
  function step() {
    var moving = false;
    hubs.concat(kids).forEach(function (o) {
      var tx = 0, ty = 0;
      if (pointer) {
        var ax = o.x - pointer.x, ay = o.y - pointer.y, d = Math.sqrt(ax * ax + ay * ay) || 1, reach = 80;
        if (d < reach) { var push = (1 - d / reach) * (hubs.indexOf(o) >= 0 ? 8 : 16); tx = ax / d * push; ty = ay / d * push; }
      }
      o.vx = (o.vx + (tx - o.dx) * 0.16) * 0.72; o.vy = (o.vy + (ty - o.dy) * 0.16) * 0.72;
      o.dx += o.vx; o.dy += o.vy;
      if (Math.abs(o.vx) + Math.abs(o.vy) + Math.abs(tx - o.dx) + Math.abs(ty - o.dy) > 0.02) moving = true;
      place(o);
    });
    syncLines();
    raf = moving || pointer ? requestAnimationFrame(step) : 0;
  }
  function onMove(e) {
    var p = toSvg(e); if (!p) return;
    if (st.mapart2 === "A") {
      var best = null, bd = Infinity;
      hubs.forEach(function (h) { var d = Math.hypot(h.x - p.x, h.y - p.y); if (d < bd) { bd = d; best = h; } });
      setFocus(best);
    } else if (st.mapart2 === "B" && !reduce) {
      pointer = p; if (!raf) raf = requestAnimationFrame(step);
    } else if (st.mapart2 === "C" && !reduce) {
      var r = svg.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width - 0.5, fy = (e.clientY - r.top) / r.height - 0.5;
      svg.classList.add("mk-tilt");
      svg.style.transform = "perspective(700px) rotateY(" + (fx * 12).toFixed(2) + "deg) rotateX(" + (-fy * 12).toFixed(2) + "deg)";
    }
  }
  function onLeave() {
    if (st.mapart2 === "A") setFocus(null);
    else if (st.mapart2 === "B") { pointer = null; if (!raf) raf = requestAnimationFrame(step); }
    else if (st.mapart2 === "C") svg.style.transform = "";
  }
  function wireHover() {
    svg.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" || e.pointerType === "pen") onMove(e); });
    svg.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse" || e.pointerType === "pen") onLeave(); });
    // phones: a tap does the same for a moment
    svg.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "touch") return;
      onMove(e); clearTimeout(tapTimer); tapTimer = setTimeout(onLeave, 1400);
    });
  }
  function applyHoverClass() { svg.classList.toggle("mk-live", st.mapart2 !== "D"); }

  /* ---------- Add 1: the card ---------- */
  var card, cardBtn, chooser;
  var KINDS = [
    ["org", "Add or update an organization", "Fill in what's missing or out of date"],
    ["event", "Add or edit an event", "Public events"],
    ["project", "Add or edit a project", "Projects that need help"],
    ["action", "Add or edit an action or volunteer opportunity", "Ways for people to help"]
  ];
  function readCard() {
    if (card) return true;
    var h3 = [].slice.call(document.querySelectorAll("#get-involved h3")).find(function (h) { return /Add or update your group/.test(h.textContent); });
    if (!h3) return false;
    card = h3.closest("article");
    h3.textContent = "Add information to the map";
    cardBtn = card.querySelector(".way-btn a");
    if (!cardBtn) return false;
    cardBtn.textContent = "Add to the map";
    chooser = el("div", { class: "mk-choose", id: "mk-chooser" });
    KINDS.forEach(function (k) {
      chooser.appendChild(el("a", { href: "map.html?mkadd=" + k[0] }, [el("span", { text: k[1] }), el("small", { text: k[2] })]));
    });
    card.querySelector(".way-btn").after(chooser);
    cardBtn.addEventListener("click", function (e) {
      if (st.add1 !== "B") return;
      e.preventDefault();
      var on = !chooser.classList.contains("on");
      chooser.classList.toggle("on", on);
      cardBtn.setAttribute("aria-expanded", String(on));
    });
    return true;
  }
  function applyAdd() {
    if (!cardBtn) return;
    cardBtn.removeAttribute("target");
    cardBtn.href = st.add1 === "A" ? "map.html?mkadd=menu" : st.add1 === "C" ? "map.html?mkadd=tip" : "#mk-chooser";
    if (st.add1 === "B") cardBtn.setAttribute("aria-expanded", "false"); else cardBtn.removeAttribute("aria-expanded");
    chooser.classList.remove("on");
  }

  /* ---------- the review panel ---------- */
  var panel, pill, picksBox;
  function picksText() { return Object.keys(CODE).map(function (k) { return CODE[k] + st[k]; }).join(", "); }
  function opt(name, val, desc) {
    var input = el("input", { type: "radio", name: name, value: val });
    if (st[name] === val) input.checked = true;
    input.addEventListener("change", function () { st[name] = val; apply(name); });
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
    b.addEventListener("click", function (e) { e.stopPropagation(); fn(); });
    return b;
  }
  function show(target, then) {
    return function () {
      if (phone()) setOpen(false);
      var t = document.querySelector(target);
      if (t) t.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      if (then) setTimeout(then, reduce ? 0 : 450);
    };
  }

  function build() {
    if (!readSketch() || !readCard()) return false;
    wireHover();

    var note = el("textarea", { class: "mk-note-in", placeholder: "Anything else? (optional)", "aria-label": "Anything else? (optional)" });
    picksBox = el("div", { class: "mk-picks", "aria-label": "Your picks" });
    var sendBtn = el("button", { type: "button", class: "mk-sendbtn", text: "Send my picks to Claude" });
    sendBtn.hidden = true;
    var sent = el("p", { class: "mk-sent", role: "status" });
    if (window.claude && window.claude.use) {
      window.claude.use("room").then(async function (room) {
        var can = await (room && room.canSendToClaudeSession ? room.canSendToClaudeSession().catch(function () { return "off"; }) : "off");
        sendBtn.hidden = can !== "available";
        var deliver = "userActivation" in MessageEvent.prototype ? "send" : "stage";
        sendBtn.onclick = function () {
          sent.textContent = "";
          room.sendToClaudeSession({ choice: picksText(), note: note.value.trim() }, { deliver: deliver })
            .then(function () { sent.textContent = "Check the channel."; })
            .catch(function () { sent.textContent = "This may not have reached Claude."; });
        };
      }).catch(function () {});
    }

    var scroll = el("div", { class: "mk-scroll" }, [
      el("p", { class: "mk-intro", text: "A copy of today's About page, built from its real code. Pick an option to see it. Nothing here is live." }),
      el("nav", { class: "mk-nav mk-small" }, [
        ["mk-mapart-1", "Mapart 1"], ["mk-mapart-2", "Mapart 2"], ["mk-add-1", "Add 1"], ["mk-send", "Send picks"]
      ].map(function (x) { var a = el("a", { href: "#" + x[0], text: x[1] }); a.addEventListener("click", function (e) { e.preventDefault(); goTo("#" + x[0]); }); return a; })),

      el("section", { class: "mk-topic" }, [
        el("h2", { text: "Mapart: the sketch beside the title" }),
        el("p", { class: "mk-quote", text: "“for the simple map animation to the right of the title of the about section, can we make it a tad animated at all? just it growing like on the load screen, and maybe some simple response to a hover-over so it looks responsive? pls mock up a few options”" }),
        dec("mk-mapart-1", "Mapart 1: when the page opens", [
          opt("mapart1", "A", "It grows like the loading screen: the coalition dots pop in, then their groups bud out along new lines (about 2 seconds)."),
          opt("mapart1", "B", "The whole sketch fades in and grows a little (under a second)."),
          opt("mapart1", "C", "As now: no animation.")
        ], "My pick: Mapart 1A. It's the growing you asked for, and it ties the About page to the map's own loading screen.", [
          tryBtn("Play it again", show(".hero .net", playLoad))]),
        dec("mk-mapart-2", "Mapart 2: when the pointer is over it", [
          opt("mapart2", "A", "The coalition nearest the pointer and its groups light up and grow a little; the rest fade back."),
          opt("mapart2", "B", "The dots near the pointer drift away from it, then spring back."),
          opt("mapart2", "C", "The sketch tilts a little toward the pointer."),
          opt("mapart2", "D", "As now: nothing happens.")
        ], "My pick: Mapart 2A. It responds right away and shows what the map is about: groups clustered around their coalitions.", [
          el("p", { class: "mk-small", text: "On phones, a tap on the sketch does the same for a moment. With Reduce motion on, the page doesn't animate on load, 2A only changes colors, and 2B and 2C stay still." }),
          tryBtn("Show the sketch", show(".hero .net"))])
      ]),

      el("section", { class: "mk-topic" }, [
        el("h2", { text: "Add: “Add to the map”" }),
        el("p", { class: "mk-quote", text: "“it would be nice for there to be an \"add to the map\" button instead of \"open the map\" - can we ideate how to do this? so the section can say \"Add information to the map\"”" }),
        dec("mk-add-1", "Add 1: what “Add to the map” does", [
          opt("add1", "A", "Opens the map with its + menu already open (add or update an organization, event, project or action)."),
          opt("add1", "B", "Opens a short list right on the card, with the same four choices; each one opens the map straight to that form."),
          opt("add1", "C", "Opens the map with the + button pulsing and a tip beside it, “Press + to add a group, event, project or action”, so people learn where it is.")
        ], "My pick: Add 1A. One button, and it lands on the same + menu people will use on the map later.", [
          el("p", { class: "mk-small", text: "The card's title is your “Add information to the map”. Its text is unchanged. The map's forms ask people to sign in first, as they do today. The tip's wording in 1C is mine. On the map, use your browser's back button to return here." }),
          tryBtn("Show the card", show("#get-involved .way-btn a"))])
      ]),

      el("section", { class: "mk-send", id: "mk-send" }, [
        el("h2", { text: "Your picks" }),
        el("p", { class: "mk-small", text: "These follow what you pick above. You can reply “Mapart: OK” or “Add: OK” to take my picks, or copy this:" }),
        picksBox, note, sendBtn, sent
      ])
    ]);

    var hide = el("button", { type: "button", class: "mk-x", text: "Hide" });
    hide.addEventListener("click", function () { setOpen(false); });
    panel = el("aside", { id: "mk", "aria-label": "Review notes" }, [
      el("div", { class: "mk-top" }, [el("span", { class: "mk-title", text: "Mapart and Add: review notes" }), hide]),
      scroll
    ]);
    pill = el("button", { type: "button", id: "mk-pill", text: "Review notes" });
    pill.hidden = true;
    pill.addEventListener("click", function () { setOpen(true); });
    document.body.append(panel, pill);
    setOpen(!phone() || /^#mk-/.test(START_HASH));
    picksBox.textContent = picksText();
    applyHoverClass(); applyAdd(); playLoad();
    if (/^#mk-/.test(START_HASH)) goTo(START_HASH);
    window.addEventListener("hashchange", function () { if (/^#mk-/.test(location.hash)) goTo(location.hash); });
    return true;
  }
  function apply(name) {
    picksBox.textContent = picksText();
    if (name === "mapart1") playLoad();
    if (name === "mapart2") { resetHover(); applyHoverClass(); }
    if (name === "add1") applyAdd();
  }
  function setOpen(open) {
    panel.classList.toggle("shut", !open);
    pill.hidden = open;
    document.body.classList.toggle("mk-open", open);
  }
  function goTo(hash) {
    var d = document.getElementById(hash.slice(1));
    if (!d) return;
    setOpen(true);
    setTimeout(function () {
      d.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
      d.classList.add("flash");
      setTimeout(function () { d.classList.remove("flash"); }, 1600);
    }, 350);
  }
  var tries = 0;
  (function wait() { if (build() === true) return; if (++tries < 80) setTimeout(wait, 100); })();
})();
