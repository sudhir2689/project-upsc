import { categories } from "./logs";
import { timerPanel } from "./timer";
import { deadlines } from "../pages/courses";
import { store, today } from "../store";
import {
  hms,
  addDays,
  pretty,
  hours,
  weekday,
  uid,
} from "../../shared/utils/dates";
import { capacity, forecast } from "../../shared/utils/forecast";
import { rolledAssignments } from "../../shared/utils/lecturePlans";
import { dailyTotals } from "../../shared/utils/sessions";
import {
  btn,
  bar,
  esc,
  field,
  panel,
  select,
  titleRequired,
} from "../utils/ui";
import { modal } from "./modal";
import { mutate } from "../services/workspace";
import { markLecture } from "./subjects";

export function revision(l) {
  const count = l.reviews ?? 0;
  return l.date && count < 3 ? addDays(l.date, [1, 7, 30][count]) : null;
}
export function stages(l) {
  return (
    '<div class="actions">' +
    ["notes", "pyq"]
      .map((k) =>
        btn((l[k] ? "✓ " : "") + (k === "notes" ? "Notes" : "PYQs"), k, l.id),
      )
      .join("") +
    (l.done
      ? btn(
          "Revision " +
            (l.reviews ?? 0) +
            "/3" +
            (revision(l) ? " · " + pretty(revision(l)) : ""),
          "review",
          l.id,
        )
      : "") +
    "</div>"
  );
}
export function tasks(date: string) {
  return store.state.tasks
    .filter((t) => t.date === date)
    .map(
      (t) =>
        '<div class="listitem"><span class="grow">' +
        esc(t.title) +
        "</span>" +
        btn(t.done ? "Undo" : "Done", "task-toggle", t.id) +
        btn("×", "task-remove", t.id) +
        "</div>",
    )
    .join("");
}
export function focusAction(a: string, id: string) {
  if (a === "complete-next") markLecture(id, true);
  else if (["notes", "pyq", "review"].includes(a))
    mutate((s) => {
      const l = s.subjects.flatMap((x) => x.items).find((x) => x.id === id);
      if (a === "review") {
        if (!l.date) l.date = today();
        else if (l.reviews === 3) {
          if (confirm("Reset all three revisions?")) l.reviews = 0;
        } else l.reviews = (l.reviews ?? 0) + 1;
      } else l[a] = !l[a];
    });
  else if (a === "task-new")
    modal(
      "Study task",
      field("Task", "title", "", "text", 'required maxlength="300"') +
        select(
          "Course or category",
          "category",
          [...categories(), "Other"],
          "Other",
        ) +
        field("First day", "date", id || today(), "date", "required") +
        select(
          "Repeat",
          "repeat",
          ["Once", "Daily", "Weekdays", "Weekly"],
          "Once",
        ) +
        field(
          "Occurrences",
          "count",
          7,
          "number",
          'min="1" max="365" required',
        ),
      (d) =>
        mutate((s) => {
          let date = d.date;
          for (let i = 0; i < (d.repeat === "Once" ? 1 : +d.count); i++) {
            while (d.repeat === "Weekdays" && weekday(date) > 4)
              date = addDays(date, 1);
            s.tasks.push({
              id: uid(),
              date,
              title: titleRequired(d.title),
              category: d.category || "Other",
              done: false,
            });
            date = addDays(date, d.repeat === "Weekly" ? 7 : 1);
          }
        }),
    );
  else if (a === "task-toggle")
    mutate((s) => {
      const t = s.tasks.find((t) => t.id === id);
      t.done = !t.done;
    });
  else if (a === "task-remove")
    mutate((s) => (s.tasks = s.tasks.filter((t) => t.id !== id)));
  else return false;
  return true;
}
export function focus() {
  const s = store.state,
    d = today(),
    start = addDays(d, -weekday(d)),
    next = addDays(start, 7),
    totals = dailyTotals(s);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const goal = (date: string) =>
    (s.blocks ?? [])
      .filter((b) => b.date === date && b.plan && b.category !== "Personal")
      .reduce((v, b) => v + b.end - b.start, 0) || s.settings.dailyHours * 3600;
  const sum = (dates: string[], fn: (day: string) => number) =>
    dates.reduce((v, date) => v + fn(date), 0);
  const actual = (date: string) => totals[date]?.total ?? 0;
  const week = sum(
      days.filter((x) => x <= d),
      actual,
    ),
    target = sum(days, goal);
  const pace =
    week <
    sum(
      days.filter((x) => x < d),
      goal,
    )
      ? "Behind"
      : week >
          sum(
            days.filter((x) => x <= d),
            goal,
          )
        ? "Ahead"
        : "On track";
  const all = s.subjects.flatMap((x) =>
    x.items.map((item) => ({
      item,
      group: x.group,
      name: x.name + " · " + item.title,
    })),
  );
  const byId = new Map<string, (typeof all)[number]>(
    all.map((x) => [x.item.id, x]),
  );
  const assigned = rolledAssignments(s, d)
    .filter((x) => !byId.get(x.lectureId).item.done)
    .sort((a, b) => a.date.localeCompare(b.date));
  const upcoming = assigned.find((x) => x.date >= d);
  const due = all
    .filter(
      (x) =>
        x.group !== "CAT" &&
        x.item.done &&
        revision(x.item) &&
        revision(x.item) <= d,
    )
    .sort((a, b) => revision(a.item).localeCompare(revision(b.item)));
  const row = (label, action, id) =>
    '<div class="listitem"><span class="grow">' +
    esc(label) +
    "</span>" +
    btn("Done", action, id) +
    "</div>";
  const picks = [
    ...s.tasks
      .filter((t) => !t.done && t.date === d)
      .map((t) => row(t.title, "task-toggle", t.id)),
    ...(s.courseMode ? [] : due).map((x) =>
      row("Revise · " + x.name, "review", x.item.id),
    ),
    ...(s.courseMode ? [] : assigned)
      .filter((x) => x.date === d)
      .map((x) =>
        row(byId.get(x.lectureId).name, "complete-next", x.lectureId),
      ),
  ];
  const projected = forecast(s, d).plan.find(
    (x) => !assigned.some((a) => a.lectureId === x.item.id),
  );
  const lecture =
    upcoming ??
    (projected && { date: projected.date, lectureId: projected.item.id });
  const completed = all.filter(
    (x) =>
      x.group === "GS" &&
      x.item.done &&
      x.item.date >= start &&
      x.item.date <= d,
  ).length;
  const slots = (date: string) =>
    date < s.settings.start ? 0 : capacity(s.settings, date);
  const suggested = Math.min(
    all.filter((x) => x.group === "GS" && !x.item.done).length,
    sum(
      days.map((x) => addDays(x, 7)),
      slots,
    ),
  );
  const meter = (title, value, max) =>
    "<p>" +
    title +
    " · <b>" +
    hours(value) +
    "</b> of " +
    hours(max) +
    "</p>" +
    bar((100 * value) / max);
  return (
    '<div class="grid forest-grid">' +
    panel(
      "Today’s plan",
      (picks.slice(0, 3).join("") ||
        '<p class="muted">No pending tasks for today.</p>') +
        (s.blocks ?? [])
          .filter((b) => b.plan && b.date === d)
          .sort((a, b) => a.start - b.start)
          .map(
            (b) =>
              '<p class="muted">' +
              hms(b.start).slice(0, 5) +
              " · " +
              esc(b.label) +
              "</p>",
          )
          .join("") +
        btn("View routine", "go-routine"),
      btn("+ Task", "task-new", d),
    ) +
    timerPanel() +
    panel(
      "Weekly review",
      meter("Today", actual(d), goal(d)) +
        meter("Week", week, target) +
        (s.courseMode
          ? "<p>" +
            s.tasks.filter((t) => t.done && t.date >= start && t.date < next)
              .length +
            " tasks complete"
          : "<p>" +
            completed +
            " / " +
            sum(days, slots) +
            " GS lectures · " +
            due.length +
            " revisions due") +
        '</p><p class="muted">Next week from ' +
        pretty(next) +
        " · aim for " +
        (s.courseMode ? "" : suggested + " GS lectures within ") +
        hours(
          sum(
            days.map((x) => addDays(x, 7)),
            goal,
          ),
        ) +
        " of study.</p>",
      '<span class="pill">' + pace + "</span>",
    ) +
    (s.courseMode
      ? panel("Deadlines", deadlines(), btn("Courses", "go-courses"))
      : panel(
          "Next lecture",
          (lecture
            ? esc(byId.get(lecture.lectureId).name) +
              " · " +
              pretty(lecture.date)
            : "No scheduled lectures") +
            (assigned.some((x) => x.date < d)
              ? " · Backlog waiting for capacity"
              : "") +
            (due.length
              ? "<details><summary>Revision queue (" +
                due.length +
                ")</summary>" +
                due.map((x) => row(x.name, "review", x.item.id)).join("") +
                "</details>"
              : ""),
          btn("Plan week", "plan-week", "GS"),
        )) +
    "</div>" +
    '<div class="spacer"></div>'
  );
}
