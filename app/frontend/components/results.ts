import { sectionStats } from "./practice";
import { results } from "../../shared/utils/results";
import {
  pct,
  esc,
  btn,
  panel,
  empty,
  select,
  field,
  titleRequired,
} from "../utils/ui";
import { pretty, uid } from "../../shared/utils/dates";
import { store, today } from "../store";
import { modal } from "./modal";
import { mutate } from "../services/workspace";
export function testPanel(cat) {
  const list = results(store.state, cat);
  const rows = list
    .map((x) => {
      const change =
        x.delta === null
          ? "First result"
          : (x.delta > 0 ? "+" : "") +
            Number(x.delta.toFixed(2)) +
            (x.max ? " percentage points" : " marks");
      const detail = x.max
        ? "/" + x.max + " · " + pct((100 * x.score) / x.max)
        : " marks · " +
          x.percentile +
          "%ile · Q " +
          x.quant +
          " / VARC " +
          x.varc +
          " / DILR " +
          x.dilr;
      return (
        '<div class="listitem"><div class="grow"><strong>' +
        esc(x.exam + " · " + (x.section || "Full mock")) +
        "</strong><div>" +
        esc(x.name) +
        " · " +
        pretty(x.date) +
        "</div><div>" +
        Number(x.score.toFixed(2)) +
        detail +
        '</div><div class="small muted">' +
        change +
        (cat ? sectionStats(x) : "") +
        "</div></div>" +
        btn("Edit", "mock-edit", x.id) +
        btn("Delete", "mock-delete", x.id) +
        "</div>"
      );
    })
    .join("");
  return panel(
    "Test results",
    '<p class="small muted">Change from the previous test in the same exam and section.</p>' +
      (rows || empty("No results yet.")),
    btn("+ Mock", cat ? "mock-new" : "upsc-test") +
      btn("+ Sectional", "sectional", cat ? "CAT" : "UPSC"),
  );
}
export function scoreDialog(cat, sectional, x?) {
  modal(
    (x ? "Edit " : "Record ") + (sectional ? "sectional test" : "mock test"),
    (cat ? "" : select("UPSC exam", "exam", ["Prelims", "Mains"], x?.exam)) +
      (sectional
        ? cat
          ? select("Section", "section", ["Quant", "VARC", "DILR"], x?.section)
          : field(
              "Section or paper",
              "section",
              x?.section,
              "text",
              'required maxlength="100" placeholder="GS II"',
            )
        : "") +
      field("Test name", "name", x?.name, "text", 'required maxlength="200"') +
      field(
        "Date",
        "date",
        x?.date ?? today(),
        "date",
        'required max="' + today() + '"',
      ) +
      field(
        "Marks earned",
        "score",
        x?.score,
        "number",
        'required step="any"',
      ) +
      field(
        "Maximum marks",
        "max",
        x?.max,
        "number",
        'required min="0.01" step="any"',
      ),
    (d) => {
      if (+d.score > +d.max) throw new Error("Score exceeds maximum marks.");
      const row = {
        id: x?.id ?? uid(),
        exam: cat ? "CAT" : d.exam,
        section: sectional ? titleRequired(d.section) : "",
        name: titleRequired(d.name),
        date: d.date,
        score: +d.score,
        max: +d.max,
      };
      mutate((s) => {
        if (x) {
          if (cat) for (const r of x.practice ?? []) r.section = row.section;
          Object.assign(x, row);
        } else s.mocks.push(row);
      });
    },
  );
}
export function mockDialog(x?) {
  modal(
    x ? "Edit mock result" : "Record CAT mock",
    field(
      "Mock name",
      "name",
      x?.name || "",
      "text",
      'required maxlength="200"',
    ) +
      field(
        "Date",
        "date",
        x?.date || today(),
        "date",
        'required max="' + today() + '"',
      ) +
      '<div class="formgrid">' +
      field(
        "Quant score",
        "quant",
        x?.quant ?? 0,
        "number",
        'step="any" required',
      ) +
      field(
        "VARC score",
        "varc",
        x?.varc ?? 0,
        "number",
        'step="any" required',
      ) +
      field(
        "DILR score",
        "dilr",
        x?.dilr ?? 0,
        "number",
        'step="any" required',
      ) +
      field(
        "Overall percentile",
        "percentile",
        x?.percentile ?? 0,
        "number",
        'min="0" max="100" step=".01" required',
      ) +
      "</div>",
    (d) =>
      mutate((s) => {
        const m = {
          id: x?.id || uid(),
          name: titleRequired(d.name),
          date: d.date,
          quant: Number(d.quant),
          varc: Number(d.varc),
          dilr: Number(d.dilr),
          percentile: Number(d.percentile),
        };
        if (x)
          s.mocks = s.mocks.map((a) => (a.id === x.id ? { ...a, ...m } : a));
        else s.mocks.push(m);
      }),
  );
}
