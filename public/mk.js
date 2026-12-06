/* Mockup only (Dec 6): the review panel for the "Details" mockup (group details and the hover preview). Not part of the map. */
(function () {
  var START_HASH = location.hash; // the map clears the address's #part as it starts, so keep it
  var PICKS = { where1: "A", statewide1: "C", layout1: "C", topics1: "A", updated1: "B", hover1: "B", hover2: "C" };
  var st = Object.assign({}, PICKS);
  var CODE = { where1: "Where 1", statewide1: "Statewide 1", layout1: "Layout 1", topics1: "Topics 1", updated1: "Updated 1", hover1: "Hover 1", hover2: "Hover 2" };
  window.__mk = st;
  window.__mkV = 1;
  var phone = function () { return window.matchMedia("(max-width: 720px)").matches; };
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === "text") e.textContent = attrs[k]; else if (k === "html") e.innerHTML = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function opt(name, val, desc) {
    var input = el("input", { type: "radio", name: name, value: val });
    if (st[name] === val) input.checked = true;
    input.addEventListener("change", function () { st[name] = val; apply(); });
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
  function openGroup(id) {
    return function () {
      if (phone()) setOpen(false);
      window.__mkUnhover && window.__mkUnhover();
      window.__mkOpen && window.__mkOpen(id);
    };
  }
  function hover(id) {
    return function () {
      if (phone()) setOpen(false);
      var x = phone() ? 12 : Math.max(20, window.innerWidth / 2 - 340), y = phone() ? 120 : 160;
      window.__mkHover && window.__mkHover(id, x, y);
    };
  }
  var groups = function () {
    return el("div", { class: "mk-row" }, [
      tryBtn("Statewide group", openGroup("massachusetts_interfaith_power_and_light")),
      tryBtn("Regional group", openGroup("climate_action_now_western_ma")),
      tryBtn("Town group", openGroup("sustainable_milton")),
      tryBtn("Coalition", openGroup("mpf"))
    ]);
  };

  var panel, pill, picksBox;
  function picksText() {
    return "Details: " + Object.keys(CODE).map(function (k) { return CODE[k] + st[k]; }).join(", ");
  }
  function build() {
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
      el("p", { class: "mk-intro", text: "A copy of today's map, built from its real code, with the group details and the hover preview open to change. Pick an option to see it. Nothing here is live." }),
      el("p", { class: "mk-small", text: "Already live: no “Connections” header, no 1-4 scores, no “Unknown” type. Open a group to see the options on it:" }),
      groups(),
      el("nav", { class: "mk-nav mk-small" }, [
        ["mk-where-1", "Where 1"], ["mk-statewide-1", "Statewide 1"], ["mk-layout-1", "Layout 1"], ["mk-topics-1", "Topics 1"],
        ["mk-updated-1", "Updated 1"], ["mk-hover-1", "Hover 1"], ["mk-hover-2", "Hover 2"], ["mk-send", "Send picks"]
      ].map(function (x) { var a = el("a", { href: "#" + x[0], text: x[1] }); a.addEventListener("click", function (e) { e.preventDefault(); goTo("#" + x[0]); }); return a; })),

      el("section", { class: "mk-topic" }, [
        el("h2", { text: "Where they are" }),
        el("p", { class: "mk-quote", text: "“in the org detail view, it should say their location before the locate on the map button, and the locate on the map button can be more subtle.”" }),
        dec("mk-where-1", "Where 1: their place and the map button", [
          opt("where1", "A", "Their place on its own line under the name, then a small “Show on geographic map” link at the end of the line."),
          opt("where1", "B", "Their place on its own line, with a small round map-pin button at the right end."),
          opt("where1", "C", "Their place on its own line, with the button under it as plain link-colored text, no outline."),
          opt("where1", "D", "As now: the place in the gray line under the name, and an outlined button.")
        ], "My pick: Where 1A. The place reads first, and the map is one tap away without looking like the main thing to do.", [
          el("p", { class: "mk-small", text: "With 1A to 1C, the “Geographic focus” row in the details goes, since it would say the same thing. For the 35 groups with no area listed, this copy shows the town nearest their pin." })]),
        el("p", { class: "mk-quote", text: "“the “statewide” group tag in the detail view isn't super clear-- ideate how to make it more obvious for new map users”" }),
        dec("mk-statewide-1", "Statewide 1: making “statewide” obvious", [
          opt("statewide1", "A", "The words “All of Massachusetts” in place of “Statewide”."),
          opt("statewide1", "B", "A tiny outline of Massachusetts beside it: filled in green for statewide groups, with a dot at their spot for local ones. The word stays “Statewide”."),
          opt("statewide1", "C", "The tiny outline and the words “All of Massachusetts” together."),
          opt("statewide1", "D", "As now: “Statewide”.")
        ], "My pick: Statewide 1C. The filled-in state shows it at a glance, and the words say it plainly to someone new.", [
          el("p", { class: "mk-small", text: "Try the statewide group, then the town group, to compare the outline." }),
          tryBtn("Statewide group", openGroup("massachusetts_interfaith_power_and_light"))])
      ]),

      el("section", { class: "mk-topic" }, [
        el("h2", { text: "One view" }),
        el("p", { class: "mk-quote", text: "“we should mock up a variety of ideas to unify the org detail view, since users don't know to click the activity tab to see the items.”" }),
        dec("mk-layout-1", "Layout 1: finding a group's items", [
          opt("layout1", "A", "One page, no tabs: the description, then Activity (its events, projects and actions), Topics, Details and Coalitions, in one scroll."),
          opt("layout1", "B", "Keep the tabs, and add “What they're doing” to About: the next three items, then “See all 8 in Activity”."),
          opt("layout1", "C", "One page like 1A, plus a row of jump links with counts (Activity 8, Topics 6, Details, Coalitions 3) that stays at the top as you scroll and shows where you are."),
          opt("layout1", "D", "As now: About, Activity and Topics tabs.")
        ], "My pick: Layout 1C. Everything is in one scroll, and the jump links show right away how many items there are and take you to them.", [
          el("p", { class: "mk-small", text: "On one page, the description shows once (the “Description” row under Details goes)." }),
          tryBtn("Regional group", openGroup("climate_action_now_western_ma"))])
      ]),

      el("section", { class: "mk-topic" }, [
        el("h2", { text: "Topics" }),
        el("p", { class: "mk-quote", text: "“the topics section in detail view could be a lot more clear”" }),
        dec("mk-topics-1", "Topics 1: how a group's topics show", [
          opt("topics1", "A", "A chip for each topic with how many of their items are on it, most first. Tap a chip to see those items under it."),
          opt("topics1", "B", "The chips grouped under their area (like Energy or Justice), with the same counts and tap to see items."),
          opt("topics1", "C", "One sentence first (“Mostly works on …”, their top three), then the chips from 1A."),
          opt("topics1", "D", "As now: a note about the topic list, then each topic with its items listed under it.")
        ], "My pick: Topics 1A. You see all their topics in one glance, and the counts show what they work on most.", [
          el("p", { class: "mk-small", text: "With Layout 1D or 1B, open the Topics tab to see these." }),
          tryBtn("Statewide group", openGroup("massachusetts_interfaith_power_and_light"))])
      ]),

      el("section", { class: "mk-topic" }, [
        el("h2", { text: "Last updated" }),
        el("p", { class: "mk-quote", text: "“the last updated can show in the org detail view mockups?”" }),
        dec("mk-updated-1", "Updated 1: where “last updated” goes", [
          opt("updated1", "A", "As now: a box beside the Coalitions count (“2mo ago”)."),
          opt("updated1", "B", "A quiet line at the bottom, “Last updated Sep 25, 2026”, beside “Update this organization's info”. The two boxes go; the coalitions count is on the Coalitions list."),
          opt("updated1", "C", "In the place line under the name: “Western Massachusetts · Updated 2mo ago”. The two boxes go.")
        ], "My pick: Updated 1B. It sits next to the way to update the info, so it reads as “is this current?” without competing with their work.", [
          el("p", { class: "mk-small", text: "Every group shows Sep 25, 2026 today: that's when the map's research was gathered." })])
      ]),

      el("section", { class: "mk-topic" }, [
        el("h2", { text: "Hover preview" }),
        el("p", { class: "mk-quote", text: "“yes pls. good ideas”" }),
        dec("mk-hover-1", "Hover 1: what the card shows", [
          opt("hover1", "A", "As now: initials, name, type and place, then Coalitions, Projects, Events, Actions and Last updated."),
          opt("hover1", "B", "The ideas you said yes to: their logo, a two-line description, their next event, “Volunteers wanted” when they list a role, and their top three topics. No coalitions count or last updated.")
        ], "My pick: Hover 1B. It's what you said yes to, and it tells someone why to click.", [
          el("div", { class: "mk-row" }, [tryBtn("Show it on a group", hover("climate_action_now_western_ma")), tryBtn("On a coalition", hover("mpf"))]),
          el("p", { class: "mk-small", text: "Or rest the pointer on any group. Phones have no hover, so this is for computers." })]),
        dec("mk-hover-2", "Hover 2: the counts in Hover 1B", [
          opt("hover2", "A", "No counts."),
          opt("hover2", "B", "Boxes as now: Projects, Events, Actions (any that are 0 left out)."),
          opt("hover2", "C", "One quiet line: “5 projects · 6 events”.")
        ], "My pick: Hover 2C. It keeps the card short, and the next event already shows what's coming up.")
      ]),

      el("section", { class: "mk-send", id: "mk-send" }, [
        el("h2", { text: "Your picks" }),
        el("p", { class: "mk-small", text: "These follow what you pick above. You can reply “Details: OK” to take all my picks, or copy this:" }),
        picksBox, note, sendBtn, sent
      ])
    ]);

    var hide = el("button", { type: "button", class: "mk-x", text: "Hide" });
    hide.addEventListener("click", function () { setOpen(false); });
    panel = el("aside", { id: "mk", "aria-label": "Review notes" }, [
      el("div", { class: "mk-top" }, [el("span", { class: "mk-title", text: "Details: review notes" }), hide]),
      scroll
    ]);
    pill = el("button", { type: "button", id: "mk-pill", text: "Review notes" });
    pill.hidden = true;
    pill.addEventListener("click", function () { setOpen(true); });
    panel.addEventListener("click", function (e) { e.stopPropagation(); });
    document.body.append(panel, pill);
    setOpen(true);
    apply(true);
    if (/^#mk-/.test(START_HASH)) goTo(START_HASH);
    window.addEventListener("hashchange", function () { if (/^#mk-/.test(location.hash)) goTo(location.hash); });
  }
  function apply(first) {
    window.__mkV++;
    picksBox.textContent = picksText();
    if (!first) window.__mkRefresh && window.__mkRefresh();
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
      d.scrollIntoView({ block: "start", behavior: "smooth" });
      d.classList.add("flash");
      setTimeout(function () { d.classList.remove("flash"); }, 1600);
    }, 350);
  }
  if (window.__mkData) build();
  else window.addEventListener("mk-ready", build, { once: true });
})();
