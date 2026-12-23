// The map's own form (Nov 23, boards 89.2 / 90 / 91 / 92.1): the + menu and the "Edit this …" buttons open it here
// instead of a Google Form. Essentials first, "＋ Add more details" for the rest; the review page's pieces (end-time
// list, location suggestions, topic pills, toggles). Signed in (src/auth.ts), "Add to map" sends it straight to the
// sheet script, which runs the same access checks and review queue as the Google Forms (apps-script/SignIn.gs). Not
// signed in, "Send with email" emails a login link that sends it. Dec 6 (Nathan): no Google Form links any more
// ("take out the google form links"); drafts are kept in this browser; an × closes it.
import { FIELDS } from "./forms.live"; // the questions, with the map's current coalitions as choices
import { FORMAT_HINT } from "./richtext";
import type { Action, Coalition, CoalitionEvent, DataFile, GraphNode, Organization, Project } from "./types";
import { coalitionLabel, formAnswers, orgLabel } from "./fab";
import { h } from "./dom";
import { attachPlaceSuggest } from "./placeSuggest";
import { emailBox, googleButton, googleEnabled, HEADS_UP, onSessionChange, session, signOut, submitSignedIn, waitBox, type Answers } from "./auth";
import { count as countUse } from "./usage";

type Field = { entry: string; type: number; choices?: string[] };
const forms = FIELDS as Record<string, Record<string, Field>>;
type Kind = "org" | "event" | "project" | "action";
type Item = CoalitionEvent | Project | Action;

const NOUN: Record<Kind, string> = { org: "organization", event: "event", project: "project", action: "action or volunteer opportunity" };
const SKIP = (t: string) => /^Remove from the map/.test(t);

// Friendlier labels than the Google Form's question titles. Anything not listed keeps its title.
const LABEL: Record<string, string> = {
  "Event name": "Event name", "Event description": "What's it about?", "Project description": "What's it about?",
  "What people can do": "What can people do?", "Action or opportunity name": "Name",
  "Link (website, RSVP, or info page)": "Link (website, RSVP or info page)", "Public contact information": "Public contact (email or phone)",
  "Climate topic tags": "Topics", "Does it repeat? (leave blank for a one-time event)": "Repeats", Location: "Where", "Skills or help needed": "Skills or help needed", "Deadline (leave blank if none)": "Deadline",
  "Mission statement and description": "About the group", "Town or region you focus on": "Town or region you focus on",
  "Headquarters address or town (for the map pin)": "Address or town (for the map pin)", "Coalitions you belong to": "Coalitions",
  "About how many active members do you have?": "Active members", "Point person — phone (optional)": "Point person — phone",
};
const MORE_TOPICS = (t: string) => t.startsWith("More topics");
// The org form's "Which organization" answer for a new one: must match NEW_ORG in apps-script/Code.gs.
export const NEW_ORG = "➕ Add a new organization";
// The org form used for a coalition: the only questions the sheet script keeps for one (saveCoalitionSubmission_).
const COALITION_KEEPS = /^(Organization name|Short name|Mission statement|Town or region|Website|Logo image link)/;
// Matching typed text against group names and short names: case, accents and punctuation don't count.
const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
// Choices shown with other words than the form's own (the form's value is still what's sent).
// Dec 6 (Nathan): "instead of "take action" it should say "action"".
const CHOICE_LABEL: Record<string, string> = { "Take action (sign, call, comment, show up)": "Action (sign, call, comment, show up)" };
const shownChoice = (c: string) => CHOICE_LABEL[c] ?? c;
// Shown before "＋ Add more details" (everything else goes under it).
const ESSENTIAL: Record<Kind, RegExp> = {
  event: /^(Organization|Event name|Date|Start time|End time|Does it repeat|Location|Is this online)/,
  project: /^(Organization|Project name|Project description|Status|Location|Is this online)/,
  action: /^(Organization|Action or opportunity name|What people can do|Type|Deadline)/,
  org: /^(Organization name|Mission statement|Website|Headquarters|Climate topic tags|More topics)/,
};
// Yes/No questions shown as a single toggle: [label, value when on, value when off].
const TOGGLES: Record<string, [string, string, string]> = {
  "Is this online or remote?": ["Online", "Yes", "No"],
  "Is free food provided?": ["Free food", "Yes", "No"],
  "Who can come / take part?": ["Members only", "Affiliated members only", "Open to the public"],
  "Are you looking for help with this?": ["Looking for help", "Yes", "No"],
};

let data: DataFile | null = null;
export function setQuickFormData(d: DataFile): void {
  data = d;
}

const pad = (n: number) => String(n).padStart(2, "0");
const toMin = (t: string) => { const m = /^(\d{1,2}):(\d{2})/.exec(t); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const fromMin = (m: number) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
const clock = (m: number) => { const hh = Math.floor(m / 60) % 24, mm = m % 60; return `${hh % 12 || 12}:${pad(mm)} ${hh < 12 ? "AM" : "PM"}`; };
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const NTH = ["", "1st", "2nd", "3rd", "4th", "5th"];

/**
 * Opens the map's form. `item` edits that event/project/action (or, with `copy`, adds a new one like it); with no
 * item it adds a new one. For an organization with no group open, the group is picked first. Returns false when this
 * kind has no form fields or the map data isn't loaded yet.
 */
export function openQuickForm(kind: Kind, context: GraphNode | null, item: Item | null = null, opts: { copy?: boolean } = {}): boolean {
  const fields = forms[kind];
  if (!fields || !data) return false;
  const editing = !!item && !opts.copy;
  countUse("Form opened", { form: kind, editing });
  const orgs = data.organizations;
  // Dec 6 (Nathan): the Group field takes coalitions too (the sheet script files a coalition typed there as the
  // coalition: normalizeTyped_ in apps-script/Code.gs).
  type Group = { kind: "org"; o: Organization } | { kind: "coalition"; o: Coalition };
  const groupLabel = (g: Group) => (g.kind === "org" ? orgLabel(g.o) : coalitionLabel(g.o));
  const groups: Group[] = [...data.coalitions.map((o) => ({ kind: "coalition", o }) as Group), ...orgs.map((o) => ({ kind: "org", o }) as Group)];
  const groupByLabel = new Map(groups.map((g) => [groupLabel(g), g] as const));
  const asNode = (g: Group) => ({ ...g.o, kind: g.kind }) as unknown as GraphNode;

  // Everything the map already knows (src/prefill.ts): question key -> values.
  const known = new Map<string, string[]>();
  const learn = (ctx: GraphNode | null) => {
    known.clear();
    const answers = formAnswers(kind, ctx, item as never, opts);
    if (!answers) return;
    for (const [k, v] of answers) if (k.startsWith("entry.")) known.set(k, [...(known.get(k) || []), v]);
  };
  learn(context);

  const inputs: { title: string; f: Field; get: () => string[]; set: (v: string[], touch?: boolean) => void }[] = [];
  const essentials = h("div", { class: "qf-sec" });
  const extras = h("div", { class: "qf-sec qf-extras" });
  extras.hidden = true;
  const body = h("div", { class: "qf-body" }, essentials);
  const titles = Object.keys(fields).filter((t) => !SKIP(t));
  const label = (t: string) => LABEL[t] ?? t;
  const nameTitle = titles.find((t) => /\bname\b/i.test(t) && !/^Which |Point person/.test(t));

  // ---- the group (org forms: "Which organization…"; others: "Organization")
  const groupTitle = kind === "org" ? titles.find((t) => /^Which /.test(t))! : "Organization";
  const sugId = `qf-sug-${kind}`;
  const groupInput = h("input", { type: "text", autocomplete: "off", placeholder: kind === "org" ? "Type a name or short name, e.g. MAC4" : "Start typing a group or coalition",
    role: "combobox", "aria-autocomplete": "list", "aria-expanded": "false", "aria-controls": sugId, "aria-label": kind === "org" ? "Which group?" : "Group" }) as HTMLInputElement;
  const groupChip = h("button", { type: "button", class: "qf-chip", title: "Change group" });
  const sug = h("div", { class: "qf-sug", id: sugId, role: "listbox", "aria-label": "Matching groups" });
  sug.hidden = true;
  const groupBox = h("div", { class: "qf-row" }, h("span", { class: "qf-label" }, kind === "org" ? "Which group?" : "Group"), groupChip, groupInput, sug);
  const showChip = (name: string | null, tag = "") => {
    groupChip.hidden = name === null;
    groupInput.hidden = name !== null;
    if (name !== null) groupChip.replaceChildren(h("span", {}, name), ...(tag ? [h("small", { class: "qf-chip-kind" }, tag)] : []), h("span", { class: "qf-x", "aria-hidden": "true" }, "✕"));
  };
  const showGroup = (g: Group | null) => {
    if (g) groupInput.value = groupLabel(g);
    showChip(g ? g.o.name : null, g?.kind === "coalition" ? "Coalition" : "");
  };
  // Dec 10 (Turibius, boards A–L): the org form has three modes, shown in its heading: "pick" (nothing chosen yet),
  // "update" (an existing group, its details filled in) and "new" (a new organization, held for the map team).
  let mode: "pick" | "update" | "new" = "pick";
  let built = false; // applyMode() runs only once the dialog is built (a draft can pick the group earlier)
  let cur: Group | null = null;
  groupChip.addEventListener("click", () => {
    showGroup(null); groupInput.value = ""; cur = null;
    if (kind === "org") { mode = "pick"; applyMode(); }
    groupInput.focus(); lock();
  });
  const startOrg: Group | null = context?.kind === "org" ? { kind: "org", o: context as Organization }
    : context?.kind === "coalition" ? { kind: "coalition", o: context as unknown as Coalition } : null;
  essentials.appendChild(groupBox);
  inputs.push({ title: groupTitle, f: fields[groupTitle], get: () => [mode === "new" ? NEW_ORG : groupInput.value.trim()], set: () => {} });
  // Editing an item: its host group, as formAnswers filled it in.
  // (An item hosted by a member org shows that org; a coalition's own item shows the coalition.)
  const hostVal = known.get(fields[groupTitle]?.entry)?.[0];
  const hostGroup = hostVal ? groupByLabel.get(hostVal) ?? null : null;
  showGroup(hostGroup ?? startOrg);
  cur = hostGroup ?? startOrg;
  if (kind === "org" && startOrg) mode = "update";
  if (!startOrg && hostVal && !hostGroup) groupInput.value = hostVal;

  // "Which event/project/action…": the item being edited, or "➕ Add a new …".
  const whichTitle = kind !== "org" ? titles.find((t) => /^Which /.test(t)) : undefined;
  if (whichTitle) {
    const v = known.get(fields[whichTitle].entry)?.[0] || (editing ? "" : fields[whichTitle].choices?.[0] ?? "");
    inputs.push({ title: whichTitle, f: fields[whichTitle], get: () => (v ? [v] : []), set: () => {} });
  }

  // ---- every other question
  const rows = new Map<string, HTMLElement>();
  let endSel: HTMLSelectElement | null = null, startIn: HTMLInputElement | null = null, dateIn: HTMLInputElement | null = null, repeatSel: HTMLSelectElement | null = null;
  const togglesRow = (where: HTMLElement) => {
    let r = where.querySelector(":scope > .qf-toggles") as HTMLElement | null;
    if (!r) { r = h("div", { class: "qf-toggles" }); where.appendChild(r); }
    return r;
  };
  for (const title of titles) {
    if (title === groupTitle || title === whichTitle) continue;
    const f = fields[title];
    const where = ESSENTIAL[kind].test(title) || (kind === "org" && MORE_TOPICS(title)) ? essentials : extras;
    let row: HTMLElement | null = h("label", { class: "qf-row" }, h("span", { class: "qf-label" }, label(title)));
    let get: () => string[];
    let set: (v: string[], touch?: boolean) => void;
    if (TOGGLES[title]) {
      const [txt, on, off] = TOGGLES[title];
      const b = h("button", { type: "button", class: "qf-tog", "aria-pressed": "false" }, txt) as HTMLButtonElement;
      let touched = false;
      b.addEventListener("click", () => { touched = true; b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); });
      get = () => (touched ? [b.getAttribute("aria-pressed") === "true" ? on : off] : []);
      set = (v, touch) => { b.setAttribute("aria-pressed", String(v[0] === on)); if (touch) touched = v.length > 0; };
      togglesRow(title === "Is this online or remote?" ? (rows.get("Location") ?? where) : where).appendChild(b);
      row = null;
    } else if (f.type === 1) {
      const ta = h("textarea", { rows: "3" }) as HTMLTextAreaElement;
      row.appendChild(ta);
      // Descriptions take a little formatting (src/richtext.ts); the line under the box says how.
      if (/description|What people can do/i.test(title)) row.appendChild(h("span", { class: "fmt-hint" }, FORMAT_HINT));
      get = () => [ta.value.trim()]; set = (v) => { ta.value = v[0] ?? ""; };
    } else if (f.type === 4 && f.choices?.length) {
      // checkboxes -> pills (topics, skills, types, coalitions)
      const box = h("div", { class: "qf-pills" });
      const pills = f.choices.map((c) => {
        const p = h("button", { type: "button", class: "qf-pill", "aria-pressed": "false" }, c) as HTMLButtonElement;
        p.addEventListener("click", () => p.setAttribute("aria-pressed", String(p.getAttribute("aria-pressed") !== "true")));
        box.appendChild(p);
        return p;
      });
      if (pills.length > 12) {
        // long lists (topics, skills): the first dozen, then "+ N more"
        const rest = pills.slice(12);
        rest.forEach((p) => (p.hidden = true));
        const all = h("button", { type: "button", class: "qf-pill qf-all" }, `+ ${rest.length} more`);
        all.addEventListener("click", () => { rest.forEach((p) => (p.hidden = false)); all.remove(); });
        box.appendChild(all);
      }
      row = h("div", { class: "qf-row" }, h("span", { class: "qf-label" }, label(title)), box);
      get = () => pills.filter((p) => p.getAttribute("aria-pressed") === "true").map((p) => p.textContent || "");
      set = (v) => pills.forEach((p) => { const on = v.includes(p.textContent || ""); p.setAttribute("aria-pressed", String(on)); if (on) p.hidden = false; });
    } else if ((f.type === 2 || f.type === 3) && f.choices?.length && f.choices.length <= 5) {
      // a few choices -> one-of pills (tap again to clear)
      const box = h("div", { class: "qf-pills" });
      const pills = f.choices.map((c) => {
        const p = h("button", { type: "button", class: "qf-pill one", "aria-pressed": "false", "data-value": c }, shownChoice(c)) as HTMLButtonElement;
        p.addEventListener("click", () => { const was = p.getAttribute("aria-pressed") === "true"; pills.forEach((x) => x.setAttribute("aria-pressed", "false")); p.setAttribute("aria-pressed", String(!was)); });
        box.appendChild(p);
        return p;
      });
      row = h("div", { class: "qf-row" }, h("span", { class: "qf-label" }, label(title)), box);
      get = () => pills.filter((p) => p.getAttribute("aria-pressed") === "true").map((p) => p.dataset.value || "");
      set = (v) => pills.forEach((p) => p.setAttribute("aria-pressed", String(v[0] === p.dataset.value)));
    } else if ((f.type === 2 || f.type === 3) && f.choices?.length) {
      const sel = h("select", {}, h("option", { value: "" }, "—"), ...f.choices.map((c) => h("option", { value: c }, c))) as HTMLSelectElement;
      row.appendChild(sel);
      get = () => [sel.value]; set = (v) => { sel.value = v[0] ?? ""; };
    } else if (title === "End time") {
      endSel = h("select", {}) as HTMLSelectElement;
      row.appendChild(endSel);
      get = () => [endSel!.value]; set = (v) => { endSel!.dataset.want = v[0] ?? ""; fillEnd(); };
    } else if (/^Does it repeat/.test(title)) {
      repeatSel = h("select", {}) as HTMLSelectElement;
      const other = h("input", { type: "text", placeholder: "e.g. every Tuesday except in summer", hidden: "" }) as HTMLInputElement;
      repeatSel.addEventListener("change", () => { other.hidden = repeatSel!.value !== "other"; if (!other.hidden) other.focus(); });
      row.append(repeatSel, other);
      get = () => [repeatSel!.value === "other" ? other.value.trim() : repeatSel!.value];
      set = (v) => { fillRepeat(v[0] ?? ""); if (repeatSel!.value === "other") { other.hidden = false; other.value = v[0] ?? ""; } };
    } else {
      const type = f.type === 9 ? "date" : f.type === 10 ? "time" : /email/i.test(title) ? "email" : /phone/i.test(title) ? "tel" : /Website|Link|link$/.test(title) ? "url" : "text";
      const inp = h("input", { type }) as HTMLInputElement;
      if (title === "Location" || /^Headquarters/.test(title)) { row.appendChild(inp); attachPlaceSuggest(inp); }
      else row.appendChild(inp);
      if (title === "Date") dateIn = inp;
      if (title === "Start time") startIn = inp;
      get = () => [inp.value.trim()]; set = (v) => { inp.value = v[0] ?? ""; };
    }
    if (row) { where.appendChild(row); rows.set(title, row); }
    inputs.push({ title, f, get, set });
  }

  // When: date, start time and end time side by side, then "Does it repeat?"
  if (dateIn && startIn && endSel) {
    const when = h("div", { class: "qf-row" }, h("span", { class: "qf-label" }, "When"));
    const line = h("div", { class: "qf-when" }, dateIn, startIn, endSel);
    when.appendChild(line);
    const dRow = rows.get("Date")!;
    dRow.replaceWith(when);
    rows.get("Start time")?.remove();
    rows.get("End time")?.remove();
    startIn.setAttribute("aria-label", "Start time"); dateIn.setAttribute("aria-label", "Date"); endSel.setAttribute("aria-label", "End time");
    startIn.addEventListener("input", () => fillEnd());
    dateIn.addEventListener("input", () => fillRepeat(repeatSel?.value === "other" ? "other" : ""));
  }
  function fillEnd() {
    if (!endSel) return;
    const want = endSel.dataset.want ?? endSel.value;
    const s = startIn ? toMin(startIn.value) : null;
    const opts: [string, string][] = [["", "Ends…"]];
    if (s != null) for (let m = s + 30; m <= Math.min(s + 12 * 60, 24 * 60 - 1); m += 30) opts.push([fromMin(m), `until ${clock(m)} (${(m - s) / 60} h)`]);
    else for (let m = 6 * 60; m < 24 * 60; m += 30) opts.push([fromMin(m), `until ${clock(m)}`]);
    if (want && !opts.some(([v]) => v === want)) { const w = toMin(want); if (w != null) opts.push([want, `until ${clock(w)}`]); }
    endSel.replaceChildren(...opts.map(([v, t]) => h("option", { value: v }, t)));
    endSel.value = want || "";
    delete endSel.dataset.want;
  }
  function fillRepeat(want: string) {
    if (!repeatSel) return;
    const d = dateIn?.value ? new Date(`${dateIn.value}T12:00`) : null;
    const day = d ? DAYS[d.getDay()] : "";
    const nth = d ? Math.ceil(d.getDate() / 7) : 0;
    const opts: [string, string][] = [["", "Does not repeat"]];
    if (day) opts.push([`Every ${day}`, `Every ${day}`], [`Every other ${day}`, `Every other ${day}`], [`Every ${NTH[nth]} ${day} of the month`, `Every ${NTH[nth]} ${day} of the month`]);
    opts.push(["other", "Something else…"]);
    const keep = want || (repeatSel.value !== "other" ? repeatSel.value : "other");
    repeatSel.replaceChildren(...opts.map(([v, t]) => h("option", { value: v }, t)));
    repeatSel.value = opts.some(([v]) => v === keep) ? keep : keep ? "other" : "";
  }
  fillEnd();
  fillRepeat("");

  // Topic pills sit with "More topics" under them.
  const topicsRow = rows.get("Climate topic tags");
  const moreTitle = titles.find(MORE_TOPICS);
  if (topicsRow && moreTitle && rows.get(moreTitle)) {
    const more = rows.get(moreTitle)!;
    (more.querySelector(".qf-label") as HTMLElement).textContent = "More topics (separate with commas)";
    more.classList.add("qf-sub");
    topicsRow.after(more);
  }

  // Fill in what the map knows.
  const fill = () => { for (const i of inputs) { const v = known.get(i.f?.entry); if (v) i.set(v); } fillEnd(); };
  fill();

  // ---- "＋ Add more details"
  const moreHint = h("small", {});
  const moreBtn = h("button", { type: "button", class: "qf-more" }, h("span", {}, "＋ Add more details"), moreHint);
  const setMoreHint = () => {
    const names = Array.from(extras.querySelectorAll(":scope > .qf-row:not(.qf-off) > .qf-label, :scope > .qf-toggles > .qf-tog")).map((x) => (x.textContent || "").replace(/ \(.*/, "")).slice(0, 5);
    moreHint.textContent = names.join(", ");
  };
  setMoreHint();
  const openExtras = () => { moreBtn.remove(); extras.hidden = false; };
  moreBtn.addEventListener("click", () => { openExtras(); (extras.querySelector("input, textarea, select, button") as HTMLElement | null)?.focus(); });
  if (extras.childElementCount) body.append(moreBtn, extras);

  // ---- org form with no group: pick it first, then its details fill in
  const lockable = Array.from(body.children).filter((c) => c !== essentials && c.tagName !== "DATALIST") as HTMLElement[];
  const essentialRest = () => Array.from(essentials.children).filter((c) => c !== groupBox) as HTMLElement[];
  function lock() {
    if (kind !== "org") return;
    for (const el of [...essentialRest(), ...lockable]) { el.classList.add("qf-locked"); el.setAttribute("inert", ""); }
  }
  function unlock() {
    for (const el of [...essentialRest(), ...lockable]) { el.classList.remove("qf-locked"); el.removeAttribute("inert"); }
  }
  if (kind === "org" && !startOrg) lock();
  const clearFields = () => inputs.forEach((i, n) => { if (n > 0) i.set([]); });
  const firstField = () => (Array.from(essentials.querySelectorAll(".qf-row:not(.qf-off) input, .qf-row:not(.qf-off) textarea")).find((el) => !groupBox.contains(el)) as HTMLElement | undefined);
  /** An existing group picked from the list (or a draft's exact label). */
  function choose(g: Group, focus = true) {
    closeSug();
    showGroup(g);
    cur = g;
    if (kind !== "org") return;
    mode = "update";
    clearFields(); learn(asNode(g)); fill(); unlock(); applyMode();
    if (focus) firstField()?.focus();
  }
  /** "＋ Add “…” as a new organization": the form becomes an add form, the typed name filled in. */
  function chooseNew(name: string, focus = true) {
    closeSug();
    mode = "new"; cur = null;
    groupInput.value = name;
    showChip(name, "New");
    clearFields(); known.clear(); unlock();
    const nameIn = nameTitle ? inputs.find((i) => i.title === nameTitle) : undefined;
    nameIn?.set([name]);
    applyMode();
    if (focus) firstField()?.focus();
  }
  const pick = () => { const g = groupByLabel.get(groupInput.value.trim()); if (g) choose(g); };

  // ---- the group list (Dec 10, boards A–C): matches any part of a name or the short name ("MAC4", "Cross-Campus"),
  // and on the org form always ends with "＋ Add “…” as a new organization". (A <datalist> only took the full label.)
  const hay = new Map(groups.map((g) => [g, ` ${norm(`${g.o.name} ${g.o.abbrev || ""}`)} `] as const));
  const matches = (q: string): Group[] => {
    const nq = norm(q);
    const words = nq.split(" ").filter(Boolean);
    if (!words.length) return [];
    const rank = (g: Group) => {
      const n = norm(g.o.name), a = norm(g.o.abbrev || "");
      return n === nq || a === nq ? 0 : n.startsWith(nq) || a.startsWith(nq) ? 1 : hay.get(g)!.includes(` ${words[0]}`) ? 2 : 3;
    };
    return groups.filter((g) => words.every((w) => hay.get(g)!.includes(w)))
      .map((g) => [rank(g), g] as const).sort((x, y) => x[0] - y[0] || x[1].o.name.localeCompare(y[1].o.name))
      .slice(0, 8).map((x) => x[1]);
  };
  let sugOpts: { el: HTMLElement; go: () => void }[] = [];
  let active = -1;
  const setActive = (i: number) => {
    active = i;
    sugOpts.forEach((o, n) => { o.el.classList.toggle("on", n === i); o.el.setAttribute("aria-selected", String(n === i)); });
    if (i >= 0) { groupInput.setAttribute("aria-activedescendant", sugOpts[i].el.id); sugOpts[i].el.scrollIntoView?.({ block: "nearest" }); }
    else groupInput.removeAttribute("aria-activedescendant");
  };
  function closeSug() {
    sug.hidden = true; sugOpts = []; active = -1;
    groupInput.setAttribute("aria-expanded", "false"); groupInput.removeAttribute("aria-activedescendant");
  }
  function openSug() {
    const q = groupInput.value.trim();
    sug.replaceChildren(); sugOpts = [];
    if (!q || groupInput.hidden) { closeSug(); return; }
    const found = matches(q);
    const add = (el: HTMLElement, go: () => void) => {
      el.id = `${sugId}-${sugOpts.length}`;
      el.setAttribute("role", "option");
      el.classList.add("qf-sug-opt");
      el.addEventListener("mousedown", (e) => e.preventDefault()); // keep focus in the box
      el.addEventListener("click", go);
      sug.appendChild(el);
      sugOpts.push({ el, go });
    };
    if (!found.length) sug.appendChild(h("div", { class: "qf-sug-none" }, kind === "org" ? `No group on the map matches “${q}”.`
      : `No group on the map matches “${q}”. You can still send it; the map team will check the group.`));
    for (const g of found) {
      add(h("div", {}, h("span", { class: "qf-sug-name" }, g.o.name), ...(g.o.abbrev ? [h("small", {}, g.o.abbrev)] : []),
        ...(g.kind === "coalition" ? [h("span", { class: "qf-sug-tag" }, "Coalition")] : [])), () => choose(g));
    }
    if (kind === "org") add(h("div", { class: "qf-sug-add" }, `＋ Add “${q}” as a new organization`), () => chooseNew(q));
    sug.hidden = false;
    groupInput.setAttribute("aria-expanded", "true");
    setActive(sugOpts.length ? 0 : -1);
  }
  groupInput.addEventListener("input", () => { if (groupByLabel.get(groupInput.value.trim())) pick(); else openSug(); });
  groupInput.addEventListener("focus", () => { if (groupInput.value.trim()) openSug(); });
  groupInput.addEventListener("blur", () => closeSug());
  groupInput.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (sug.hidden) { openSug(); return; }
      if (sugOpts.length) setActive((active + (e.key === "ArrowDown" ? 1 : -1) + sugOpts.length) % sugOpts.length);
    } else if (e.key === "Enter") {
      if (!sug.hidden && active >= 0) { e.preventDefault(); sugOpts[active].go(); }
    } else if (e.key === "Escape" && !sug.hidden) {
      e.preventDefault(); e.stopPropagation(); closeSug();
    }
  });

  // ---- answers, checks, footer
  const answers = (): Answers => {
    const out: Answers = {};
    for (const { title, f, get } of inputs) {
      const vals = get().filter(Boolean);
      if (vals.length) out[title] = f.type === 4 ? vals : vals[0];
    }
    return out;
  };
  const status = h("p", { class: "qf-status", role: "status", "aria-live": "polite" });
  const needs = (el: HTMLElement, msg: string) => {
    status.textContent = msg;
    el.classList.remove("qf-need"); void el.offsetWidth; el.classList.add("qf-need");
    el.addEventListener("input", () => el.classList.remove("qf-need"), { once: true });
    el.focus();
  };
  const check = (): boolean => {
    if (!groupInput.value.trim()) { needs(groupChip.hidden ? groupInput : groupChip, kind === "org" ? "Please pick the group first." : "Please pick the group this is for."); return false; }
    if (kind === "org" && mode === "pick") { needs(groupInput, "Pick a group from the list, or add it as a new organization."); openSug(); return false; }
    if (kind === "org" && mode === "new" && nameTitle && !answers()[nameTitle]) {
      const el = rows.get(nameTitle)?.querySelector("input") as HTMLElement | null;
      if (el) { needs(el, "Please add the organization's name."); return false; }
    }
    if (kind !== "org" && !editing && nameTitle && !answers()[nameTitle]) {
      const el = rows.get(nameTitle)?.querySelector("input") as HTMLElement | null;
      if (el) { needs(el, "Please add a name first."); return false; }
    }
    status.textContent = "";
    return true;
  };

  // ---- drafts (Dec 6, Nathan: "there should be a way to save a draft of a partially-filled form"). Kept in this
  // browser as you type and when you close; opening the same form again brings it back.
  const draftKey = `openthink.draft.${kind}.${editing ? (item as { id: string }).id : opts.copy ? "copy" : "new"}.${context?.id ?? ""}`;
  const snapshot = () => JSON.stringify({ g: groupInput.value.trim(), a: inputs.map((i) => i.get()) });
  const pristine = snapshot();
  const savedNote = h("span", { class: "qf-saved", role: "status" });
  let discard = false;
  function saveDraft(quiet = false) {
    if (discard || finished) return; // sent: a pending autosave must not bring the draft back
    const now = snapshot();
    try {
      if (now === pristine) { localStorage.removeItem(draftKey); return; }
      localStorage.setItem(draftKey, JSON.stringify({ at: Date.now(), v: now }));
    } catch { return; /* private mode */ }
    if (quiet) return;
    savedNote.textContent = "Draft saved";
    savedNote.classList.remove("show"); void savedNote.offsetWidth; savedNote.classList.add("show");
  }
  function clearDraft() { try { localStorage.removeItem(draftKey); } catch { /* private mode */ } }
  let saveTimer = 0;
  const soon = () => { clearTimeout(saveTimer); saveTimer = window.setTimeout(() => saveDraft(), 700); };
  body.addEventListener("input", soon);
  body.addEventListener("change", soon);
  body.addEventListener("click", (e) => { if ((e.target as HTMLElement).closest("button")) soon(); });
  const draftLine = h("div", { class: "qf-draft" });
  try {
    const raw = localStorage.getItem(draftKey);
    const d = raw ? (JSON.parse(raw) as { at: number; v: string }) : null;
    if (d) {
      const v = JSON.parse(d.v) as { g: string; a: string[][] };
      if (kind === "org" && v.a[0]?.[0] === NEW_ORG && v.g) chooseNew(v.g, false);
      else if (v.g && v.g !== groupInput.value.trim()) { groupInput.value = v.g; showGroup(null); const g = groupByLabel.get(v.g); if (g) choose(g, false); }
      inputs.forEach((i, n) => { if (n > 0 && v.a[n]) i.set(v.a[n], true); });
      fillEnd();
      if (inputs.some((i, n) => n > 0 && !ESSENTIAL[kind].test(i.title) && (v.a[n] || []).some(Boolean))) { moreBtn.remove(); extras.hidden = false; }
      const mins = Math.round((Date.now() - d.at) / 60000);
      const when = mins < 1 ? "just now" : mins < 60 ? `${mins} min ago` : mins < 60 * 24 ? `${Math.round(mins / 60)} h ago` : `${Math.round(mins / 1440)} days ago`;
      const over = h("button", { type: "button", class: "qf-link" }, "Start over");
      draftLine.append(h("span", {}, `Your draft from ${when} is back. `), over);
      over.addEventListener("click", () => { discard = true; clearDraft(); stopWatching(); shade.remove(); openQuickForm(kind, context, item, opts); });
    }
  } catch { /* a broken draft: start fresh */ }

  const note = h("p", { class: "qf-note" });
  const extra = h("div", { class: "qf-email" });
  extra.hidden = true;
  const foot = h("div", { class: "qf-foot" });
  const cancel = h("button", { type: "button", class: "qf-cancel" }, "Cancel");
  // Dec 10 (board F): this button only opens the email step, so it no longer says "Send".
  const send = h("button", { type: "button", class: "qf-go" }, "Next: your email") as HTMLButtonElement;
  const back = h("button", { type: "button", class: "qf-cancel" }, "‹ Back to the form") as HTMLButtonElement;
  let emailStep = false;
  const submit = h("button", { type: "button", class: "qf-go" }, editing || kind === "org" ? "Save changes" : "Add to map") as HTMLButtonElement;
  const done = h("button", { type: "button", class: "qf-go" }, "Close") as HTMLButtonElement;
  let finished = false;

  function renderFoot() {
    if (finished) { clearTimeout(saveTimer); note.replaceChildren(); extra.hidden = true; foot.replaceChildren(done); done.focus(); clearDraft(); return; }
    const s = session();
    if (s) {
      const out = h("button", { type: "button", class: "qf-link" }, "Sign out");
      out.addEventListener("click", () => signOut());
      note.replaceChildren(`Signed in as ${s.email} · `, out);
      extra.hidden = true;
      foot.replaceChildren(cancel, submit);
    } else if (emailStep) {
      // Board J: the email box's "Send link" is the only send button.
      note.replaceChildren();
      extra.hidden = false;
      foot.replaceChildren(cancel, back);
    } else {
      note.textContent = mode === "new" ? "" : "Point people: we'll email you a link to confirm, then it goes straight onto the map.";
      extra.hidden = true;
      foot.replaceChildren(cancel, send);
    }
  }

  const heading = editing ? `Edit ${kind === "action" ? "action" : NOUN[kind]}` : kind === "org" ? "Add or update an organization" : `Add ${kind === "event" ? "an" : "a"} ${kind === "action" ? "action" : NOUN[kind]}`;
  // Dec 18 (Nathan): "let's make it say 'add upcoming events' no need to explain about past events".
  const sub = opts.copy ? "A new event with these details; pick its date." : kind === "event" && !editing ? "Add upcoming events" : "";
  const headEl = h("h2", {}, heading);
  // Org form: a line under the heading that says what this mode does (boards B, E, H).
  const modeNote = h("div", {});
  // Dec 6 (Nathan): "there should be an 'X' in the upper-right corner to exit the dialogue".
  const xBtn = h("button", { type: "button", class: "detail-close qf-close", "aria-label": "Close", title: "Close (your draft is kept)" }, "×");
  const dialog = h("div", { class: "qf", role: "dialog", "aria-modal": "true", "aria-label": heading, tabindex: "-1" },
    h("div", { class: "qf-head" }, headEl, ...(sub ? [h("p", { class: "qf-subtitle" }, sub)] : []), modeNote, savedNote, xBtn), draftLine, body, note, extra, status, foot);
  function applyMode() {
    if (kind !== "org" || !built) return;
    const coalition = mode === "update" && cur?.kind === "coalition";
    const title = mode === "new" ? "Add a new organization" : mode === "update" && cur ? `Update ${cur.o.abbrev || cur.o.name}` : "Add or update an organization";
    headEl.textContent = title;
    dialog.setAttribute("aria-label", title);
    if (mode === "pick") modeNote.replaceChildren(h("p", { class: "qf-subtitle" }, "Type a group’s name or short name. Pick it to update it, or add a new one."));
    else if (mode === "new") modeNote.replaceChildren(h("p", { class: "qf-callout" }, h("b", {}, "New organization."),
      " The map team checks new organizations before they go on the map (usually 1–3 days). Fill in what you can; you can add the rest later."));
    else modeNote.replaceChildren(h("p", { class: "qf-callout" }, h("b", {}, "Current details are filled in."),
      " Change only what you want to update. Anything you leave as it is, or leave empty, stays the same on the map."));
    // A coalition keeps only some of these (board I): hide the rest, and show them all without "＋ Add more details".
    for (const [t, row] of rows) row.classList.toggle("qf-off", coalition && !COALITION_KEEPS.test(t));
    const nameLabel = nameTitle ? rows.get(nameTitle)?.querySelector(".qf-label") : null;
    if (nameLabel && nameTitle) nameLabel.textContent = coalition ? "Coalition name" : label(nameTitle);
    setMoreHint();
    if (coalition) openExtras();
    submit.textContent = mode === "new" ? "Add to map" : "Save changes";
    renderFoot();
  }
  const shade = h("div", { class: "qf-shade" }, dialog);
  const stopWatching = onSessionChange(renderFoot);
  const close = () => {
    if (!finished) saveDraft(true);
    stopWatching();
    if (shade.classList.contains("closing")) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { shade.remove(); return; }
    shade.classList.add("closing");
    setTimeout(() => shade.remove(), 190);
  };
  cancel.addEventListener("click", close);
  xBtn.addEventListener("click", close);
  done.addEventListener("click", close);
  shade.addEventListener("click", (e) => { if (e.target === shade) close(); });
  shade.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Escape") close(); });

  send.addEventListener("click", () => {
    if (!check()) return;
    extra.replaceChildren();
    const gbox = h("div", { class: "acct-google" });
    googleButton(gbox, (r) => { status.textContent = r.ok ? "" : r.error || "Google sign-in didn't work."; },
      () => { status.replaceChildren(waitBox("Signing you in\u2026")); });
    extra.append(
      h("p", { class: "acct-heads" }, HEADS_UP),
      emailBox(status, () => ({ kind, answers: answers() }), (email, r) => {
        finished = true;
        renderFoot();
        // Board K: a visible result. Still says nothing about whose email is on file (apps-script/SignIn.gs).
        // Dec 14: a new group is only sent once its email is confirmed, so everyone gets a link (r.newGroup).
        status.replaceChildren(r.newGroup
          ? h("div", { class: "qf-sent" }, "✉️ ", h("b", {}, "Sent."),
            ` Check ${email} for a link (look in Junk too). Open it within 15 minutes and press “Log in” to publish your new group for the map team to review.`)
          : h("div", { class: "qf-sent" }, "✉️ ", h("b", {}, "Sent."),
            ` Point people get a login link at ${email} within a few minutes (check Junk too). Not a point person? No email comes, and that’s fine: `,
            h("b", {}, "the map team will review your changes"), "."));
      }, { label: "Your email, to confirm it’s you", button: "Send link" }),
      ...(googleEnabled() ? [h("span", { class: "acct-label" }, `Or sign in with Google, then press ${submit.textContent}`), gbox] : []),
    );
    emailStep = true;
    renderFoot();
    (extra.querySelector("input") as HTMLInputElement | null)?.focus();
  });
  back.addEventListener("click", () => { emailStep = false; status.textContent = ""; renderFoot(); send.focus(); });

  submit.addEventListener("click", async () => {
    if (!check()) return;
    submit.disabled = true;
    status.textContent = "Sending…";
    const r = await submitSignedIn(kind, answers());
    submit.disabled = false;
    status.textContent = r.ok ? r.message : r.error || "That didn't work. Please try again.";
    if (r.ok) { finished = true; renderFoot(); countUse("Form sent", { form: kind, how: "signed in" }); }
  });

  built = true;
  applyMode();
  renderFoot();
  document.body.appendChild(shade);
  const first = kind === "org" && mode === "pick" ? groupInput : (essentialRest()[0]?.querySelector("input, textarea, select") as HTMLElement | null);
  if (editing) dialog.focus(); else (groupChip.hidden && kind !== "org" ? groupInput : first)?.focus();
  return true;
}
