import { store } from "../store";
import { mutate } from "../services/workspace";
import { btn, esc, field, panel, select, titleRequired } from "../utils/ui";
import { modal } from "./modal";
import { uid } from "../../shared/utils/dates";
const sections = ["Quant", "DILR", "VARC"];
function summary(rows) {
  const sum = (k) => rows.reduce((v, r) => v + r[k], 0);
  return (
    sum("correct") +
    "/" +
    sum("attempts") +
    " correct · " +
    Math.round((100 * sum("correct")) / sum("attempts")) +
    "% accuracy · " +
    sum("minutes") +
    " min"
  );
}
export function sectionStats(x) {
  return (
    (x.section ? [x.section] : sections)
      .map((section) => {
        const rows = (x.practice ?? []).filter((r) => r.section === section);
        return rows.length
          ? '<p class="small">' +
              esc(section) +
              " · " +
              (x.section ? x.score : x[section.toLowerCase()]) +
              " marks · " +
              summary(rows) +
              "</p>"
          : "";
      })
      .join("") + btn("+ Topic breakdown", "practice-add", x.id)
  );
}
export function practice() {
  const groups = new Map<string, any[]>(),
    queue = [],
    history = [];
  for (const m of store.state.mocks)
    for (const r of m.practice ?? []) {
      const key =
        (r.section === "DILR" ? "LRDI" : r.section) +
        " · " +
        r.topic.trim().toLowerCase();
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
      const entry =
        '<div class="listitem"><div class="grow">' +
        esc(m.name + " · " + key) +
        "<br>" +
        esc(r.error || summary([r])) +
        "</div>" +
        (r.error
          ? btn(r.done ? "Retry again" : "Solved", "practice-toggle", r.id)
          : "") +
        btn("Delete", "practice-delete", r.id) +
        "</div>";
      (r.error && !r.done ? queue : history).push(entry);
    }
  return (
    panel(
      "Topic accuracy",
      [...groups]
        .map(([name, rows]) => {
          const ratio =
            rows.reduce((a, r) => a + r.correct, 0) /
            rows.reduce((a, r) => a + r.attempts, 0);
          return (
            "<p><b>" +
            esc(name) +
            "</b> · " +
            (ratio >= 0.8
              ? "Strength"
              : ratio < 0.6
                ? "Needs practice"
                : "Developing") +
            "<br>" +
            summary(rows) +
            "</p>"
          );
        })
        .join("") ||
        "Add a topic breakdown to a CAT result to see accuracy by topic.",
    ) +
    panel(
      "Error notebook · " + queue.length + " to retry",
      queue.join("") +
        "<details><summary>Reviewed errors and other entries</summary>" +
        history.join("") +
        "</details>",
    )
  );
}
export function practiceAction(a, id) {
  if (a === "practice-add") {
    const m = store.state.mocks.find((m) => m.id === id);
    modal(
      "Topic breakdown",
      select(
        "Section",
        "section",
        m.section ? [m.section] : sections,
        m.section || sections[0],
      ) +
        field("Topic", "topic", "", "text", 'required maxlength="100"') +
        field(
          "Attempts",
          "attempts",
          1,
          "number",
          'required min="1" max="500"',
        ) +
        field("Correct", "correct", 0, "number", 'required min="0" max="500"') +
        field(
          "Minutes",
          "minutes",
          1,
          "number",
          'required min="0" max="1440"',
        ) +
        field(
          "Wrong question or mistake (optional)",
          "error",
          "",
          "text",
          'maxlength="500"',
        ) +
        '<p class="note">For individual retries, enter each missed question separately and count it only once.</p>',
      (d) => {
        if (
          +d.correct > +d.attempts ||
          (+d.correct === +d.attempts && d.error.trim())
        )
          throw Error("Check your attempts and wrong answers.");
        mutate(() =>
          (m.practice ??= []).push({
            id: uid(),
            section: d.section,
            topic: titleRequired(d.topic),
            attempts: +d.attempts,
            correct: +d.correct,
            minutes: +d.minutes,
            error: d.error.trim(),
            done: false,
          }),
        );
      },
    );
  } else if (a === "practice-toggle" || a === "practice-delete") {
    if (
      a === "practice-delete" &&
      !confirm("Delete this topic entry and its retry?")
    )
      return true;
    mutate((s) => {
      for (const m of s.mocks) {
        const entry = m.practice?.find((r) => r.id === id);
        if (!entry) continue;
        if (a === "practice-toggle") entry.done = !entry.done;
        else m.practice = m.practice.filter((r) => r.id !== id);
      }
    });
  } else return false;
  return true;
}
