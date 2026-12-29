import { progress } from "../../shared/models/syllabus";
import { gs, fc } from "../services/workspace";
import { store } from "../store";
import { head, btn, metric, pct } from "../utils/ui";
import { pretty } from "../../shared/utils/dates";
import { subjectCard } from "../components/subjects";
import { timerPanel } from "../components/timer";
import { upscTargets, todayUpscPlan } from "../components/targets";
import { testPanel } from "../components/results";
export function upsc() {
  const p = progress(gs()),
    o = progress(store.state.subjects.filter((s) => s.group === "Optional")),
    f = fc();
  return (
    head(
      "UPSC preparation",
      "CSE 2028 · track GS and Sociology separately",
      btn("+ Subject", "subject-new", store.group, "primary"),
    ) +
    '<div class="grid metrics">' +
    metric("GS completion", pct(p.pct), p.done + " completed") +
    metric(
      "Remaining GS lectures",
      p.left,
      (p.left * store.state.settings.minutes) / 60 + " hours",
    ) +
    metric(
      "Projected GS finish",
      f.complete ? "Complete" : f.end ? pretty(f.end) : "Unscheduled",
      "Target " + pretty(store.state.settings.target),
    ) +
    metric(
      "Sociology",
      o.total ? pct(o.pct) : "Not set",
      o.total
        ? o.done + " / " + o.total + " items"
        : "Add your optional course",
    ) +
    '</div><div class="grid columns"><div><div class="group-tabs"><button data-action="group" data-id="GS" class="' +
    (store.group === "GS" ? "active" : "") +
    '">General Studies</button><button data-action="group" data-id="Optional" class="' +
    (store.group === "Optional" ? "active" : "") +
    '">Sociology optional</button></div>' +
    store.state.subjects
      .filter((s) => s.group === store.group)
      .map((s) => subjectCard(s))
      .join("") +
    '</div><div class="grid">' +
    timerPanel("UPSC") +
    upscTargets() +
    todayUpscPlan() +
    testPanel(false) +
    "</div></div>"
  );
}
