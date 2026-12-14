/* Mockup only (Dec 6): Edit my profile and favorite stars. Adds its own sections to the review panel;
   it never removes or changes the Menu, Tutorial or Labels decisions. Nothing here is sent anywhere. */
(function () {
  var D = window.MKP_DATA || { groups: [], topics: [] };
  var GROUPS = D.groups.concat(["openthink"]).sort(function (a, b) { return a.localeCompare(b); });
  var st = { profile1: "B", profile2: "A", profile3: "B", stars1: "A", stars2: "B" };
  var signedIn = false;
  var favs = [];
  var prof = { name: "", email: "you@example.org", groups: [], bio: "", skills: [], topics: [] };
  var saved = JSON.parse(JSON.stringify(prof));
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === "text") e.textContent = attrs[k]; else if (k === "html") e.innerHTML = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  var phone = function () { return window.matchMedia("(max-width: 720px)").matches; };
  var reduced = function () { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; };

  // ------------------------------------------------------------ panel sections
  function opt(name, val, code, desc) {
    var input = el("input", { type: "radio", name: "mkp-" + name, value: val });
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
  function hidePanel() { var x = $("#mk .mk-x"); if (x && phone()) x.click(); }

  function sections() {
    return [
      el("section", { class: "mk-topic", id: "mk-profile" }, [
        el("h2", { text: "Edit my profile" }),
        el("p", { class: "mk-quote", text: "“There should be an edit my profile button to the left of the close button, where the user can update their profile. this can include the usual things, like name, email, orgs you're a member of (even though openthink is not in the map, I should be able to choose openthink from autofill when typing it in) bio, skills, topic interests, favorite organizations, etc.”" }),
        el("p", { class: "mk-small", text: "The button sits where you said: left of Close in the signed-in popup. The three decisions are about the form it opens." }),
        tryBtn("Open the signed-in popup", function () { hidePanel(); openPopup(); }),
        dec("mk-profile-1", "Profile 1: where the form opens", [
          opt("profile1", "A", "Profile 1A", "Inside the popup: it grows taller and scrolls, with Back at the top."),
          opt("profile1", "B", "Profile 1B", "Its own panel: slides up to fill a phone screen, or in from the right on a computer.")
        ], "My pick: Profile 1B. Six kinds of fields don't fit a small popup on a phone, and a full panel leaves room to type.",
          [tryBtn("Open the form", function () { hidePanel(); openProfile(); })]),
        dec("mk-profile-2", "Profile 2: how much shows at first", [
          opt("profile2", "A", "Profile 2A", "Everything on one page, in four short sections: You, Your groups, Your interests, Favorites."),
          opt("profile2", "B", "Profile 2B", "Name, email and your groups first. Bio, skills, topics and favorites open under “More about you”.")
        ], "My pick: Profile 2A. Every field is short, and people see at a glance what they can fill in, including the groups they starred."),
        dec("mk-profile-3", "Profile 3: saving", [
          opt("profile3", "A", "Profile 3A", "A Save button at the bottom. Closing with changes not saved asks first."),
          opt("profile3", "B", "Profile 3B", "Saves as you go: a small “Saved” shows by the field you changed. No Save button.")
        ], "My pick: Profile 3B. Nothing typed is ever lost, and it's one less button."),
        el("p", { class: "mk-small", text: "Your groups suggests every group on the map plus openthink as you type, and you can add a group that isn't listed. Topics are the map's 18 topic areas. Email shows the one you sign in with." })
      ]),
      el("section", { class: "mk-topic", id: "mk-stars" }, [
        el("h2", { text: "Favorite stars" }),
        el("p", { class: "mk-quote", text: "“on the right of the name in org detail cards and item detail cards, there should be a star icon where any user can favorite a group (coalitions are groups) or item”" }),
        el("p", { class: "mk-small", text: "Click any group or item on the map: the star sits right of its name in the details. Starred groups show under Favorites in the profile form." }),
        dec("mk-stars-1", "Stars 1: how the star looks", [
          opt("stars1", "A", "Stars 1A", "Just the star: an outline that fills yellow with a small pop when you tap it."),
          opt("stars1", "B", "Stars 1B", "The star in a small pill with a word: “Favorite”, then “Favorited”.")
        ], "My pick: Stars 1A. It's the star icon you described, and long names keep their room."),
        dec("mk-stars-2", "Stars 2: someone who isn't signed in", [
          opt("stars2", "A", "Stars 2A", "Tapping the star opens the sign-in popup with “Sign in to keep your favorites.”"),
          opt("stars2", "B", "Stars 2B", "The star works right away and is kept on this device. Signing in later moves the favorites into your profile.")
        ], "My pick: Stars 2B. You said any user can favorite, and nobody has to sign in first.",
          [tryBtn(signedIn ? "Sign out (in this mockup)" : "Sign in (in this mockup)", toggleSignIn)])
      ])
    ];
  }

  function toggleSignIn(e) {
    signedIn = !signedIn;
    $$(".mk-try").forEach(function (b) { if (/in this mockup/.test(b.textContent)) b.textContent = signedIn ? "Sign out (in this mockup)" : "Sign in (in this mockup)"; });
    toast(signedIn ? "Signed in (mockup only)." : "Signed out (mockup only).");
  }
  function toast(text) {
    var n = el("div", { class: "mk-offer", role: "status" }, [el("span", { text: text })]);
    document.body.appendChild(n);
    setTimeout(function () { n.remove(); }, 2600);
  }

  // ------------------------------------------------------------ the signed-in popup
  var pop;
  function openPopup() {
    closePopup(true);
    var anchor = $(".acct-btn");
    var x = el("button", { type: "button", class: "acct-x", "aria-label": "Close", text: "×" });
    var out = el("button", { type: "button", class: "acct-out", text: "Sign out" });
    var edit = el("button", { type: "button", class: "acct-close mkp-edit", text: "Edit my profile" });
    var shut = el("button", { type: "button", class: "acct-close", text: "Close" });
    pop = el("div", { class: "acct-panel mkp-pop", role: "dialog", "aria-label": "Signed in" }, [
      x,
      el("div", { class: "acct-head acct-done" }, [el("span", { class: "acct-ok", "aria-hidden": "true", text: "✓" }), "You're signed in"]),
      el("p", { class: "acct-email", text: prof.email }),
      el("p", { class: "acct-note", text: "You'll stay signed in on this device for 30 more days." }),
      el("div", { class: "acct-actions" }, [out, el("span", { class: "mkp-right" }, [edit, shut])])
    ]);
    [x, shut, out].forEach(function (b) { b.addEventListener("click", function () { closePopup(); }); });
    edit.addEventListener("click", function () {
      if (st.profile1 === "A") inPopup(); else { closePopup(); openProfile(); }
    });
    document.body.appendChild(pop);
    if (anchor) { var r = anchor.getBoundingClientRect(); pop.style.top = (r.bottom + 8) + "px"; }
    void pop.offsetWidth;
    pop.classList.add("open");
  }
  function closePopup(now) {
    if (!pop) return;
    var p = pop; pop = null;
    p.classList.remove("open");
    if (now || reduced()) p.remove(); else setTimeout(function () { p.remove(); }, 200);
  }
  function inPopup() {
    var back = el("button", { type: "button", class: "mkp-back", text: "‹ Back" });
    back.addEventListener("click", function () { if (!leaveOk()) return; openPopup(); });
    var x = el("button", { type: "button", class: "acct-x", "aria-label": "Close", text: "×" });
    x.addEventListener("click", function () { if (leaveOk()) closePopup(); });
    pop.classList.add("mkp-grow");
    pop.replaceChildren(x, el("div", { class: "mkp-pophead" }, [back, el("span", { class: "acct-head", text: "Your profile" })]), form());
  }

  // ------------------------------------------------------------ the form
  var sheet;
  function openProfile() {
    if (st.profile1 === "A") { openPopup(); inPopup(); return; }
    closeProfile(true);
    var x = el("button", { type: "button", class: "acct-x", "aria-label": "Close", text: "×" });
    x.addEventListener("click", function () { if (leaveOk()) closeProfile(); });
    sheet = el("div", { class: "mkp-sheet", role: "dialog", "aria-label": "Your profile" }, [
      el("div", { class: "mkp-sheet-head" }, [el("span", { class: "mkp-sheet-title", text: "Your profile" }), x]),
      el("div", { class: "mkp-sheet-body" }, [form()])
    ]);
    var shade = el("div", { class: "mkp-shade" });
    shade.addEventListener("click", function () { if (leaveOk()) closeProfile(); });
    document.body.append(shade, sheet);
    void sheet.offsetWidth;
    sheet.classList.add("open"); shade.classList.add("open");
  }
  function closeProfile(now) {
    var s = $(".mkp-sheet"), sh = $(".mkp-shade");
    if (!s) return;
    s.classList.remove("open"); if (sh) sh.classList.remove("open");
    var gone = function () { s.remove(); if (sh) sh.remove(); };
    if (now || reduced()) gone(); else setTimeout(gone, 300);
    sheet = null;
  }
  function dirty() { return st.profile3 === "A" && JSON.stringify(prof) !== JSON.stringify(saved); }
  function leaveOk() {
    if (!dirty()) return true;
    return window.confirm("You have changes that aren't saved. Close without saving?");
  }

  function savedTag(where) {
    if (st.profile3 !== "B") return;
    var t = $(".mkp-saved", where);
    if (!t) return;
    t.classList.remove("show"); void t.offsetWidth; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 1400);
  }
  function field(label, input, hint) {
    var f = el("div", { class: "mkp-field" }, [
      el("div", { class: "mkp-label" }, [el("span", { text: label }), el("span", { class: "mkp-saved", "aria-live": "polite", text: "Saved" })]),
      input, hint ? el("div", { class: "mkp-hint", text: hint }) : null
    ]);
    return f;
  }
  function text(key, ph, multi) {
    var i = el(multi ? "textarea" : "input", multi ? { class: "mkp-in", rows: "3", placeholder: ph } : { class: "mkp-in", type: "text", placeholder: ph });
    i.value = prof[key];
    var h;
    i.addEventListener("input", function () {
      prof[key] = i.value; markDirty();
      clearTimeout(h); h = setTimeout(function () { savedTag(i.parentNode); commit(); }, 600);
    });
    return i;
  }
  function commit() { if (st.profile3 === "B") saved = JSON.parse(JSON.stringify(prof)); }
  function markDirty() { var b = $(".mkp-savebtn"); if (b) b.disabled = !dirty(); }

  // chips with an autofill list
  function chips(key, list, ph, allowNew) {
    var box = el("div", { class: "mkp-chips" });
    var input = el("input", { class: "mkp-chip-in", type: "text", placeholder: ph, "aria-label": ph, autocomplete: "off" });
    var menu = el("div", { class: "mkp-menu", role: "listbox" });
    menu.hidden = true;
    function draw() {
      $$(".mkp-chip", box).forEach(function (c) { c.remove(); });
      prof[key].forEach(function (v) {
        var x = el("button", { type: "button", "aria-label": "Remove " + v, text: "×" });
        x.addEventListener("click", function () { prof[key] = prof[key].filter(function (w) { return w !== v; }); draw(); changed(); });
        box.insertBefore(el("span", { class: "mkp-chip" }, [el("span", { text: v }), x]), input);
      });
    }
    function changed() { markDirty(); savedTag(box.parentNode); commit(); if (key === "favs") favs = prof.favs.slice(); }
    function add(v) {
      v = v.trim(); if (!v || prof[key].indexOf(v) >= 0) return;
      prof[key] = prof[key].concat([v]); input.value = ""; menu.hidden = true; draw(); changed(); input.focus();
    }
    function show() {
      var q = input.value.trim().toLowerCase();
      if (!q || !list) { menu.hidden = true; return; }
      var hits = list.filter(function (g) { return g.toLowerCase().indexOf(q) >= 0 && prof[key].indexOf(g) < 0; })
        .sort(function (a, b) { return a.toLowerCase().indexOf(q) - b.toLowerCase().indexOf(q); }).slice(0, 6);
      menu.replaceChildren();
      hits.forEach(function (g) {
        var o = el("button", { type: "button", class: "mkp-opt", role: "option", text: g });
        o.addEventListener("mousedown", function (e) { e.preventDefault(); add(g); });
        menu.appendChild(o);
      });
      if (allowNew && !hits.some(function (g) { return g.toLowerCase() === q; })) {
        var n = el("button", { type: "button", class: "mkp-opt mkp-new", text: "Add “" + input.value.trim() + "”" });
        n.addEventListener("mousedown", function (e) { e.preventDefault(); add(input.value); });
        menu.appendChild(n);
      }
      menu.hidden = !menu.children.length;
    }
    input.addEventListener("input", show);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); var f = $(".mkp-opt", menu); if (f && !menu.hidden) f.dispatchEvent(new MouseEvent("mousedown")); else if (allowNew || !list) add(input.value); }
      if (e.key === "Escape") menu.hidden = true;
    });
    input.addEventListener("blur", function () { setTimeout(function () { menu.hidden = true; }, 120); });
    box.appendChild(input);
    draw();
    return el("div", { class: "mkp-chipwrap" }, [box, menu]);
  }
  function topicPicker() {
    var wrap = el("div", { class: "mkp-topics" });
    D.topics.forEach(function (t) {
      var b = el("button", { type: "button", class: "mkp-topic", "aria-pressed": String(prof.topics.indexOf(t) >= 0), text: t });
      b.addEventListener("click", function () {
        var on = prof.topics.indexOf(t) >= 0;
        prof.topics = on ? prof.topics.filter(function (w) { return w !== t; }) : prof.topics.concat([t]);
        b.setAttribute("aria-pressed", String(!on)); markDirty(); savedTag(wrap.parentNode); commit();
      });
      wrap.appendChild(b);
    });
    return wrap;
  }

  function form() {
    prof.favs = favs.slice();
    var email = el("input", { class: "mkp-in", type: "email", value: prof.email, readonly: "readonly" });
    var you = [
      field("Name", text("name", "Your name")),
      field("Email", email, "The email you sign in with."),
    ];
    var groups = [field("Groups you're a member of", chips("groups", GROUPS, "Type a group's name", true), "Groups on the map, plus openthink. You can add one that isn't listed.")];
    var more = [
      field("Bio", text("bio", "A few lines about you", true)),
      field("Skills", chips("skills", null, "Type a skill and press Enter", true)),
      field("Topic interests", topicPicker()),
      field("Favorite organizations", chips("favs", GROUPS, "Type a group's name", false), "Tap the star next to a group's name on the map to add it here.")
    ];
    var body = el("div", { class: "mkp-form" });
    if (st.profile2 === "A") {
      body.append(el("h4", { class: "mkp-sec", text: "You" }));
      you.forEach(function (f) { body.appendChild(f); });
      body.append(el("h4", { class: "mkp-sec", text: "Your groups" }));
      groups.forEach(function (f) { body.appendChild(f); });
      body.append(el("h4", { class: "mkp-sec", text: "Your interests" }), more[0], more[1], more[2]);
      body.append(el("h4", { class: "mkp-sec", text: "Favorites" }), more[3]);
    } else {
      you.concat(groups).forEach(function (f) { body.appendChild(f); });
      var det = el("details", { class: "mkp-more" }, [el("summary", { text: "More about you" })]);
      more.forEach(function (f) { det.appendChild(f); });
      body.appendChild(det);
    }
    if (st.profile3 === "A") {
      var save = el("button", { type: "button", class: "acct-send mkp-savebtn", text: "Save" });
      save.disabled = true;
      save.addEventListener("click", function () { saved = JSON.parse(JSON.stringify(prof)); save.disabled = true; toast("Saved"); });
      body.appendChild(el("div", { class: "mkp-foot" }, [save]));
    } else {
      body.appendChild(el("p", { class: "mkp-hint mkp-auto", text: "Changes save as you go." }));
    }
    return body;
  }

  // ------------------------------------------------------------ stars on detail cards
  function nameOf(h) { return (h.firstChild && h.firstChild.nodeType === 3 ? h.firstChild.nodeValue : h.textContent).trim(); }
  function starFor(h) {
    var name = nameOf(h);
    var on = favs.indexOf(name) >= 0;
    var b = el("button", { type: "button", class: "mkp-star" + (st.stars1 === "B" ? " pill" : "") + (on ? " on" : ""), "aria-pressed": String(on), "aria-label": (on ? "Remove " : "Add ") + name + (on ? " from favorites" : " to favorites"), title: on ? "In your favorites" : "Add to favorites" });
    b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17.2 6.6 20.1l1-6.1L3.2 9.7l6.1-.9z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>' +
      (st.stars1 === "B" ? '<span class="mkp-star-word">' + (on ? "Favorited" : "Favorite") + "</span>" : "");
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      if (!signedIn && st.stars2 === "A") { askSignIn(); return; }
      var now = favs.indexOf(name) < 0;
      favs = now ? favs.concat([name]) : favs.filter(function (w) { return w !== name; });
      prof.favs = favs.slice();
      refreshStars();
      if (now && !reduced()) { var s = $$(".mkp-star").filter(function (x) { return x._name === name; }); s.forEach(function (x) { x.classList.remove("pop"); void x.offsetWidth; x.classList.add("pop"); }); }
      if (now && !signedIn && st.stars2 === "B") toast("Saved on this device. Sign in to keep it in your profile.");
    });
    b._name = name;
    return b;
  }
  function askSignIn() {
    var btn = $(".acct-btn");
    if (btn && btn.getAttribute("aria-expanded") !== "true") btn.click();
    setTimeout(function () {
      var p = $(".acct-panel:not(.mkp-pop)");
      if (p && !$(".mkp-ask", p)) p.insertBefore(el("p", { class: "acct-heads mkp-ask", text: "Sign in to keep your favorites." }), p.children[1] || null);
    }, 30);
  }
  function headings() {
    return $$(".drawer .title-row h2, .drawer .item-head > h2, .detail-card > h3").filter(function (h) { return !h.closest(".land-card"); });
  }
  function refreshStars() {
    headings().forEach(function (h) {
      var old = $(".mkp-star", h); if (old) old.remove();
      h.classList.add("mkp-hasstar");
      h.appendChild(starFor(h));
    });
  }
  var mo = new MutationObserver(function () {
    var need = headings().some(function (h) { return !$(".mkp-star", h); });
    if (need) refreshStars();
  });

  function apply() {
    refreshStars();
    if (sheet || $(".mkp-sheet")) { closeProfile(true); openProfile(); }
    else if (pop && pop.classList.contains("mkp-grow")) inPopup();
  }

  // ------------------------------------------------------------ wire in
  var tries = 0;
  (function wait() {
    var scroll = $("#mk .mk-scroll");
    if (scroll) {
      sections().forEach(function (s) { scroll.appendChild(s); });
      mo.observe(document.body, { childList: true, subtree: true });
      refreshStars();
      if (/^#mk-(profile|stars)/.test(window.__mkStartHash || "")) {
        var d = document.getElementById(window.__mkStartHash.slice(1));
        if (d) setTimeout(function () { d.scrollIntoView({ block: "start", behavior: "smooth" }); d.classList.add("flash"); setTimeout(function () { d.classList.remove("flash"); }, 1600); }, 450);
      }
      return;
    }
    if (++tries < 300) setTimeout(wait, 100);
  })();
})();
