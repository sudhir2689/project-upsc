import { today, store } from "../store";
import { progress } from "../../shared/models/syllabus";
import { catPlan, forecast } from "../../shared/utils/forecast";
import { head, btn, metric, pct } from "../utils/ui";
import { hours, hms } from "../../shared/utils/dates";
import { sumSessions } from "../../shared/utils/sessions";
import { forecastLabel } from "./settings";
import { subjectCard } from "../components/subjects";
import { timePanel } from "../components/schedule";
import { timerPanel } from "../components/timer";
import { catTargets } from "../components/targets";
import { testPanel } from "../components/results";
export function cat() {
  const list = store.state.subjects.filter((s) => s.group === "CAT"),
    p = progress(list),
    c = catPlan(store.state),
    f = forecast(store.state, today(), "CAT");
  return (
    head(
      "CAT preparation",
      store.timeEnabled && store.classes.length
        ? "CAT 2027 · TIME schedule in Calendar"
        : "CAT 2027 · TIME coaching, weekdays " +
            (store.state.settings.coachingStart || "17:00") +
            "–" +
            (store.state.settings.coachingEnd || "20:00") +
            " (editable)",
      btn("+ Subject", "subject-new", "CAT", "primary") +
        btn("Edit schedule", "cat-plan") +
        btn("+ Mock result", "mock-new"),
    ) +
    '<div class="grid metrics">' +
    metric(
      "CAT completion",
      pct(p.pct),
      p.done + " / " + p.total + " lectures",
    ) +
    metric(
      "Remaining CAT lectures",
      p.left,
      hours(p.left * c.minutes * 60) + " remaining",
    ) +
    metric(
      "CAT study time",
      hms(sumSessions(store.state, "CAT")),
      "Logged sessions",
    ) +
    metric(
      "Projected CAT finish",
      forecastLabel(f),
      c.minutes + " min per lecture",
    ) +
    '</div><div class="grid columns"><div>' +
    list.map((s) => subjectCard(s, f.ends)).join("") +
    '</div><div class="grid">' +
    timePanel() +
    timerPanel("CAT") +
    catTargets() +
    testPanel(true) +
    "</div></div>"
  );
}
