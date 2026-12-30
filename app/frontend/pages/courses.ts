import { store, today } from "../store";
import { esc, head, panel, bar, btn } from "../utils/ui";
import { pretty, hours, weekday, addDays } from "../../shared/utils/dates";
import { splitSession } from "../../shared/utils/sessions";
export function deadlines() {
  const rows = store.state.tasks
    .filter((x) => !x.done)
    .sort((a, b) => a.date.localeCompare(b.date));
  return (
    rows
      .map(
        (t) =>
          '<div class="listitem"><div class="grow"><b>' +
          esc(t.title) +
          '</b><div class="small muted">' +
          esc(t.category) +
          " · " +
          (t.date < today() ? "Overdue · " : "") +
          pretty(t.date) +
          "</div></div>" +
          btn("Done", "task-toggle", t.id) +
          "</div>",
      )
      .join("") || '<p class="muted">No deadlines pending.</p>'
  );
}
export function courses() {
  const s = store.state,
    d = today(),
    first = addDays(d, -weekday(d));
  return (
    head(
      "Courses",
      "Track coursework, projects and deadlines across terms.",
      btn("+ Course", "discipline") +
        btn("+ Deadline", "task-new", d, "primary"),
    ) +
    '<div class="grid columns"><div class="grid">' +
    ((s.disciplines ?? [])
      .map((name) => {
        const tasks = s.tasks.filter((t) => t.category === name),
          done = tasks.filter((t) => t.done).length;
        const time = s.sessions
          .filter((x) => x.category === name)
          .flatMap(splitSession)
          .filter((x) => x.date >= first && x.date <= d)
          .reduce((a, b) => a + b.seconds, 0);
        return panel(
          name,
          "<p>" +
            hours(time) +
            " this week · " +
            done +
            " / " +
            tasks.length +
            " tasks done</p>" +
            bar(tasks.length ? (100 * done) / tasks.length : 0),
          btn("Focus", "course-focus", name),
        );
      })
      .join("") ||
      panel(
        "Start a term",
        "Add courses such as Finance or Operations. Use a term prefix to keep each semester separate.",
      )) +
    "</div>" +
    panel("Deadlines", deadlines()) +
    "</div>"
  );
}
