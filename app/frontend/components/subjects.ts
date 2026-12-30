import { stages } from "./focus";
import { progress } from "../../shared/models/syllabus";
import { store, today } from "../store";
import { fc, mutate } from "../services/workspace";
import { esc, pct, bar, btn, empty } from "../utils/ui";
import { pretty } from "../../shared/utils/dates";
export function subjectCard(s, ends = {}) {
  const p = progress([s]);
  const finish = s.group === "GS" ? fc().ends[s.id] : ends[s.id];
  return (
    '<details class="panel subject-card" data-subject="' +
    s.id +
    '" ' +
    (store.openSubjects.has(s.id) ? "open" : "") +
    '><summary><div class="row"><div class="subjecttop"><h3>' +
    esc(s.name) +
    '</h3><div class="small muted">' +
    p.done +
    " / " +
    p.total +
    " " +
    (s.group === "Optional" ? "items" : "lectures") +
    " · " +
    (p.total
      ? p.left
        ? p.left + " remaining"
        : "Completed"
      : "Not configured") +
    (finish ? " · " + pretty(finish) : "") +
    '</div></div><span class="pill">' +
    pct(p.pct) +
    '</span><span class="muted">⌄</span></div>' +
    bar(p.pct) +
    '</summary><div class="details"><div class="actions">' +
    btn("Add items", "lecture-add", s.id, "primary") +
    btn("Rename", "subject-edit", s.id) +
    btn("Move up", "subject-up", s.id) +
    btn("Move down", "subject-down", s.id) +
    btn("Delete subject", "subject-delete", s.id) +
    '</div><div class="spacer"></div><div class="items">' +
    (s.items.length
      ? s.items
          .map(
            (l) =>
              '<div class="listitem"><input type="checkbox" data-change="lecture" data-id="' +
              l.id +
              '" ' +
              (l.done ? "checked" : "") +
              ' aria-label="Complete lecture"><div class="grow ' +
              (l.done ? "done" : "") +
              '">' +
              esc(l.title) +
              (l.date
                ? '<span class="small muted"> · ' + pretty(l.date) + "</span>"
                : "") +
              (s.group === "CAT" ? "" : stages(l)) +
              "</div>" +
              btn("Edit", "lecture-edit", l.id) +
              btn("×", "lecture-delete", l.id) +
              "</div>",
          )
          .join("")
      : empty("Add your lectures, chapters or topics.")) +
    "</div></div></details>"
  );
}
export function findLecture(id) {
  for (const s of store.state.subjects) {
    const l = s.items.find((x) => x.id === id);
    if (l) return { s, l };
  }
  return {};
}
export const subject = (id) => store.state.subjects.find((s) => s.id === id);
export function markLecture(id, done) {
  mutate(() => {
    const { l } = findLecture(id);
    if (l) {
      l.done = done;
      if (!done) Object.assign(l, { reviews: 0 });
      l.date = done ? today() : null;
    }
  });
}
