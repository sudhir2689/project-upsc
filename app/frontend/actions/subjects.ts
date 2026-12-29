import { store, today } from "../store";
import { mutate } from "../services/workspace";
import { render } from "../router";
import { field, titleRequired } from "../utils/ui";
import { subject, markLecture, findLecture } from "../components/subjects";
import { uid } from "../../shared/utils/dates";
import { modal } from "../components/modal";
import { makeSubject } from "../../shared/models/syllabus";
export function subjectsAction(a: string, id: string): boolean {
  switch (a) {
    case "group":
      store.group = id;
      render();
      break;
    case "subject-new":
      modal(
        "Add subject",
        field("Subject name", "name", "", "text", 'required maxlength="200"') +
          field(
            "Number of initial lectures or topics",
            "count",
            "0",
            "number",
            'min="0" max="1000" required',
          ) +
          field(
            "Already completed",
            "done",
            "0",
            "number",
            'min="0" max="1000" required',
          ),
        (d) => {
          if (+d.done > +d.count)
            throw new Error("Completed count cannot exceed total.");
          mutate((s) =>
            s.subjects.push(
              makeSubject(titleRequired(d.name), id, +d.count, +d.done),
            ),
          );
        },
      );
      break;
    case "subject-edit":
      modal(
        "Rename subject",
        field(
          "Name",
          "name",
          subject(id).name,
          "text",
          'required maxlength="200"',
        ),
        (d) => mutate(() => (subject(id).name = titleRequired(d.name))),
      );
      break;
    case "subject-delete":
      if (
        confirm(
          "Delete this subject and all its lecture completion records? Export first if needed.",
        )
      )
        mutate((s) => (s.subjects = s.subjects.filter((x) => x.id !== id)));
      break;
    case "subject-up":
    case "subject-down":
      mutate((s) => {
        const i = s.subjects.findIndex((x) => x.id === id),
          g = s.subjects[i].group,
          indices = s.subjects
            .map((x, j) => (x.group === g ? j : -1))
            .filter((j) => j >= 0),
          j = indices[indices.indexOf(i) + (a === "subject-up" ? -1 : 1)];
        if (j !== undefined)
          [s.subjects[i], s.subjects[j]] = [s.subjects[j], s.subjects[i]];
      });
      break;
    case "lecture-add":
      modal(
        "Add lectures or chapters",
        field(
          "Number to add",
          "count",
          "1",
          "number",
          'min="1" max="1000" required',
        ) +
          field(
            "Title prefix",
            "prefix",
            "Lecture",
            "text",
            'required maxlength="160"',
          ) +
          '<p class="note">Multiple entries receive sequential numbers. Edit individual names after adding.</p>',
        (d) =>
          mutate(() => {
            const s = subject(id),
              n = s.items.length;
            for (let i = 1; i <= +d.count; i++)
              s.items.push({
                id: uid(),
                title: titleRequired(d.prefix) + " " + (n + i),
                done: false,
                date: null,
              });
            store.openSubjects.add(id);
          }),
      );
      break;
    case "lecture-edit": {
      const { l } = findLecture(id);
      modal(
        "Edit lecture",
        field("Title", "title", l.title, "text", 'required maxlength="200"') +
          field(
            "Completion date (optional)",
            "date",
            l.date || "",
            "date",
            'max="' + today() + '"',
          ),
        (d) =>
          mutate(() => {
            l.title = titleRequired(d.title);
            l.date = d.date || null;
            if (d.date) l.done = true;
          }),
      );
      break;
    }
    case "lecture-delete":
      if (confirm("Remove this lecture?"))
        mutate(() => {
          const { s } = findLecture(id);
          s.items = s.items.filter((x) => x.id !== id);
        });
      break;
    case "lecture-done":
      markLecture(id, true);
      break;
    default:
      return false;
  }
  return true;
}
