import { addDays, DAYS, weekday, pretty } from "../../shared/utils/dates";
import { rolledAssignments } from "../../shared/utils/lecturePlans";
import { store, today } from "../store";
import { mutate } from "../services/workspace";
import { btn, panel, esc, empty } from "../utils/ui";
import { modal } from "./modal";

const nameOf = (group: string) => (group === "Optional" ? "Sociology" : group);
function lectures(group: string, day: string) {
  const dates = new Map(
    rolledAssignments(store.state, day).map((row) => [row.lectureId, row.date]),
  );
  return store.state.subjects
    .filter((s) => s.group === group)
    .flatMap((s) =>
      s.items.map((item) => ({
        item,
        subject: s.name,
        subjectId: s.id,
        date: dates.get(item.id),
      })),
    );
}

function list(rows: ReturnType<typeof lectures>) {
  return rows
    .map(
      ({ subject, item }) =>
        '<div class="listitem"><div class="grow"><b>' +
        esc(subject) +
        '</b><div class="small muted">' +
        esc(item.title) +
        '</div></div><span class="pill">' +
        (item.done ? "Completed" : "Pending") +
        "</span></div>",
    )
    .join("");
}
export function todayLectures(group: string) {
  const day = today();
  const rows = lectures(group, day).filter((x) => x.date === day);
  return panel(
    "Today’s lecture plan",
    '<div class="muted small">' +
      nameOf(group) +
      " · " +
      pretty(day) +
      "</div>" +
      (list(rows) || empty("No lectures selected for today.")),
    btn("Plan week", "plan-week", group),
  );
}
export function weekPlanner(group: string) {
  const day = today(),
    rows = lectures(group, day),
    last = addDays(day, 6);
  const dates = Array.from({ length: 7 }, (_, i) => addDays(day, i));
  // Keep the displaced tail visible so it can still be cleared or moved.
  const overflow = [
    ...new Set(rows.map((r) => r.date).filter((d) => d && d > last)),
  ].sort();
  const days = [
    ...new Set(rows.filter((r) => r.date && r.date < day).map((r) => r.date)),
    ...dates,
    ...overflow,
  ]
    .map((date) => {
      const selected = rows.filter((x) => x.date === date);
      return (
        '<div class="plan-day"><div class="row"><strong>' +
        (date === day ? "Today" : DAYS[weekday(date)]) +
        " · " +
        pretty(date) +
        "</strong>" +
        btn(
          selected.length ? "Edit" : "+ Select",
          "plan-day",
          group + "|" + date,
        ) +
        "</div>" +
        list(selected) +
        "</div>"
      );
    })
    .join("");
  return (
    '<div id="week-' +
    group +
    '">' +
    panel(
      nameOf(group) + " · next 7 days",
      '<p class="note">Mark lectures complete in the syllabus. Missed lectures fill free slots in date order. Increase capacity if a lecture stays overdue.</p>' +
        days,
    ) +
    "</div>"
  );
}
export function editDay(key: string) {
  const [group, date] = key.split("|"),
    day = today();
  const rows = lectures(group, day).filter((x) => !x.item.done);
  const options = store.state.subjects
    .filter((s) => s.group === group)
    .map((s) => {
      const choices = rows
        .map(({ item, subjectId, date: assigned }, i) => {
          if (subjectId !== s.id) return "";
          const checked = assigned === date;
          return (
            '<label class="lecture-choice"><input type="checkbox" name="pick' +
            i +
            '" ' +
            (checked ? "checked" : "") +
            "><span>" +
            esc(item.title) +
            (assigned && !checked ? " · move from " + pretty(assigned) : "") +
            "</span></label>"
          );
        })
        .join("");
      if (!choices) return "";
      return (
        '<details class="lecture-options" ' +
        (choices.includes(" checked") ? "open" : "") +
        "><summary>" +
        esc(s.name) +
        "</summary>" +
        choices +
        "</details>"
      );
    })
    .join("");
  modal(
    nameOf(group) + " · " + pretty(date),
    options || empty("Add unfinished lectures to this syllabus first."),
    (data) => {
      if (today() !== day) throw Error("The day changed. Reopen the planner.");
      const ids = new Set(rows.map((r) => r.item.id));
      const selected = rows
        .filter((_, i) => data["pick" + i])
        .map((r) => r.item.id);
      const picks = new Set(selected);
      mutate((s) => {
        const retained = (s.lectureAssignments ?? []).filter(
          (r) =>
            !picks.has(r.lectureId) &&
            !(ids.has(r.lectureId) && r.date === date),
        );
        s.lectureAssignments = retained.concat(
          selected.map((lectureId) => ({ lectureId, date })),
        );
      });
    },
    "Save day",
  );
}
