import { dailyTotals, sumSessions, streaks } from "../../shared/utils/sessions";
import { progress } from "../../shared/models/syllabus";
import { gs, fc } from "../services/workspace";
import { head, metric, panel, esc, bar, btn } from "../utils/ui";
import { hms, pretty } from "../../shared/utils/dates";
import { weeklyChart, subjectBars, heatmap } from "../components/charts";
import { tracked } from "../components/logs";
import { store } from "../store";
export function analytics() {
  const t = dailyTotals(store.state),
    active = Object.values(t).filter((x) => x.total > 0),
    total = sumSessions(store.state),
    s = streaks(store.state),
    p = progress(gs()),
    f = fc();
  return (
    head(
      "Analytics",
      "Actual effort and syllabus coverage, calculated from your records.",
    ) +
    '<div class="grid metrics">' +
    metric("Lifetime study", hms(total), "All categories") +
    metric(
      "Avg. active day",
      hms(active.length ? total / active.length : 0),
      "Excludes inactive days",
    ) +
    metric("Longest streak", s.longest + " days", "Actual recorded time") +
    metric(
      "GS pace",
      p.left + " left",
      f.end ? pretty(f.end) : "No projected date",
    ) +
    '</div><div class="grid columns">' +
    panel("Last 14 days", weeklyChart(14)) +
    panel(
      "Study time by category",
      tracked()
        .map(
          (c) =>
            '<div class="subjectrow"><span>' +
            esc(c) +
            "</span>" +
            bar(total ? (sumSessions(store.state, c) / total) * 100 : 0) +
            '<span class="number">' +
            hms(sumSessions(store.state, c)) +
            "</span></div>",
        )
        .join(""),
      btn("+ Discipline", "discipline"),
    ) +
    '</div><div class="spacer"></div>' +
    panel("Subject completion", subjectBars(store.state.subjects)) +
    '<div class="spacer"></div>' +
    panel("Annual study activity", heatmap())
  );
}
