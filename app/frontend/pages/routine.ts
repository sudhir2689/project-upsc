import {
  head,
  btn,
  esc,
  pct,
  panel,
  bar,
  empty,
  select,
  field,
  titleRequired,
} from "../utils/ui";
import { pretty, hms, uid } from "../../shared/utils/dates";
import { store } from "../store";
import { routineData } from "../../shared/utils/routine";
import { modal } from "../components/modal";
import { categories } from "../components/logs";
import { mutate } from "../services/workspace";
export function routine() {
  return (
    head(
      "Daily routine",
      "India time · Personal activities stay separate from study totals.",
      btn("‹", "routine-day", "-1") +
        btn(pretty(store.routineDay), "routine-date") +
        btn("›", "routine-day", "1") +
        btn("Today", "routine-day", "0"),
    ) +
    '<div id="routine-body">' +
    routineBody() +
    "</div>"
  );
}
export function routineBody() {
  const { planned, actual, total, matched } = routineData(
    store.state,
    store.routineDay,
  );
  const row = (b) => {
    const detail =
      b.category === "Personal" ? b.label : b.category + " · " + b.label;
    const actions = b.live
      ? "Active timer"
      : b.session
        ? btn("Edit log", "routine-log", b.session) +
          btn("Delete", "session-delete", b.session)
        : btn("Edit", "block-edit", b.id) + btn("Delete", "block-delete", b.id);
    return (
      '<div class="listitem"><div class="grow"><strong>' +
      esc(detail) +
      "</strong><div>" +
      hms(b.start) +
      " – " +
      hms(b.end) +
      '</div><div class="small muted">' +
      hms(b.end - b.start) +
      (b.plan
        ? " · " + pct((100 * b.hit) / (b.end - b.start)) + " matched"
        : "") +
      "</div></div>" +
      actions +
      "</div>"
    );
  };
  return (
    panel(
      "Routine accuracy",
      '<div class="bigforecast">' +
        (total ? pct((100 * matched) / total) : "No plan yet") +
        "</div>" +
        bar(total ? (100 * matched) / total : 0) +
        "<p>" +
        hms(matched) +
        " of " +
        hms(total) +
        ' planned time matched</p><p class="small muted">Study matches by discipline, personal activities by name. Only overlapping time counts. Logs without clock times are excluded.</p>',
      btn("+ Discipline", "discipline"),
    ) +
    '<div class="spacer"></div><div class="grid columns">' +
    panel(
      "Planned",
      planned.map(row).join("") ||
        empty("Add a time block or copy a previous day."),
      btn("Copy day", "copy-day") + btn("+ Plan", "block", "plan", "primary"),
    ) +
    panel(
      "Actual",
      actual.map(row).join("") || empty("Start a timer or enter what you did."),
      btn("+ Actual", "block", "actual", "primary"),
    ) +
    "</div>"
  );
}
export function blockDialog(plan, x?) {
  const seconds = (t) =>
    t.split(":").reduce((n, v, i) => n + Number(v) * [3600, 60, 1][i], 0);
  modal(
    plan ? "Planned activity" : "Actual activity",
    select(
      "Discipline or personal time",
      "category",
      [...categories(), "Personal"],
      x?.category,
    ) +
      field("Activity", "label", x?.label, "text", 'required maxlength="300"') +
      field(
        "From",
        "start",
        hms(x?.start ?? 28800),
        "time",
        'required step="1"',
      ) +
      field(
        "Until (00:00 for end of day)",
        "end",
        hms((x?.end ?? 32400) % 86400),
        "time",
        'required step="1"',
      ) +
      (plan
        ? ""
        : '<p class="note">Study entries also appear in Study Logs. Personal entries only appear here.</p>'),
    (d) => {
      const start = seconds(d.start),
        end = seconds(d.end) || 86400,
        date = store.routineDay,
        label = titleRequired(d.label);
      if (end <= start)
        throw new Error(
          "Choose a later end time. Split overnight entries at midnight.",
        );
      const data = routineData(store.state, date);
      if (
        (plan ? data.planned : data.actual).some(
          (b) =>
            (!x || (b.id ?? b.session) !== x.id) &&
            b.start < end &&
            start < b.end,
        )
      )
        throw new Error("This overlaps another activity.");
      if (
        !plan &&
        Date.parse(date + "T00:00:00+05:30") + end * 1000 > Date.now()
      )
        throw new Error("Enter actual time after the activity ends.");
      mutate((s) => {
        if (x?.session) s.sessions = s.sessions.filter((b) => b.id !== x.id);
        else if (x) s.blocks = s.blocks.filter((b) => b.id !== x.id);
        const id = x?.id ?? uid(),
          category = d.category;
        if (plan || category === "Personal")
          (s.blocks ??= []).push({
            id,
            date,
            category,
            label,
            start,
            end,
            plan,
          });
        else
          s.sessions.push({
            id,
            date,
            category,
            label,
            seconds: end - start,
            parts: [{ date, start, seconds: end - start }],
          });
      });
    },
  );
}
