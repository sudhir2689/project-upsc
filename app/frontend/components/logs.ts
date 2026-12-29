import { modal } from "./modal";
import { esc, select, field, titleRequired } from "../utils/ui";
import { today, store } from "../store";
import { mutate } from "../services/workspace";
import { uid } from "../../shared/utils/dates";
import { validName } from "../../shared/models/validation";
export function sessionDialog(x, date?: string, category = "") {
  let n = x?.seconds || 0;
  modal(
    x ? "Edit study log" : "Manually log " + (category || "study"),
    (category
      ? '<input type="hidden" name="category" value="' + esc(category) + '">'
      : select("Category", "category", categories(), x?.category || "UPSC")) +
      field(
        "Activity",
        "label",
        x?.label || "Study",
        "text",
        'required maxlength="300"',
      ) +
      field(
        "Study date",
        "date",
        x?.date || date || today(),
        "date",
        'required max="' + today() + '"',
      ) +
      '<div class="formgrid">' +
      field(
        "Hours",
        "h",
        Math.floor(n / 3600),
        "number",
        'min="0" max="168" required',
      ) +
      field(
        "Minutes",
        "m",
        Math.floor(n / 60) % 60,
        "number",
        'min="0" max="59" required',
      ) +
      field("Seconds", "s", n % 60, "number", 'min="0" max="59" required') +
      '</div><p class="note">Record only time not already included in another session. Changing the date or duration of a timed session replaces its date allocation with this manual entry.</p>',
    (d) => {
      const seconds = Number(d.h) * 3600 + Number(d.m) * 60 + Number(d.s);
      if (seconds <= 0 || seconds > 604800)
        throw new Error("Enter a positive duration of at most 168 hours.");
      mutate((s) => {
        const y = {
          parts: undefined,
          id: x?.id || uid(),
          category: category || d.category,
          label: titleRequired(d.label),
          date: d.date,
          seconds,
        };
        if (x?.parts && x.date === d.date && seconds === n) y.parts = x.parts;
        if (x) s.sessions = s.sessions.map((a) => (a.id === x.id ? y : a));
        else s.sessions.push(y);
      });
    },
  );
}
export const categories = () => [
  "UPSC",
  "CAT",
  ...(store.state.disciplines ?? []),
];
export const tracked = () =>
  categories().concat(
    store.state.sessions.some((x) => x.category === "Other") ? ["Other"] : [],
  );
export function addDiscipline() {
  modal(
    "Add discipline",
    field(
      "Name",
      "name",
      "",
      "text",
      'required maxlength="60" placeholder="Newspaper reading"',
    ),
    (d) => {
      const n = titleRequired(d.name);
      if (
        !validName(n) ||
        categories().some((x) => x.toLowerCase() === n.toLowerCase())
      )
        throw new Error("Choose a unique discipline name.");
      mutate((s) => (s.disciplines ??= []).push(n));
    },
  );
}
