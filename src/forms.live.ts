// The questions of the map's own form (src/quickform.ts, src/prefill.ts): src/forms.fields.json. Its coalition
// choices are typed into that file, so once the data has loaded they are replaced by the map's current coalitions
// (Dec 15: MAC4 was renamed in the sheet but the form still offered "CCCC"). The sheet script matches them by name.
import STATIC_FIELDS from "./forms.fields.json";
import type { DataFile } from "./types";

type Fields = typeof STATIC_FIELDS;
export type FormField = { entry: string; type: number; choices?: string[] };

/** Question title → its key ("entry"), type and choices, per form. */
export const FIELDS: Fields = JSON.parse(JSON.stringify(STATIC_FIELDS));

const label = (c: { name: string; abbrev?: string }) => (c.abbrev ? `${c.name} (${c.abbrev})` : c.name); // = fab.ts coalitionLabel

/** Use this map's coalitions as the choices wherever a question asks for one (call once the data has loaded). */
export function applyMapChoices(data: DataFile): void {
  const names = (data.coalitions || []).filter((c) => c.id && c.name).map(label);
  if (!names.length) return; // no coalitions loaded: keep the typed-in list
  for (const form of Object.values(FIELDS) as Record<string, FormField>[]) {
    for (const [title, f] of Object.entries(form)) {
      if (title === "Coalitions you belong to") f.choices = names;
      else if (title === "Coalition") f.choices = ["— None —", ...names];
    }
  }
}
