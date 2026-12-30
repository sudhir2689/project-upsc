import { tasks } from "../components/focus";
import { dailyTotals, streaks } from "../../shared/utils/sessions";
import { weekday, hms, pretty, DAYS, hours } from "../../shared/utils/dates";
import { head, btn, metric, panel, bar, esc, empty } from "../utils/ui";
import { today, store } from "../store";

import { heatmap } from "../components/charts";
export function calendar() {
  const totals = dailyTotals(store.state),
    first = store.month + "-01",
    offset = weekday(first),
    count = new Date(
      Number(store.month.slice(0, 4)),
      Number(store.month.slice(5)),
      0,
    ).getDate(),
    s = streaks(store.state),
    d = totals[store.selected] || { total: 0, UPSC: 0, CAT: 0 };
  const items = store.state.sessions.filter((x) =>
    x.parts
      ? x.parts.some((p) => p.date === store.selected)
      : x.date === store.selected,
  );
  return (
    head(
      "Study calendar",
      "Daily study time, consistency and completed activities",
      btn("Log time", "manual", store.selected, "primary"),
    ) +
    '<div class="grid metrics">' +
    metric(
      "Current streak",
      s.current + " days",
      "Minimum " + store.state.settings.streakMinutes + " minutes/day",
    ) +
    metric("Longest streak", s.longest + " days", "Across logged history") +
    metric(
      "Active days",
      Object.values(totals).filter((x) => x.total > 0).length,
      "All logged study days",
    ) +
    metric("Selected date", hms(d.total), pretty(store.selected)) +
    '</div><div class="grid columns">' +
    panel(
      new Date(first + "T12:00:00Z").toLocaleDateString("en-GB", {
        month: "long",
        year: "numeric",
      }),
      '<div class="calendar">' +
        DAYS.map((x) => '<div class="daylabel">' + x + "</div>").join("") +
        Array.from(
          { length: offset },
          () => '<div class="day blank"></div>',
        ).join("") +
        Array.from({ length: count }, (_, i) => {
          const key = store.month + "-" + String(i + 1).padStart(2, "0"),
            sec = totals[key]?.total || 0;
          return (
            '<button data-action="select-date" data-id="' +
            key +
            '" class="day ' +
            (key === today() ? "today " : "") +
            (key === store.selected ? "selected " : "") +
            (sec ? "level" + Math.min(5, Math.ceil(sec / 7200)) : "") +
            '"><span class="daydate">' +
            (i + 1) +
            (store.state.tasks.some((t) => t.date === key && !t.done)
              ? '<span aria-label="Pending task"> •</span>'
              : "") +
            '</span><span class="daytime">' +
            (sec ? hours(sec) : "—") +
            "</span></button>"
          );
        }).join("") +
        "</div>",
      btn("‹", "prev-month") +
        btn("Today", "today-month") +
        btn("›", "next-month"),
    ) +
    panel(
      pretty(store.selected),
      '<div class="bigforecast">' +
        hms(d.total) +
        '</div><p class="muted">' +
        Object.entries(d)
          .filter(([name, v]) => name !== "total" && v > 0)
          .map(([name, v]) => esc(name) + " " + hms(v))
          .join(" · ") +
        '</p><div class="spacer"></div>' +
        bar((d.total / (store.state.settings.dailyHours * 3600)) * 100) +
        '<div class="small muted">' +
        Math.round((d.total / (store.state.settings.dailyHours * 3600)) * 100) +
        "% of " +
        store.state.settings.dailyHours +
        'h daily goal</div><div class="spacer"></div>' +
        (items.length
          ? items
              .map(
                (x) =>
                  '<div class="listitem"><div class="grow">' +
                  esc(x.label) +
                  '<div class="muted small">' +
                  esc(x.category) +
                  "</div></div><b>" +
                  hms(
                    x.parts
                      ? x.parts
                          .filter((p) => p.date === store.selected)
                          .reduce((a, p) => a + p.seconds, 0)
                      : x.seconds,
                  ) +
                  "</b></div>",
              )
              .join("")
          : empty("No recorded study on this date.")) +
        '<div class="spacer"></div>' +
        tasks(store.selected) +
        btn("+ Task", "task-new", store.selected) +
        (store.state.blocks ?? [])
          .filter((b) => b.plan && b.date === store.selected)
          .sort((a, b) => a.start - b.start)
          .map(
            (b) =>
              "<p>" +
              hms(b.start) +
              " – " +
              hms(b.end) +
              " · " +
              esc(b.label) +
              "</p>",
          )
          .join("") +
        btn("View routine", "calendar-routine"),
      btn("Log time", "manual", store.selected),
    ) +
    '</div><div class="spacer"></div>' +
    panel("Yearly activity · " + store.month.slice(0, 4), heatmap())
  );
}
