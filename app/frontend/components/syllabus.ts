import { progress } from "../../shared/models/syllabus";
import { hours, pretty } from "../../shared/utils/dates";
import { lecturePlan } from "../../shared/utils/forecast";
import { store } from "../store";
import { metric, pct } from "../utils/ui";

export function forecastLabel(f) {
  return f.empty
    ? "Add lectures"
    : f.complete
      ? "Complete"
      : f.end
        ? pretty(f.end)
        : "No available slots";
}

export function syllabusCards(group: string, subjects, forecast) {
  const name = group === "Optional" ? "Sociology" : group;
  const p = progress(subjects);
  const plan = lecturePlan(store.state, group);
  return (
    '<div class="grid metrics syllabus-metrics">' +
    metric(
      name + " completion",
      pct(p.pct),
      p.done + " / " + p.total + " lectures",
    ) +
    metric(
      "Remaining " + name + " lectures",
      p.left,
      hours(p.left * plan.minutes * 60) + " remaining",
    ) +
    metric(
      "Projected " + name + " finish",
      forecastLabel(forecast),
      group === "GS"
        ? "Target " + pretty(plan.target)
        : plan.minutes + " min per lecture",
    ) +
    "</div>"
  );
}
